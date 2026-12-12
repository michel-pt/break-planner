import { describe, expect, it } from "vitest";
import { addDays, daypartOf, instantAt, localDateOf, mondayOf } from "./time";

// Berlin is UTC+1 in winter and UTC+2 in summer.
const winter = (time: string) => new Date(`2026-03-11T${time}+01:00`);

describe("daypartOf", () => {
  it.each([
    ["06:00:00", "morning"],
    ["11:59:59", "morning"],
    ["12:00:00", "daytime"],
    ["16:59:59", "daytime"],
    ["17:00:00", "access"],
    ["19:59:59", "access"],
    ["20:00:00", "prime"],
    ["22:59:59", "prime"],
    ["23:00:00", "late"],
    ["05:59:59", "late"],
  ] as const)("%s is %s", (time, expected) => {
    expect(daypartOf(winter(time))).toBe(expected);
  });

  it("uses Berlin time, not UTC", () => {
    // 19:30 UTC is 20:30 in Berlin in winter: prime, not access.
    expect(daypartOf(new Date("2026-03-11T19:30:00Z"))).toBe("prime");
  });

  it("follows daylight saving time", () => {
    // 18:30 UTC is 20:30 in Berlin in summer.
    expect(daypartOf(new Date("2026-07-01T18:30:00Z"))).toBe("prime");
  });
});

describe("localDateOf", () => {
  it("gives the Berlin calendar date", () => {
    // 23:30 UTC on the 11th is already the 12th in Berlin.
    expect(localDateOf(new Date("2026-03-11T23:30:00Z"))).toBe("2026-03-12");
  });
});

describe("instantAt", () => {
  it("converts Berlin winter time", () => {
    expect(instantAt("2026-03-11", 20 * 60 + 15).toISOString()).toBe(
      "2026-03-11T19:15:00.000Z",
    );
  });

  it("converts Berlin summer time", () => {
    expect(instantAt("2026-07-01", 20 * 60 + 15).toISOString()).toBe(
      "2026-07-01T18:15:00.000Z",
    );
  });

  it("is correct on the day the clocks change", () => {
    // 29 March 2026: clocks jump from 02:00 to 03:00, so 06:00 is already UTC+2.
    expect(instantAt("2026-03-29", 6 * 60).toISOString()).toBe(
      "2026-03-29T04:00:00.000Z",
    );
  });
});

describe("addDays", () => {
  it("crosses month ends and goes back", () => {
    expect(addDays("2026-02-27", 3)).toBe("2026-03-02");
    expect(addDays("2026-03-02", -1)).toBe("2026-03-01");
  });
});

describe("mondayOf", () => {
  it.each([
    ["2026-03-09", "2026-03-09"], // Monday
    ["2026-03-11", "2026-03-09"], // Wednesday
    ["2026-03-15", "2026-03-09"], // Sunday
  ])("%s is in the week of %s", (date, monday) => {
    expect(mondayOf(date)).toBe(monday);
  });
});
