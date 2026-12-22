import type { Page, Request } from "@playwright/test";

export type ApiRequests = Record<"forecast" | "holidays" | "quote", Request[]>;

/** Every request the page makes to each API from now on, oldest first. */
export function apiRequests(page: Page): ApiRequests;
/** How many requests each API has had. First waits for a new local request, so that an earlier API request cannot still be on its way here. */
export function requestCounts(page: Page, requests: ApiRequests): Promise<Record<keyof ApiRequests, number>>;
/** Waits until request n of the list has started and the page has handled its answer. Move the mocked clock only after this, or the 8 second timeout can fire first. */
export function answered(page: Page, list: readonly Request[], n: number): Promise<void>;
