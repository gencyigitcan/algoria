import type { DatabaseSync } from 'node:sqlite';
import { findById, listDueForSync, markFailed, markSent, recordRateLimit, recordSyncFailure } from '../leads/repository.ts';
import { now } from '../shared/clock.ts';
import { log } from '../shared/log.ts';
import { ok } from '../shared/result.ts';
import type { Result } from '../shared/result.ts';
import { pushLead } from './hasat-client.ts';
import type { CrmError, CrmSettings } from './hasat-client.ts';

const BATCH_SIZE = 20;
export const MAX_ATTEMPTS = 5;
export type SyncWorker = { stop: () => void; trigger: () => void };

type State = { until: number; timer?: NodeJS.Timeout; inflight: Map<string, Promise<Result<boolean, CrmError>>> };
const states = new WeakMap<DatabaseSync, State>();

function stateOf(db: DatabaseSync): State {
  let s = states.get(db);
  if (!s) states.set(db, (s = { until: 0, inflight: new Map() }));
  return s;
}

function clearWait(s: State): void {
  s.until = 0;
  if (s.timer) clearTimeout(s.timer);
  s.timer = undefined;
}

function waitLeft(db: DatabaseSync): number {
  const s = stateOf(db);
  if (s.until <= 0) return 0;
  const rem = s.until - now().getTime();
  return rem > 0 ? rem : (clearWait(s), 0);
}

function setWait(db: DatabaseSync, sec: number): void {
  const s = stateOf(db);
  const ms = Math.max(1, sec) * 1000;
  const until = now().getTime() + ms;
  if (until >= s.until) {
    clearWait(s);
    s.until = until;
    s.timer = setTimeout(() => clearWait(s), ms);
    s.timer.unref();
  }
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
  if (waitLeft(db) > 0) return ok(0);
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
