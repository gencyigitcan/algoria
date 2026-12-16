import type { DatabaseSync } from 'node:sqlite';
import { findById, listDueForSync, listLeads, markFailed, markSent, recordRateLimit, recordSyncFailure, requeueLead } from '../leads/repository.ts';
import type { Lead } from '../leads/repository.ts';
import { now } from '../shared/clock.ts';
import { log } from '../shared/log.ts';
import { appError, err, ok } from '../shared/result.ts';
import type { AppError, Result } from '../shared/result.ts';
import { fetchHasatPage, pushLead } from './hasat-client.ts';
import type { CrmError, CrmSettings } from './hasat-client.ts';

const BATCH_SIZE = 20;
export const MAX_ATTEMPTS = 5;
export type SyncWorker = { stop: () => void; trigger: () => void };
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

type State = { until: number; inflight: Map<string, Promise<Result<boolean, CrmError>>> };
const states = new WeakMap<DatabaseSync, State>();

function stateOf(db: DatabaseSync): State {
  let s = states.get(db);
  if (!s) states.set(db, (s = { until: 0, inflight: new Map() }));
  return s;
}

const waitLeft = (db: DatabaseSync) => Math.max(0, stateOf(db).until - now().getTime());

// Saat NEXTREACH_NOW ile sabitlenmiş olabilir; bekleme gerçek süre dolunca da biter.
function setWait(db: DatabaseSync, sec: number): void {
  const s = stateOf(db);
  const until = now().getTime() + sec * 1000;
  if (until <= s.until) return;
  s.until = until;
  setTimeout(() => { if (s.until === until) s.until = 0; }, sec * 1000).unref();
}

export async function syncOneLead(db: DatabaseSync, settings: CrmSettings, leadId: string): Promise<Result<boolean, CrmError>> {
  const s = stateOf(db);
  const active = s.inflight.get(leadId);
  if (active) return active;

  const task = (async (): Promise<Result<boolean, CrmError>> => {
    const found = findById(db, leadId);
    if (!found.ok) return found;
    const lead = found.value;
    if (!lead || !lead.consent || (lead.crm_status === 'sent' && lead.crm_id)) return ok(false);

    const pushed = await pushLead(settings, lead);
    if (pushed.ok) {
      const saved = markSent(db, lead.id, pushed.value.crmId, now());
      if (!saved.ok) return (log.error('sync.save_failed', { lead: lead.id, code: saved.error.code }), saved);
      return ok(true);
    }
    const e = pushed.error;
    if (e.code === 'crm_rate_limited') {
      setWait(db, e.retryAfterSec ?? 5);
      recordRateLimit(db, lead.id, e.message, now());
      return pushed;
    }
    log.warn('crm.push_failed', { lead: lead.id, code: e.code, error: e.message });
    const saved = e.permanent ? markFailed(db, lead.id, e.message, now()) : recordSyncFailure(db, lead.id, e.message, MAX_ATTEMPTS, now());
    if (!saved.ok) log.error('sync.save_failed', { lead: lead.id, code: saved.error.code });
    return pushed;
  })().finally(() => s.inflight.delete(leadId));

  s.inflight.set(leadId, task);
  return task;
}

export async function syncPendingLeads(db: DatabaseSync, settings: CrmSettings): Promise<Result<number>> {
  if (!(await waitBudget(db, 2000))) return ok(0);
  const due = listDueForSync(db, BATCH_SIZE);
  if (!due.ok) return (log.warn('sync.tick_skipped', { code: due.error.code, reason: due.error.message }), due);
  let sent = 0;
  for (const lead of due.value) {
    if (waitLeft(db) > 0) break;
    const r = await syncOneLead(db, settings, lead.id);
    if (r.ok && r.value) sent += 1;
    if (!r.ok && r.error.code === 'crm_rate_limited') break;
  }
  return ok(sent);
}

export function startSyncWorker(db: DatabaseSync, settings: CrmSettings, intervalMs: number): SyncWorker {
  let running = false;
  let queued = false;
  const run = async () => {
    if (running) { queued = true; return; }
    running = true;
    try {
      do { queued = false; await syncPendingLeads(db, settings); } while (queued && waitLeft(db) === 0);
    } finally { running = false; }
  };
  const timer = setInterval(() => void run(), intervalMs);
  return { stop: () => clearInterval(timer), trigger: () => void run() };
}

async function waitBudget(db: DatabaseSync, maxMs: number): Promise<boolean> {
  const ms = waitLeft(db);
  if (ms > maxMs) return false;
  if (ms > 0) { await sleep(ms); stateOf(db).until = 0; }
  return true;
}

export async function retryLeadSync(db: DatabaseSync, settings: CrmSettings, leadId: string): Promise<Result<Lead, AppError>> {
  const found = findById(db, leadId);
  if (!found.ok) return found;
  if (!found.value) return err(appError('not_found', 'Talep bulunamadı'));
  const lead = found.value;
  if (!lead.consent) return err(appError('consent_required', 'Açık rıza yok'));
  if (lead.crm_status === 'sent' && lead.crm_id) return ok(lead);

  if (!stateOf(db).inflight.has(leadId) && lead.crm_status === 'failed') {
    const r = requeueLead(db, leadId, lead.crm_last_error, now());
    if (!r.ok) return r;
  }
  for (let i = 0; i < 2 && (await waitBudget(db, 2000)); i++) {
    const res = await syncOneLead(db, settings, leadId);
    if (res.ok || res.error.code !== 'crm_rate_limited') break;
  }
  const updated = findById(db, leadId);
  return !updated.ok ? updated : updated.value ? ok(updated.value) : err(appError('not_found', 'Talep bulunamadı'));
}

export async function reconcileCrm(db: DatabaseSync, settings: CrmSettings): Promise<Result<{ ok: true; scanned: number; synced: number; reset: number }, AppError>> {
  const refs = new Map<string, string>();
  const seen = new Set<string>();
  let cursor: string | null = null;
  let scanned = 0;

  for (let tries = 0; ; ) {
    if (!(await waitBudget(db, 10_000))) return err(appError('rate_limited', 'Hasat hız sınırı aktif'));
    const page = await fetchHasatPage(settings, cursor);
    if (!page.ok) {
      const limited = page.error.code === 'crm_rate_limited';
      if (limited) setWait(db, page.error.retryAfterSec ?? 1);
      if (limited && ++tries <= 5) continue;
      return err(appError(limited ? 'rate_limited' : page.error.code, page.error.message));
    }
    tries = 0;
    for (const x of page.value.data) {
      scanned += 1;
      if (x.external_ref && !refs.has(x.external_ref)) refs.set(x.external_ref, x.id);
    }
    const next = page.value.nextCursor;
    if (!next || next === '0' || seen.has(next)) break;
    seen.add(next);
    cursor = next;
  }

  const local = listLeads(db);
  if (!local.ok) return local;
  const at = now();
  let synced = 0;
  let reset = 0;
  for (const l of local.value) {
    const rid = l.consent ? refs.get(l.id) : undefined;
    if (rid) {
      if (l.crm_status === 'sent' && l.crm_id === rid && !l.crm_last_error) continue;
      const s = markSent(db, l.id, rid, at);
      if (!s.ok) return s;
      synced += 1;
    } else if (l.crm_status === 'sent') {
      const msg = l.consent ? 'Hasat mutabakatında kayıt bulunamadı' : 'Açık rıza yok';
      const u = l.consent ? requeueLead(db, l.id, msg, at) : markFailed(db, l.id, msg, at);
      if (!u.ok) return u;
      reset += 1;
    }
  }
  log.info('crm.reconciled', { scanned, synced, reset });
  return ok({ ok: true, scanned, synced, reset });
}
