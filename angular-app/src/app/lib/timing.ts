export interface TimingSummary {
  runs: number;
  total: number;
  average: number;
  min: number;
  max: number;
}

export function summarize(durations: readonly number[]): TimingSummary {
  if (!durations.length) return { runs: 0, total: 0, average: 0, min: 0, max: 0 };
  const total = durations.reduce((sum, d) => sum + d, 0);
  return {
    runs: durations.length,
    total,
    average: total / durations.length,
    min: Math.min(...durations),
    max: Math.max(...durations),
  };
}
