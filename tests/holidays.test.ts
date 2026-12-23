import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { weekFrom, type SofiaDate } from "../src/domain/dates";
import { holidayNames, parseHolidays, yearsOf, type Holiday } from "../src/domain/holidays";

const day = (value: string) => value as SofiaDate;

function fixture(year: number | string): readonly Holiday[] {
  const parsed = parseHolidays(JSON.parse(readFileSync(new URL(`../fixtures/nager/${year}.json`, import.meta.url), "utf8")));
  if (!parsed) throw new Error(`fixture ${year} did not parse`);
  return parsed;
}

describe("yearsOf", () => {
  it("gives one year for the week of 21 December 2026", () => {
    expect(yearsOf(weekFrom(day("2026-12-21")))).toEqual([2026]);
  });

  it("gives both years for the week of 26 December 2026", () => {
    expect(yearsOf(weekFrom(day("2026-12-26")))).toEqual([2026, 2027]);
  });
});

describe("holidayNames with both fixtures", () => {
  const both = [...fixture(2026), ...fixture(2027)];

  it("labels 26 December and 1 January in the week of 26 December 2026 and nothing else", () => {
    const names = weekFrom(day("2026-12-26")).map((d) => holidayNames(both, d));
    expect(names).toEqual([["Second day of Christmas"], [], [], [], [], [], ["New Year's Day"]]);
  });

  it("gives Christmas Eve, Christmas Day and Second day of Christmas in the week of 21 December 2026", () => {
    const names = weekFrom(day("2026-12-21")).map((d) => holidayNames(both, d));
    expect(names).toEqual([[], [], [], ["Christmas Eve"], ["Christmas Day"], ["Second day of Christmas"], []]);
  });

  it("gives two names for 2027-05-01, in source order", () => {
    expect(holidayNames(both, day("2027-05-01"))).toEqual(["International Workers' Day", "Holy Saturday"]);
  });

  it("uses the English name, not the local one", () => {
    expect(holidayNames(both, day("2026-12-25"))).toEqual(["Christmas Day"]);
  });
});

describe("holidayNames with two holidays of one name on a day", () => {
  const duplicate = fixture("duplicate-2026");
  const long = "Day of the Bulgarian Enlighteners, Teachers, Librarians and Community Centre Volunteers";

  it("gives each name once", () => {
    expect(duplicate.filter((holiday) => holiday.day === "2026-12-25")).toHaveLength(2);
    expect(duplicate.filter((holiday) => holiday.day === "2026-12-27")).toHaveLength(2);
    expect(holidayNames(duplicate, day("2026-12-25"))).toEqual(["Christmas Day"]);
    expect(holidayNames(duplicate, day("2026-12-27"))).toEqual([long]);
  });

  it("keeps the source order of the names that stay", () => {
    const on = day("2026-12-25");
    const names = ["B", "A", "B", "C", "A"].map((name) => ({ day: on, name }));
    expect(holidayNames(names, on)).toEqual(["B", "A", "C"]);
  });
});

describe("parseHolidays", () => {
  it("rejects a body that is not an array", () => {
    expect(parseHolidays({})).toBeUndefined();
    expect(parseHolidays(null)).toBeUndefined();
    expect(parseHolidays("2026")).toBeUndefined();
  });

  it("rejects an array with an item that has no name", () => {
    expect(parseHolidays([{ date: "2026-12-25", name: "Christmas Day" }, { date: "2026-12-26" }])).toBeUndefined();
  });

  it("rejects an empty name, a bad date and a non-object item", () => {
    expect(parseHolidays([{ date: "2026-12-25", name: "" }])).toBeUndefined();
    expect(parseHolidays([{ date: "25 December", name: "Christmas Day" }])).toBeUndefined();
    expect(parseHolidays(["2026-12-25"])).toBeUndefined();
  });

  it("parses the fixtures with 15 and 14 holidays", () => {
    expect(fixture(2026)).toHaveLength(15);
    expect(fixture(2027)).toHaveLength(14);
  });

  it("accepts an empty array", () => {
    expect(parseHolidays([])).toEqual([]);
  });
});
