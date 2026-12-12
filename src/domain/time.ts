import type { Daypart } from "./vocabulary";

/** The broadcaster's zone. Dayparts and flight dates are defined in it. */
export const BROADCAST_ZONE = "Europe/Berlin";

const partsFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: BROADCAST_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

function localParts(instant: Date) {
  const parts = Object.fromEntries(
    partsFormat.formatToParts(instant).map((part) => [part.type, part.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
  };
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
