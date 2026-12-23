import { expect, it } from "vitest";
import { retryWaitMs } from "../src/domain/retry";

it("waits 30 s, 2 min, then 10 min after every further failure", () => {
  expect([1, 2, 3, 4, 5].map(retryWaitMs)).toEqual([30_000, 120_000, 600_000, 600_000, 600_000]);
});
