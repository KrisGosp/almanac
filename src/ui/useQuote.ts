import { useEffect, useState } from "react";
import type { SofiaDate } from "../domain/dates";
import { parseQuotes, quoteOfDay, type Quote } from "../domain/quote";
import { getJson } from "../platform/http";

let request: Promise<readonly Quote[] | undefined> | undefined;

export function useQuote(today: SofiaDate | null): Quote | undefined {
  const [quotes, setQuotes] = useState<readonly Quote[]>([]);
  useEffect(() => {
    let mounted = true;
    request ??= getJson("https://dummyjson.com/quotes?limit=0").then(parseQuotes);
    void request.then((loaded) => {
      if (mounted && loaded) setQuotes(loaded);
    });
    return () => {
      mounted = false;
    };
  }, []);
  return today === null ? undefined : quoteOfDay(quotes, today);
}
