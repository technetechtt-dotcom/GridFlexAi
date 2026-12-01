import { useState } from 'react';
import { replayLoss } from '../lib/lossReplay';

export function LossReplayPanel() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<ReturnType<typeof replayLoss> | null>(null);
  const [review, setReview] = useState('');
  const [error, setError] = useState('');
  const run = () => {
    setReview('');
    try { setResult(replayLoss(input)); setError(''); }
    catch (err) { setResult(null); setError(err instanceof Error ? err.message : 'Invalid replay data.'); }
  };
  const download = () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify({
      ...result, reviewStatus: 'draft', localReviewNotes: review
    }, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gridflex-loss-review-draft.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <section aria-labelledby="loss-replay-heading" className="space-y-3 rounded-xl border border-slate-800 p-4">
      <h2 id="loss-replay-heading" className="font-semibold text-slate-100">Loss Casebook · historical replay</h2>
      <p className="text-sm text-slate-400">Read-only pilot tool. Data and draft notes stay in this browser unless you download them. Nothing is saved to the case database or sent to the plant.</p>
      <label className="block text-sm text-slate-200">
        Historical interval records (JSON)
        <textarea value={input} maxLength={1000000} rows={5} spellCheck={false}
          onChange={(e) => { setInput(e.target.value); setResult(null); setReview(''); setError(''); }}
          className="mt-1 w-full rounded border border-slate-700 bg-slate-950 p-2 font-mono"
          placeholder={'[{"start":"2026-11-01T10:00:00Z","end":"2026-11-01T10:15:00Z","expectedMw":20,"actualMw":18,"exportLimitMw":18,"sourceRef":"historian:row-42"}]'} />
      </label>
      <p className="text-xs text-slate-400">Use chronological, non-overlapping intervals up to one hour, with time in UTC and average power in MW. Keep baseline and meter readings on the same measurement boundary. Export limit is optional.</p>
      <button type="button" disabled={!input.trim()} onClick={run} className="rounded bg-teal-700 px-3 py-2 text-white disabled:opacity-50">Run replay</button>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      {result && <div aria-live="polite" className="space-y-2 text-sm text-slate-200">
        <p>Estimated loss over supplied intervals: {result.estimatedLossMwh.toFixed(3)} MWh. Internal gaps: {result.gapMinutes.toFixed(1)} minutes (excluded).</p>
        <p>{result.observedCondition}. Cause: unclassified. Verified recovery: not assessed.</p>
        <p>Check the baseline, meter alignment, equipment status and dispatch records before attributing the loss.</p>
        <details><summary>Source records ({result.intervals.length})</summary>
          <ul className="max-h-56 list-disc overflow-auto pl-5">
            {result.intervals.map((row) => <li key={row.start} className="break-words">{row.start} · {row.sourceRef} · {row.estimatedLossMwh.toFixed(3)} MWh estimated</li>)}
          </ul>
        </details>
        <label className="block">Engineer review notes (draft)
          <textarea rows={3} maxLength={4000} value={review} onChange={(e) => setReview(e.target.value)}
            className="mt-1 w-full rounded border border-slate-700 bg-slate-950 p-2" />
        </label>
        <button type="button" onClick={download} className="rounded border border-slate-600 px-3 py-2">Download draft review</button>
      </div>}
    </section>
  );
}
