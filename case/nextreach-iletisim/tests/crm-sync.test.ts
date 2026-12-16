import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import { startSyncWorker, syncPendingLeads } from '../apps/api/src/crm/sync-worker.ts';
import { handleCrmWebhook } from '../apps/api/src/crm/webhook.ts';
import { createApp } from '../apps/api/src/http/server.ts';
import type { AppDeps } from '../apps/api/src/http/server.ts';
import { submitLead } from '../apps/api/src/leads/intake.ts';
import { findById, markFailed, markSent } from '../apps/api/src/leads/repository.ts';
import { createHasatServer } from '../mock-crm/server.ts';
import { freshDb, sampleLead, setNow } from './helpers.ts';

const crm = createHasatServer({ apiKey: 'test-key', webhookUrl: null, testMode: true, chaos: false });
let crmUrl = '';

before(async () => {
  await new Promise<void>((resolve) => crm.listen(0, '127.0.0.1', resolve));
  crmUrl = `http://127.0.0.1:${(crm.address() as AddressInfo).port}`;
});
after(() => {
  crm.closeAllConnections();
  crm.close();
});
beforeEach(async () => {
  setNow('2026-10-27T10:00:00.000Z');
  await fetch(`${crmUrl}/__test/reset`, { method: 'POST' });
});

async function crmRecords(): Promise<{ id: string; email: string }[]> {
  const res = await fetch(`${crmUrl}/__test/records`);
  return (await res.json()).records;
}

const post = (path: string, b: unknown) =>
  fetch(`${crmUrl}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
const crmConfig = (p: Record<string, unknown>) => post('/__test/config', p);
const st = (db: ReturnType<typeof freshDb>, id: string) => { const r = findById(db, id); return r.ok ? r.value?.crm_status : undefined; };

test('onaylı talep CRM\'e gönderilir ve crm_id kaydedilir', async () => {
  const db = freshDb();
  const created = submitLead(db, sampleLead);
  assert.ok(created.ok);
  const synced = await syncPendingLeads(db, { crmUrl, crmApiKey: 'test-key' });
  assert.ok(synced.ok);
  const records = await crmRecords();
  assert.equal(records.length, 1);
  const lead = findById(db, created.value.lead.id);
  assert.ok(lead.ok && lead.value);
  assert.equal(lead.value.crm_status, 'sent');
  assert.equal(lead.value.crm_id, records[0].id);
});

test('CRM\'e ulaşılamazsa talep bekliyor durumunda kalır ve hata kaydedilir', async () => {
  const db = freshDb();
  const created = submitLead(db, sampleLead);
  assert.ok(created.ok);
  await syncPendingLeads(db, { crmUrl: 'http://127.0.0.1:9', crmApiKey: 'test-key' });
  const lead = findById(db, created.value.lead.id);
  assert.ok(lead.ok && lead.value);
  assert.equal(lead.value.crm_status, 'pending');
  assert.equal(lead.value.crm_attempts, 1);
  assert.ok(lead.value.crm_last_error);
});

test('rıza vermeyen talep CRM\'e gönderilmez', async () => {
  const db = freshDb();
  submitLead(db, { ...sampleLead, consent: false });
  await syncPendingLeads(db, { crmUrl, crmApiKey: 'test-key' });
  assert.equal((await crmRecords()).length, 0);
});

test('Idempotency-Key, 429 Retry-After, 422 ve çift webhook', async () => {
  const db = freshDb();
  const s = { crmUrl, crmApiKey: 'test-key' };
  const dropped = submitLead(db, sampleLead);
  assert.ok(dropped.ok);
  await crmConfig({ dropResponses: 1 });
  await syncPendingLeads(db, s);
  await syncPendingLeads(db, s);
  assert.equal((await crmRecords()).length, 1);
  assert.equal(st(db, dropped.value.lead.id), 'sent');

  const r1 = submitLead(db, { ...sampleLead, email: 'b1@pelikan.example' });
  const r2 = submitLead(db, { ...sampleLead, email: 'b2@pelikan.example' });
  assert.ok(r1.ok && r2.ok);
  await crmConfig({ force429: { count: 1, retryAfter: 30 } });
  await syncPendingLeads(db, s);
  assert.equal(st(db, r1.value.lead.id), 'pending');
  setNow('2026-10-27T10:00:10.000Z');
  await syncPendingLeads(db, s);
  assert.equal((await crmRecords()).length, 1);
  setNow('2026-10-27T10:00:31.000Z');
  await syncPendingLeads(db, s);
  assert.equal((await crmRecords()).length, 3);

  // Saat sabitken de Retry-After gerçek zamanda dolar; kuyruk kilitlenmez.
  submitLead(db, { ...sampleLead, email: 'b3@pelikan.example' });
  await crmConfig({ force429: { count: 1, retryAfter: 1 } });
  await syncPendingLeads(db, s);
  await syncPendingLeads(db, s);
  assert.equal((await crmRecords()).length, 4);

  const bad = submitLead(db, { ...sampleLead, email: 'bad@pelikan.example' });
  assert.ok(bad.ok);
  await crmConfig({ failCreates: { status: 422, message: 'Geçersiz', count: 1 } });
  await syncPendingLeads(db, s);
  assert.equal(st(db, bad.value.lead.id), 'failed');

  const evt = { id: 'evt_7788', type: 'lead.created', data: { id: 'hl_1', external_ref: dropped.value.lead.id } };
  assert.ok(handleCrmWebhook(db, evt).ok && handleCrmWebhook(db, evt).ok);
  assert.equal(st(db, dropped.value.lead.id), 'sent');
});

async function withApi(deps: AppDeps, fn: (u: string) => Promise<void>) {
  const app = createApp(deps);
  await new Promise<void>((r) => app.listen(0, '127.0.0.1', r));
  try { await fn(`http://127.0.0.1:${(app.address() as AddressInfo).port}`); }
  finally { app.closeAllConnections(); app.close(); }
}

test('T1 retry/reconcile ve T3 anlık aktarım', async () => {
  const db = freshDb();
  process.env.CRM_URL = crmUrl;
  process.env.CRM_API_KEY = 'test-key';
  const crm = { crmUrl, crmApiKey: 'test-key' };
  const worker = startSyncWorker(db, crm, 60_000);
  try {
    await withApi({ db, onLeadQueued: () => worker.trigger() }, async (u) => {
      assert.equal((await fetch(`${u}/api/leads/ld_yok/retry`, { method: 'POST' })).status, 404);
      const nc = submitLead(db, { ...sampleLead, email: 'nc@p.example', consent: false });
      assert.ok(nc.ok && (await fetch(`${u}/api/leads/${nc.value.lead.id}/retry`, { method: 'POST' })).status === 400);

      const t = submitLead(db, sampleLead);
      assert.ok(t.ok);
      markFailed(db, t.value.lead.id, 'err', new Date('2026-10-27T10:00:00.000Z'));
      const retry = () => fetch(`${u}/api/leads/${t.value.lead.id}/retry`, { method: 'POST' });
      const [a, b] = await Promise.all([retry(), retry()]);
      assert.equal(a.status, 200);
      assert.equal(b.status, 200);
      assert.equal((await a.json()).crm_status, 'sent');
      assert.equal((await crmRecords()).length, 1);

      const l1 = submitLead(db, { ...sampleLead, email: 'r1@p.example' });
      const ph = submitLead(db, { ...sampleLead, email: 'ph@p.example' });
      assert.ok(l1.ok && ph.ok);
      markSent(db, ph.value.lead.id, 'hl_yok', new Date('2026-10-27T10:00:00.000Z'));
      for (const ref of ['erp_1', 'erp_2', l1.value.lead.id]) {
        await post('/__test/records', { full_name: 'T', email: `${ref}@p.example`, external_ref: ref });
      }
      await crmConfig({ maxPageSize: 2, rateLimit: { limit: 2, windowMs: 350 } });
      assert.equal((await fetch(`${u}/api/crm/reconcile`, { method: 'POST' })).status, 200);
      assert.equal(st(db, l1.value.lead.id), 'sent');
      assert.notEqual(st(db, ph.value.lead.id), 'sent');

      await crmConfig({ rateLimit: { limit: 60, windowMs: 60_000 } });
      const ins = await fetch(`${u}/api/leads`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...sampleLead, email: 'anlik@p.example' }),
      });
      const created = await ins.json();
      for (let i = 0; i < 20 && st(db, created.id) !== 'sent'; i++) {
        await new Promise((r) => setTimeout(r, 20));
      }
      assert.equal(st(db, created.id), 'sent');
    });
  } finally {
    worker.stop();
  }
});
