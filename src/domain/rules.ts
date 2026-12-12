import { daypartOf, localDateOf } from "./time";
import type { Daypart, Genre } from "./vocabulary";

// The booking rules. A drag-and-drop move and an agent proposal both call
// `checkBooking`, so they are refused for the same reasons. The function is
// pure: the caller loads the rows, the rules decide.

/** The break a spot should go into, with what is already booked in it. */
export type TargetBreak = {
  id: number;
  channelId: number;
  /** Genre of the programme the break sits in. */
  genre: Genre;
  startsAt: Date;
  capacitySeconds: number;
  bookings: { id: number; lineItemId: number; seconds: number }[];
};

/** The line item the spot belongs to. Empty target lists mean no restriction. */
export type LineItemTerms = {
  id: number;
  targetGenres: readonly Genre[];
  targetDayparts: readonly Daypart[];
  targetChannelIds: readonly number[];
  /** The campaign's flight: dates in Berlin, both ends inclusive. */
  flightStart: string;
  flightEnd: string;
};

export type BookingRequest = {
  seconds: number;
  /** Set when an existing booking moves; absent for a new one. */
  existing?: { id: number; delivered: boolean };
};

export type Violation = {
  code:
    | "booking_delivered"
    | "break_aired"
    | "already_in_break"
    | "over_capacity"
    | "outside_flight"
    | "genre_not_targeted"
    | "daypart_not_targeted"
    | "channel_not_targeted";
  message: string;
};

const allows = <T>(targets: readonly T[], value: T) =>
  targets.length === 0 || targets.includes(value);

/** Every reason the spot may not go into the break; empty when it may. */
export function checkBooking(
  request: BookingRequest,
  target: TargetBreak,
  lineItem: LineItemTerms,
  now: Date,
): Violation[] {
  const violations: Violation[] = [];
  const refuse = (code: Violation["code"], message: string) =>
    violations.push({ code, message });

  // A moving booking does not count against the break it is already in.
  const others = target.bookings.filter((b) => b.id !== request.existing?.id);
  const booked = others.reduce((sum, b) => sum + b.seconds, 0);
  const date = localDateOf(target.startsAt);
  const daypart = daypartOf(target.startsAt);

  if (request.existing?.delivered) {
    refuse("booking_delivered", "The spot has already aired and cannot move.");
  }
  if (target.startsAt <= now) {
    refuse("break_aired", "The break has already aired.");
  }
  if (others.some((b) => b.lineItemId === lineItem.id)) {
    refuse("already_in_break", "The line item already has a spot in this break.");
  }
  if (booked + request.seconds > target.capacitySeconds) {
    refuse(
      "over_capacity",
      `The break is full: ${booked} of ${target.capacitySeconds} s booked, ${request.seconds} s requested.`,
    );
  }
  if (date < lineItem.flightStart || date > lineItem.flightEnd) {
    refuse(
      "outside_flight",
      `${date} is outside the flight ${lineItem.flightStart} to ${lineItem.flightEnd}.`,
    );
  }
  if (!allows(lineItem.targetGenres, target.genre)) {
    refuse("genre_not_targeted", `The line item does not target ${target.genre}.`);
  }
  if (!allows(lineItem.targetDayparts, daypart)) {
    refuse("daypart_not_targeted", `The line item does not target ${daypart}.`);
  }
  if (!allows(lineItem.targetChannelIds, target.channelId)) {
    refuse(
      "channel_not_targeted",
      `The line item does not target channel ${target.channelId}.`,
    );
  }

  return violations;
}
