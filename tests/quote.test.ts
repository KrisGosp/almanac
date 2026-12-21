import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sofiaDate, type SofiaDate } from "../src/domain/dates";
import { parseQuotes, quoteOfDay } from "../src/domain/quote";

const body = JSON.parse(readFileSync(new URL("../fixtures/dummyjson/quotes.json", import.meta.url), "utf8"));
const day = (value: string) => value as SofiaDate;

function fixture() {
  const parsed = parseQuotes(body);
  if (!parsed) throw new Error("the quotes fixture did not parse");
  return parsed;
}

const at = (time: string) => quoteOfDay(fixture(), sofiaDate(Date.parse(time)));

describe("quoteOfDay with the 5-quote fixture", () => {
  const aristotle = { text: "The Roots Of Education Are Bitter, But The Fruit Is Sweet.", author: "Aristotle" };

  it("gives the same quote at 00:00, 09:00 and 23:59 Sofia on 21 December", () => {
    expect(at("2026-12-21T00:00:00+02:00")).toEqual(aristotle);
    expect(at("2026-12-21T09:00:00+02:00")).toEqual(aristotle);
    expect(at("2026-12-21T23:59:00+02:00")).toEqual(aristotle);
  });

  it("gives the next quote at 00:00 Sofia on 22 December", () => {
    expect(at("2026-12-22T00:00:00+02:00")).toEqual(fixture()[4]);
    expect(fixture()[4].author).toBe("Muhammad Ali");
  });

  it("wraps after 5 days", () => {
    const week = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26"].map((date) => quoteOfDay(fixture(), day(date)));
    expect(week).toEqual([3, 4, 0, 1, 2, 3].map((index) => fixture()[index]));
  });
});

describe("quoteOfDay with an empty list", () => {
  it("gives undefined", () => {
    expect(quoteOfDay([], day("2026-12-21"))).toBeUndefined();
  });
});

describe("parseQuotes", () => {
  it("parses the fixture into 5 quotes with text and author", () => {
    expect(fixture()).toHaveLength(5);
    expect(fixture()[0]).toEqual({ text: "Your heart is the size of an ocean. Go find yourself in its hidden depths.", author: "Rumi" });
  });

  it("rejects a body with no quotes array", () => {
    expect(parseQuotes({ total: 0, skip: 0, limit: 0 })).toBeUndefined();
    expect(parseQuotes({ quotes: { quote: "Hi", author: "Rumi" } })).toBeUndefined();
    expect(parseQuotes(body.quotes)).toBeUndefined();
    expect(parseQuotes(null)).toBeUndefined();
    expect(parseQuotes(undefined)).toBeUndefined();
  });

  it("rejects a list with one malformed or empty item", () => {
    const good = { id: 1, quote: "Hi", author: "Rumi" };
    for (const bad of [{ quote: "Hi" }, { author: "Rumi" }, { quote: "", author: "Rumi" }, { quote: "Hi", author: "" }, { quote: 7, author: "Rumi" }, "Hi", null]) {
      expect(parseQuotes({ quotes: [good, bad] })).toBeUndefined();
    }
  });

  it("accepts an empty list", () => {
    expect(parseQuotes({ quotes: [] })).toEqual([]);
  });
});
