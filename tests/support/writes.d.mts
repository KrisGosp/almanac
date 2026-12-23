import type { Page } from "@playwright/test";

/** Counts `Storage.prototype.setItem` calls and `drop` events from now until the next load. */
export function watchWrites(page: Page): Promise<() => Promise<{ writes: number; drops: number }>>;
