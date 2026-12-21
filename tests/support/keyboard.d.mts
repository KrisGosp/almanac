import type { Locator, Page } from "@playwright/test";

export function tabKey(page: Page): "Tab" | "Alt+Tab";
export function tabTo(page: Page, target: Locator): Promise<void>;
