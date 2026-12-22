import type { Page } from "@playwright/test";

/** A fixture path, "fail" (500), "hang", or a status such as 503. */
export type Answer = string | number;
/** One answer for every request, or a list: request n to a URL gets item n, and the last item repeats. */
export type Answers = Answer | readonly Answer[];
/** Nager.Date also takes answers per year. */
export type ApiResponses = Partial<Record<"openMeteo" | "nager" | "dummyjson", Answers | Record<string, Answers>>>;

export function consoleErrors(page: Page): string[];
export type Saved = string | { raw: string } | object;

export function seedSaved(page: Page, saved: Saved): Promise<void>;
export function stubApis(page: Page, scenarioName: string, overrides?: ApiResponses, options?: { saved?: Saved }): Promise<void>;
