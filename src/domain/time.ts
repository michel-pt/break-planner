import type { Daypart } from "./vocabulary";

/** The broadcaster's zone. Dayparts and flight dates are defined in it. */
export const BROADCAST_ZONE = "Europe/Berlin";

const partsFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: BROADCAST_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function localParts(instant: Date) {
  const parts = Object.fromEntries(
    partsFormat.formatToParts(instant).map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    // The same wall-clock reading, taken as if it were UTC.
    asUtc: Date.parse(
      `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`,
    ),
  };
}

/**
 * The instant at which the broadcaster's clocks show `localDate` plus
 * `minutes` after midnight. Handles the UTC offset, including daylight saving.
 */
export function instantAt(localDate: string, minutes: number): Date {
  const wanted = Date.parse(`${localDate}T00:00:00Z`) + minutes * 60_000;
  let guess = wanted;
  // Two rounds are enough: the second corrects a guess that crossed a DST change.
  for (let round = 0; round < 2; round++) {
    guess -= localParts(new Date(guess)).asUtc - wanted;
  }
  return new Date(guess);
}

/** Calendar date (YYYY-MM-DD) of an instant in the broadcaster's zone. */
export function localDateOf(instant: Date): string {
  return localParts(instant).date;
}

/**
 * Daypart of an instant, by its local hour:
 * morning 06–12, daytime 12–17, access 17–20, prime 20–23, late 23–06.
 * It is derived from the start time and never stored, so the two cannot disagree.
 */
export function daypartOf(instant: Date): Daypart {
  const { hour } = localParts(instant);
  if (hour >= 6 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "daytime";
  if (hour >= 17 && hour < 20) return "access";
  if (hour >= 20 && hour < 23) return "prime";
  return "late";
}

/** The calendar date `days` after `localDate` (YYYY-MM-DD); negative goes back. */
export function addDays(localDate: string, days: number): string {
  const date = new Date(`${localDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The Monday of the week that `localDate` falls in. */
export function mondayOf(localDate: string): string {
  const weekday = new Date(`${localDate}T00:00:00Z`).getUTCDay(); // 0 is Sunday
  return addDays(localDate, -((weekday + 6) % 7));
}
