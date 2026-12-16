import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';
import { syncPendingLeads } from '../apps/api/src/crm/sync-worker.ts';
import { handleCrmWebhook } from '../apps/api/src/crm/webhook.ts';
import { submitLead } from '../apps/api/src/leads/intake.ts';
import { findById } from '../apps/api/src/leads/repository.ts';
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

const crmConfig = (p: Record<string, unknown>) =>
  fetch(`${crmUrl}/__test/config`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p) });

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

test('ağ kopmasında sabit Idempotency-Key çift kaydı önler; 429 Retry-After beklenir; 422 failed olur; çift webhook bozmaz', async () => {
  const db = freshDb();
  const s = { crmUrl, crmApiKey: 'test-key' };
  const dropped = submitLead(db, sampleLead);
  assert.ok(dropped.ok);
  await crmConfig({ dropResponses: 1 });
  await syncPendingLeads(db, s);
  await syncPendingLeads(db, s);
  assert.equal((await crmRecords()).length, 1);
  assert.equal(findById(db, dropped.value.lead.id).ok && findById(db, dropped.value.lead.id).value?.crm_status, 'sent');

  const r1 = submitLead(db, { ...sampleLead, email: 'b1@pelikan.example' });
  const r2 = submitLead(db, { ...sampleLead, email: 'b2@pelikan.example' });
  assert.ok(r1.ok && r2.ok);
  await crmConfig({ force429: { count: 1, retryAfter: 30 } });
  await syncPendingLeads(db, s);
  assert.equal(findById(db, r1.value.lead.id).ok && findById(db, r1.value.lead.id).value?.crm_status, 'pending');
  setNow('2026-10-27T10:00:10.000Z');
  await syncPendingLeads(db, s);
  assert.equal((await crmRecords()).length, 1);
  setNow('2026-10-27T10:00:31.000Z');
  await syncPendingLeads(db, s);
  assert.equal((await crmRecords()).length, 3);

  const bad = submitLead(db, { ...sampleLead, email: 'bad@pelikan.example' });
  assert.ok(bad.ok);
  await crmConfig({ failCreates: { status: 422, message: 'Geçersiz', count: 1 } });
  await syncPendingLeads(db, s);
  assert.equal(findById(db, bad.value.lead.id).ok && findById(db, bad.value.lead.id).value?.crm_status, 'failed');

  const evt = { id: 'evt_7788', type: 'lead.created', data: { id: 'hl_1', external_ref: dropped.value.lead.id } };
  assert.ok(handleCrmWebhook(db, evt).ok && handleCrmWebhook(db, evt).ok);
  assert.equal(findById(db, dropped.value.lead.id).ok && findById(db, dropped.value.lead.id).value?.crm_status, 'sent');
});
