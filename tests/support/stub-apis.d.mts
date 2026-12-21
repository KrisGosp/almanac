import type { Page } from "@playwright/test";

export type ApiResponses = Partial<Record<"openMeteo" | "nager" | "dummyjson", string | Record<string, string>>>;

export function consoleErrors(page: Page): string[];
export function stubApis(page: Page, scenarioName: string, overrides?: ApiResponses): Promise<void>;
