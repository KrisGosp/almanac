const waitsMs = [30_000, 120_000, 600_000];

/** How long to wait after the given number of failures. The last wait repeats. */
export function retryWaitMs(failures: number): number {
  return waitsMs[Math.min(failures, waitsMs.length) - 1];
}
