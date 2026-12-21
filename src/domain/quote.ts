import type { SofiaDate } from "./dates";

export type Quote = { text: string; author: string };

const dayMs = 86_400_000;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

export function parseQuotes(json: unknown): readonly Quote[] | undefined {
  if (!isRecord(json) || !Array.isArray(json.quotes)) return undefined;
  const quotes: Quote[] = [];
  for (const item of json.quotes) {
    if (!isRecord(item)) return undefined;
    const { quote, author } = item;
    if (typeof quote !== "string" || quote === "") return undefined;
    if (typeof author !== "string" || author === "") return undefined;
    quotes.push({ text: quote, author });
  }
  return quotes;
}

export function quoteOfDay(quotes: readonly Quote[], day: SofiaDate): Quote | undefined {
  const daysSinceEpoch = Date.parse(day) / dayMs;
  return quotes[daysSinceEpoch % quotes.length];
}
