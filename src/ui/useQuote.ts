import type { SofiaDate } from "../domain/dates";
import { parseQuotes, quoteOfDay, type Quote } from "../domain/quote";
import { useRemote, type ApiRequest } from "./remote";

const request: ApiRequest<readonly Quote[]> = { key: "quotes", url: "https://dummyjson.com/quotes?limit=0", parse: parseQuotes };

export function useQuote(today: SofiaDate | null): Quote | undefined {
  const quotes = useRemote(request);
  return today === null || quotes.status !== "ok" ? undefined : quoteOfDay(quotes.value, today);
}
