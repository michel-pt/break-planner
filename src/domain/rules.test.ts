import { describe, expect, it } from "vitest";
import { REFERENCE_NOW } from "./clock";
import { checkBooking, type LineItemTerms, type TargetBreak } from "./rules";

// Thursday 12 March 2026, 20:30 in Berlin (UTC+1): prime time, after "now".
const target = (overrides: Partial<TargetBreak> = {}): TargetBreak => ({
  id: 10,
  channelId: 1,
  genre: "drama",
  startsAt: new Date("2026-03-12T20:30:00+01:00"),
  capacitySeconds: 120,
  bookings: [],
  ...overrides,
});

const lineItem = (overrides: Partial<LineItemTerms> = {}): LineItemTerms => ({
  id: 7,
  targetGenres: [],
  targetDayparts: [],
  targetChannelIds: [],
  flightStart: "2026-03-09",
  flightEnd: "2026-03-22",
  ...overrides,
});

const codes = (...args: Parameters<typeof checkBooking>) =>
  checkBooking(...args).map((violation) => violation.code);

describe("checkBooking", () => {
  it("accepts a spot that breaks no rule", () => {
    expect(checkBooking({ seconds: 30 }, target(), lineItem(), REFERENCE_NOW)).toEqual(
      [],
    );
  });

  describe("capacity", () => {
    const full = target({
      bookings: [
        { id: 1, lineItemId: 1, seconds: 60 },
        { id: 2, lineItemId: 2, seconds: 30 },
      ],
    });

    it("accepts a spot that fills the break exactly", () => {
      expect(codes({ seconds: 30 }, full, lineItem(), REFERENCE_NOW)).toEqual([]);
    });

    it("refuses a spot one second over and says by how much", () => {
      const [violation] = checkBooking({ seconds: 31 }, full, lineItem(), REFERENCE_NOW);
      expect(violation).toEqual({
        code: "over_capacity",
        message: "The break is full: 90 of 120 s booked, 31 s requested.",
      });
    });

    it("does not count a moving booking against the break it is already in", () => {
      const existing = { id: 2, delivered: false };
      expect(
        codes({ seconds: 60, existing }, full, lineItem({ id: 2 }), REFERENCE_NOW),
      ).toEqual([]);
    });
  });

  describe("flight dates", () => {
    it("includes both the first and the last day", () => {
      const first = lineItem({ flightStart: "2026-03-12", flightEnd: "2026-03-20" });
      const last = lineItem({ flightStart: "2026-03-01", flightEnd: "2026-03-12" });
      expect(codes({ seconds: 30 }, target(), first, REFERENCE_NOW)).toEqual([]);
      expect(codes({ seconds: 30 }, target(), last, REFERENCE_NOW)).toEqual([]);
    });

    it("refuses a break after the flight", () => {
      const ended = lineItem({ flightStart: "2026-03-01", flightEnd: "2026-03-11" });
      expect(codes({ seconds: 30 }, target(), ended, REFERENCE_NOW)).toEqual([
        "outside_flight",
      ]);
    });

    it("takes the date in Berlin, not in UTC", () => {
      // 00:30 on the 13th in Berlin is still the 12th in UTC.
      const late = target({ startsAt: new Date("2026-03-13T00:30:00+01:00") });
      const endsOn12th = lineItem({ flightEnd: "2026-03-12" });
      expect(codes({ seconds: 30 }, late, endsOn12th, REFERENCE_NOW)).toEqual([
        "outside_flight",
      ]);
    });
  });

  describe("targeting", () => {
    it("treats an empty target list as no restriction", () => {
      expect(codes({ seconds: 30 }, target(), lineItem(), REFERENCE_NOW)).toEqual([]);
    });

    it("accepts a break that matches every dimension", () => {
      const terms = lineItem({
        targetGenres: ["drama", "film"],
        targetDayparts: ["prime"],
        targetChannelIds: [1, 2],
      });
      expect(codes({ seconds: 30 }, target(), terms, REFERENCE_NOW)).toEqual([]);
    });

    it("refuses each dimension that does not match", () => {
      const terms = lineItem({
        targetGenres: ["kids"],
        targetDayparts: ["morning"],
        targetChannelIds: [3],
      });
      expect(codes({ seconds: 30 }, target(), terms, REFERENCE_NOW)).toEqual([
        "genre_not_targeted",
        "daypart_not_targeted",
        "channel_not_targeted",
      ]);
    });

    it("derives the daypart from Berlin time", () => {
      // 19:30 UTC is 20:30 in Berlin: prime, not access.
      const terms = lineItem({ targetDayparts: ["prime"] });
      const breakAt = target({ startsAt: new Date("2026-03-12T19:30:00Z") });
      expect(codes({ seconds: 30 }, breakAt, terms, REFERENCE_NOW)).toEqual([]);
    });
  });

  describe("booking state", () => {
    it("refuses a break that has already aired", () => {
      const aired = target({ startsAt: new Date("2026-03-11T08:00:00+01:00") });
      expect(codes({ seconds: 30 }, aired, lineItem(), REFERENCE_NOW)).toEqual([
        "break_aired",
      ]);
    });

    it("refuses a break that starts exactly now", () => {
      const nowBreak = target({ startsAt: REFERENCE_NOW });
      expect(codes({ seconds: 30 }, nowBreak, lineItem(), REFERENCE_NOW)).toEqual([
        "break_aired",
      ]);
    });

    it("refuses to move a booking that has a delivery", () => {
      const existing = { id: 5, delivered: true };
      expect(
        codes({ seconds: 30, existing }, target(), lineItem(), REFERENCE_NOW),
      ).toEqual(["booking_delivered"]);
    });

    it("refuses a second spot of the same line item in one break", () => {
      const taken = target({ bookings: [{ id: 1, lineItemId: 7, seconds: 30 }] });
      expect(codes({ seconds: 30 }, taken, lineItem(), REFERENCE_NOW)).toEqual([
        "already_in_break",
      ]);
    });
  });

  it("reports every violation at once", () => {
    const aired = target({
      startsAt: new Date("2026-03-02T20:30:00+01:00"),
      bookings: [{ id: 1, lineItemId: 1, seconds: 120 }],
    });
    expect(
      codes({ seconds: 30 }, aired, lineItem({ targetGenres: ["news"] }), REFERENCE_NOW),
    ).toEqual(["break_aired", "over_capacity", "outside_flight", "genre_not_targeted"]);
  });
});
