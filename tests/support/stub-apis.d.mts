import type { Page } from "@playwright/test";

export type ApiResponses = Partial<Record<"openMeteo" | "nager" | "dummyjson", string | Record<string, string>>>;

export function consoleErrors(page: Page): string[];
export type Saved = string | { raw: string } | object;

export function seedSaved(page: Page, saved: Saved): Promise<void>;
export function stubApis(page: Page, scenarioName: string, overrides?: ApiResponses, options?: { saved?: Saved }): Promise<void>;
