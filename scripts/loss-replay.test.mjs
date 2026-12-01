import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replayLoss } from '../src/lib/lossReplay.ts';

const row = { start: '2026-11-01T10:00:00Z', end: '2026-11-01T10:15:00Z',
  expectedMw: 20, actualMw: 18, exportLimitMw: 18, sourceRef: 'historian:42' };
const replay = (...rows) => replayLoss(JSON.stringify(rows));

test('quantifies historical loss without inferring responsibility or verified recovery', () => {
  const result = replay(row);
  assert.equal(result.estimatedLossMwh, 0.5);
  assert.equal(result.cause, 'Unclassified');
  assert.equal(result.verifiedRecoveryMwh, null);
  assert.equal(result.intervals[0].sourceRef, row.sourceRef);
  assert.equal(result.intervals[0].matchesLimit, true);
});

test('excludes gaps and does not count above-baseline generation as loss', () => {
  const result = replay(row, {...row, start: '2026-11-01T10:30:00Z', end: '2026-11-01T10:45:00Z', actualMw: 21});
  assert.equal(result.gapMinutes, 15);
  assert.equal(result.estimatedLossMwh, 0.5);
});

test('rejects overlaps, missing provenance and invalid measurements', () => {
  assert.throws(() => replay(row, row), /Invalid interval 2/);
  assert.throws(() => replay({...row, sourceRef: ''}), /Invalid interval 1/);
  assert.throws(() => replay({...row, actualMw: -1}), /Invalid interval 1/);
  assert.throws(() => replay(null), /Invalid interval 1/);
  assert.throws(() => replay({...row, start: '2026-02-30T10:00:00Z', end: '2026-03-02T10:15:00Z'}), /Invalid interval 1/);
});
