import assert from 'node:assert/strict';
import { test } from 'node:test';
import { responseDeadline } from '../apps/api/src/leads/business-hours.ts';

test('acil talep mesai içinde 2 iş saati sonra yanıtlanmalı', () => {
  const due = responseDeadline(new Date('2026-10-27T10:00:00.000Z'), true);
  assert.equal(due.toISOString(), '2026-10-27T12:00:00.000Z');
});

test('acil olmayan talep 2 iş günü sonra yanıtlanmalı', () => {
  const due = responseDeadline(new Date('2026-10-27T10:00:00.000Z'), false);
  assert.equal(due.toISOString(), '2026-10-29T10:00:00.000Z');
});

test('İstanbul mesaisi (UTC+3): Cuma 18:30, sabah 08:30, akşam 17:00 ve 18:00 sınırı', () => {
  assert.equal(responseDeadline(new Date('2026-10-23T15:30:00.000Z'), true).toISOString(), '2026-10-26T08:00:00.000Z');
  assert.equal(responseDeadline(new Date('2026-10-27T05:30:00.000Z'), true).toISOString(), '2026-10-27T08:00:00.000Z');
  assert.equal(responseDeadline(new Date('2026-10-26T07:00:00.000Z'), true).toISOString(), '2026-10-26T09:00:00.000Z');
  assert.equal(responseDeadline(new Date('2026-10-29T14:00:00.000Z'), true).toISOString(), '2026-10-30T07:00:00.000Z');
  assert.equal(responseDeadline(new Date('2026-10-27T15:00:00.000Z'), true).toISOString(), '2026-10-28T08:00:00.000Z');
});
