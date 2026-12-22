import type { Page } from "@playwright/test";

export function setTabVisible(page: Page, visible: boolean): Promise<void>;
/** Dispatches the browser's `online` event. */
export function comeOnline(page: Page): Promise<void>;
