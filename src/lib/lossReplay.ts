type Sample = {
  start: string;
  end: string;
  expectedMw: number;
  actualMw: number;
  exportLimitMw?: number;
  sourceRef: string;
};

function validMw(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100_000;
}

function utcTime(value: unknown): number {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(value)) return NaN;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 19) !== value.slice(0, 19)) return NaN;
  return ms;
}

export function replayLoss(raw: string) {
  if (raw.length > 1_000_000) throw new Error('Input exceeds the replay size limit.');
  const input: unknown = JSON.parse(raw);
  if (!Array.isArray(input) || input.length === 0 || input.length > 1000) {
    throw new Error('Supply between 1 and 1,000 interval records.');
  }
  let previousEnd = -Infinity;
  let gapMinutes = 0;
  const intervals = input.map((item: Sample, index) => {
    const start = utcTime(item?.start);
    const end = utcTime(item?.end);
    if (!Number.isFinite(start) ||
        !Number.isFinite(end) || end <= start || end - start > 3600_000 ||
        start < previousEnd || !validMw(item.expectedMw) || !validMw(item.actualMw) ||
        (item.exportLimitMw !== undefined && !validMw(item.exportLimitMw)) ||
        typeof item.sourceRef !== 'string' || !item.sourceRef.trim() || item.sourceRef.length > 300) {
      throw new Error(`Invalid interval ${index + 1}. Check UTC timestamps, order, power values and source reference.`);
    }
    if (Number.isFinite(previousEnd)) gapMinutes += (start - previousEnd) / 60000;
    previousEnd = end;
    const estimatedLossMwh = Math.max(0, item.expectedMw - item.actualMw) * (end - start) / 3600_000;
    // A matching setpoint supports an observed constraint, not an attribution.
    const matchesLimit = item.exportLimitMw !== undefined &&
      item.expectedMw > item.exportLimitMw && estimatedLossMwh > 0 &&
      Math.abs(item.actualMw - item.exportLimitMw) <= 0.05;
    return {
      start: item.start, end: item.end, expectedMw: item.expectedMw, actualMw: item.actualMw,
      exportLimitMw: item.exportLimitMw, sourceRef: item.sourceRef, estimatedLossMwh, matchesLimit
    };
  });
  return {
    modelVersion: 'historical-replay-v1',
    estimatedLossMwh: intervals.reduce((sum, row) => sum + row.estimatedLossMwh, 0),
    gapMinutes,
    observedCondition: intervals.some((row) => row.matchesLimit)
      ? 'Some intervals are consistent with the recorded export limit'
      : 'No export-limit match established',
    cause: 'Unclassified',
    verifiedRecoveryMwh: null,
    intervals
  };
}
