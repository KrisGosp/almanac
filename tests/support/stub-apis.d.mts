import type { Page } from "@playwright/test";

export type Answer = string | number;
/** One answer for every request, or a list: request n to a URL gets item n, and the last item repeats. */
export type Answers = Answer | readonly Answer[];
export type ApiResponses = { openMeteo?: Answers; nager?: Answers | Record<string, Answers>; dummyjson?: Answers };

export function consoleErrors(page: Page): string[];
/** A preset name, data in the MVP or the `almanac.v2` format, or raw text. Data goes under the key of its version, raw text under `almanac` unless `key` is given. */
export type Saved = string | { raw: string; key?: "almanac" | "almanac.v2" } | object;

export function savedPreset(name: string): object;
export function seedSaved(page: Page, saved: Saved): Promise<void>;
export function stubApis(page: Page, scenarioName: string, overrides?: ApiResponses, options?: { saved?: Saved }): Promise<void>;
