import { describe, expect, it } from "vitest";
import { parseScheduleParams, scheduleHref, TODAY } from "./params";

describe("parseScheduleParams", () => {
  it("defaults to channel 1, day view, the reference day", () => {
    expect(parseScheduleParams({})).toEqual({ channel: 1, view: "day", date: TODAY });
    expect(TODAY).toBe("2026-03-11");
  });

  it("reads valid values", () => {
    expect(
      parseScheduleParams({ channel: "2", view: "week", date: "2026-03-16" }),
    ).toEqual({
      channel: 2,
      view: "week",
      date: "2026-03-16",
    });
  });

  it("falls back per field on malformed values", () => {
    expect(
      parseScheduleParams({ channel: "abc", view: ["day", "week"], date: "2026-02-30" }),
    ).toEqual({ channel: 1, view: "day", date: TODAY });
  });
});

describe("scheduleHref", () => {
  it("keeps the current parameters and changes the given ones", () => {
    const params = { channel: 2, view: "day" as const, date: "2026-03-11" };
    expect(scheduleHref(params, { view: "week" })).toBe(
      "/?channel=2&view=week&date=2026-03-11",
    );
  });
});
