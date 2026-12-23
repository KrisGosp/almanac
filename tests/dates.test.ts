import { describe, expect, it } from "vitest";
import { clockIn, dayIn, dayParts, minuteIn, weekFrom, type Day } from "../src/domain/dates";

const day = (value: string) => value as Day;

describe("dayIn", () => {
  it.each([
    ["2026-12-20T22:30Z", "Europe/Sofia", "2026-12-21"],
    ["2026-12-20T21:30Z", "Europe/Sofia", "2026-12-20"],
    ["2026-12-22T20:00Z", "Europe/Sofia", "2026-12-22"],
    ["2026-12-22T20:00Z", "Asia/Tokyo", "2026-12-23"],
    ["2026-12-22T03:00Z", "America/Los_Angeles", "2026-12-21"],
    ["2026-12-31T18:29Z", "Asia/Kolkata", "2026-12-31"],
    ["2026-12-31T18:30Z", "Asia/Kolkata", "2027-01-01"],
  ])("%s in %s is %s", (text, timeZone, day) => {
    expect(dayIn(timeZone, Date.parse(text))).toBe(day);
  });

  it("follows the October 2026 clock change", () => {
    expect(dayIn("Europe/Sofia", Date.parse("2026-10-24T21:30Z"))).toBe("2026-10-25");
    expect(dayIn("Europe/Sofia", Date.parse("2026-10-25T21:30Z"))).toBe("2026-10-25");
    expect(dayIn("Europe/Sofia", Date.parse("2026-10-25T22:30Z"))).toBe("2026-10-26");
  });
});

describe("clockIn and minuteIn", () => {
  it.each([
    ["2026-12-20T22:30Z", "Europe/Sofia", "00:30", 30],
    ["2026-12-21T21:59Z", "Europe/Sofia", "23:59", 1439],
    ["2026-07-01T06:05Z", "Europe/Sofia", "09:05", 545],
    ["2026-12-22T20:00Z", "Asia/Tokyo", "05:00", 300],
    ["2026-12-22T20:00Z", "Asia/Kathmandu", "01:45", 105],
  ])("%s in %s is %s", (text, timeZone, clock, minute) => {
    expect(clockIn(timeZone, Date.parse(text))).toBe(clock);
    expect(minuteIn(timeZone, Date.parse(text))).toBe(minute);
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
