import type { Page } from "@playwright/test";

export function setTabVisible(page: Page, visible: boolean): Promise<void>;
export function comeOnline(page: Page): Promise<void>;
