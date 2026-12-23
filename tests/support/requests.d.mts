import type { Page, Request } from "@playwright/test";

export type ApiRequests = Record<"forecast" | "holidays" | "quote", Request[]>;

export function apiRequests(page: Page): ApiRequests;
export function requestCounts(page: Page, requests: ApiRequests): Promise<Record<keyof ApiRequests, number>>;
export function answered(page: Page, list: readonly Request[], n: number): Promise<void>;
