import { sortLeads } from './admin-sort.js';

const tbody = document.querySelector('#leads tbody');
const summary = document.querySelector('#summary');
const reconcileBtn = document.querySelector('#reconcile');
const when = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', dateStyle: 'short', timeStyle: 'short' });
const CRM_LABELS = { pending: 'Bekliyor', sent: 'Gönderildi', failed: 'Hata' };
let currentLeads = [];

function cell(text, className) {
  const td = document.createElement('td');
  td.textContent = text;
  if (className) td.className = className;
  return td;
}

function badge(text, kind) {
  const span = document.createElement('span');
  span.className = `badge ${kind}`;
  span.textContent = text;
  return span;
}

function crmCell(lead) {
  const td = cell('');
  td.append(badge(CRM_LABELS[lead.crm_status] ?? lead.crm_status, `crm-${lead.crm_status}`));
  if (!lead.consent) td.append(badge('Rıza yok', 'crm-pending'));
  if (lead.consent && lead.crm_status !== 'sent') {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'small', textContent: 'Yeniden dene' });
    b.addEventListener('click', () => void retryLead(lead.id, b));
    td.append(b);
  }
  if (lead.crm_last_error) td.append(cellText(lead.crm_last_error));
  return td;
}

function cellText(t) {
  const d = document.createElement('div');
  d.className = 'crm-error';
  d.textContent = t;
  return d;
}

function render(leads) {
  const nowMs = Date.now();
  tbody.replaceChildren(
    ...leads.map((lead) => {
      const tr = document.createElement('tr');
      const flags = cell('');
      if (lead.urgent) flags.append(badge('Acil', 'urgent'));
      if (Date.parse(lead.respond_by) < nowMs) flags.append(badge('Süresi geçti', 'late'));
      tr.append(
        cell(when.format(new Date(lead.created_at))),
        cell(lead.name),
        cell(lead.email),
        cell(lead.company ?? '–'),
        cell(lead.messages.at(-1) ?? '', 'message'),
        flags,
        cell(when.format(new Date(lead.respond_by))),
        crmCell(lead),
      );
      return tr;
    }),
  );
  summary.textContent = `${leads.length} talep`;
}

async function retryLead(id, btn) {
  btn.disabled = true;
  try {
    const res = await fetch(`/api/leads/${encodeURIComponent(id)}/retry`, { method: 'POST' });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error?.message ?? `HTTP ${res.status}`);
    currentLeads = currentLeads.map((l) => (l.id === body.id ? body : l));
    render(sortLeads(currentLeads));
    summary.textContent = `CRM durumu: ${CRM_LABELS[body.crm_status] ?? body.crm_status}`;
  } catch (e) {
    summary.textContent = `Yeniden deneme başarısız (${e.message}).`;
    btn.disabled = false;
  }
}

async function reconcile() {
  reconcileBtn.disabled = true;
  try {
    const res = await fetch('/api/crm/reconcile', { method: 'POST' });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error?.message ?? `HTTP ${res.status}`);
    await load(`Mutabakat tamam (${body.synced ?? 0} eşleşti, ${body.reset ?? 0} sıfırlandı)`);
  } catch (e) {
    summary.textContent = `Mutabakat başarısız (${e.message}).`;
  } finally {
    reconcileBtn.disabled = false;
  }
}

async function load(notice) {
  try {
    const res = await fetch('/api/leads');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { leads } = await res.json();
    currentLeads = leads;
    render(sortLeads(leads));
    if (typeof notice === 'string' && notice) summary.textContent = `${notice} · ${leads.length} talep`;
  } catch (e) {
    summary.textContent = `Talepler yüklenemedi (${e.message}).`;
  }
}

document.querySelector('#refresh').addEventListener('click', () => void load());
reconcileBtn.addEventListener('click', () => void reconcile());
void load();
