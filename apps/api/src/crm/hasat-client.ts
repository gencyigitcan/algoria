import type { Lead } from '../leads/repository.ts';
import { log } from '../shared/log.ts';
import { appError, err, ok } from '../shared/result.ts';
import type { AppError, Result } from '../shared/result.ts';

export type CrmSettings = { crmUrl: string; crmApiKey: string };
export type PushResult = { crmId: string | null; status: number };
export type CrmError = AppError & { retryAfterSec?: number; permanent?: boolean };
export type HasatPage = { data: { id: string; external_ref: string | null }[]; nextCursor: string };

const REQUEST_TIMEOUT_MS = 5000;

export function toHasatPayload(lead: Lead): Record<string, unknown> {
  return {
    external_ref: lead.id,
    full_name: lead.name,
    email: lead.email,
    phone: lead.phone,
    company: lead.company,
    note: lead.messages.join('\n\n'),
    priority: lead.urgent ? 'high' : 'normal',
    due_at: lead.respond_by,
  };
}

function describe(e: unknown): string {
  const cause = (e as { cause?: unknown }).cause;
  if (cause instanceof Error) return cause.message;
  return e instanceof Error ? e.message : String(e);
}

async function readJson(res: Response): Promise<Record<string, unknown>> {
  try {
    const body = await res.json();
    return typeof body === 'object' && body !== null ? body : {};
  } catch {
    return {};
  }
}

async function parseResponse(res: Response): Promise<Result<Record<string, unknown>, CrmError>> {
  if (res.status === 429) {
    const raw = Number(res.headers.get('retry-after'));
    const retryAfterSec = Number.isFinite(raw) && raw > 0 ? Math.ceil(raw) : 5;
    return err({ ...appError('crm_rate_limited', `Hasat hız sınırı (${retryAfterSec} sn)`), retryAfterSec });
  }
  if (res.status >= 500) return err(appError('crm_unavailable', `Hasat CRM ${res.status}`));
  const body = await readJson(res);
  if (!res.ok) {
    const msg = typeof body.message === 'string' ? `: ${body.message}` : '';
    return err({ ...appError('crm_rejected', `Hasat CRM ${res.status}${msg}`), permanent: true });
  }
  return ok(body);
}

export async function pushLead(settings: CrmSettings, lead: Lead): Promise<Result<PushResult, CrmError>> {
  if (!lead.consent) return err({ ...appError('consent_required', 'Açık rıza yok'), permanent: true });
  let res: Response;
  try {
    res = await fetch(`${settings.crmUrl}/v1/leads`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${settings.crmApiKey}`,
        'idempotency-key': lead.id,
      },
      body: JSON.stringify(toHasatPayload(lead)),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (e) {
    return err(appError('crm_unreachable', describe(e)));
  }
  const parsed = await parseResponse(res);
  if (!parsed.ok) return parsed;
  const crmId = typeof parsed.value.id === 'string' ? parsed.value.id : null;
  if (!crmId) return err(appError('crm_invalid_response', 'Hasat yanıtında id yok'));
  log.info('crm.push', { lead: lead.id, status: res.status, crm_id: crmId });
  return ok({ crmId, status: res.status });
}

export async function fetchHasatPage(settings: CrmSettings, cursor: string | null): Promise<Result<HasatPage, CrmError>> {
  const qs = cursor ? `limit=50&cursor=${encodeURIComponent(cursor)}` : 'limit=50';
  let res: Response;
  try {
    res = await fetch(`${settings.crmUrl}/v1/leads?${qs}`, {
      headers: { authorization: `Bearer ${settings.crmApiKey}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (e) {
    return err(appError('crm_unreachable', describe(e)));
  }
  const parsed = await parseResponse(res);
  if (!parsed.ok) return parsed;
  const raw = Array.isArray(parsed.value.data) ? parsed.value.data : [];
  const data = raw
    .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string')
    .map((x) => ({ id: String(x.id), external_ref: typeof x.external_ref === 'string' ? x.external_ref : null }));
  return ok({ data, nextCursor: typeof parsed.value.next_cursor === 'string' ? parsed.value.next_cursor : '0' });
}
