import { describe, expect, it } from "vitest";
import { dayParts, sofiaClock, sofiaDate, sofiaMinute, weekFrom, type SofiaDate } from "../src/domain/dates";

const day = (value: string) => value as SofiaDate;

describe("sofiaDate", () => {
  it("reads the date in Sofia, not in UTC", () => {
    expect(sofiaDate(Date.parse("2026-12-20T22:30Z"))).toBe("2026-12-21");
    expect(sofiaDate(Date.parse("2026-12-20T21:30Z"))).toBe("2026-12-20");
  });

  it("follows the October 2026 clock change", () => {
    expect(sofiaDate(Date.parse("2026-10-24T21:30Z"))).toBe("2026-10-25");
    expect(sofiaDate(Date.parse("2026-10-25T21:30Z"))).toBe("2026-10-25");
    expect(sofiaDate(Date.parse("2026-10-25T22:30Z"))).toBe("2026-10-26");
  });
});

describe("sofiaClock and sofiaMinute", () => {
  it.each([
    ["2026-12-20T22:30Z", "00:30", 30],
    ["2026-12-21T21:59Z", "23:59", 1439],
    ["2026-07-01T06:05Z", "09:05", 545],
  ])("%s is %s in Sofia", (text, clock, minute) => {
    expect(sofiaClock(Date.parse(text))).toBe(clock);
    expect(sofiaMinute(Date.parse(text))).toBe(minute);
  });
});

describe("weekFrom", () => {
  it("starts today and crosses a month end", () => {
    expect(weekFrom(day("2026-11-28"))).toEqual(["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
  });

  it("crosses a year end", () => {
    expect(weekFrom(day("2026-12-28"))).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  });

  it("gives 7 distinct dates across the October 2026 clock change", () => {
    const week = weekFrom(day("2026-10-22"));
    expect(week).toEqual(["2026-10-22", "2026-10-23", "2026-10-24", "2026-10-25", "2026-10-26", "2026-10-27", "2026-10-28"]);
    expect(new Set(week).size).toBe(7);
  });
});

describe("dayParts", () => {
  it("names the weekday, date and month", () => {
    expect(dayParts(day("2026-12-21"))).toEqual({ weekday: "Monday", weekdayShort: "Mon", date: 21, month: "December" });
  });
});
