const waitsMs = [30_000, 120_000, 600_000];

export function retryWaitMs(failures: number): number {
  return waitsMs[Math.min(failures, waitsMs.length) - 1];
}
