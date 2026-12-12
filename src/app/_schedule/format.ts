import { BROADCAST_ZONE } from "@/domain/time";

// Everything is shown in Berlin time, whatever the viewer's own zone is.
const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: BROADCAST_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
// Calendar dates carry no zone; format them at noon UTC so no zone can shift the day.
const day = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});
const longDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const atNoon = (localDate: string) => new Date(`${localDate}T12:00:00Z`);

export const formatTime = (instant: Date) => time.format(instant);
export const formatDay = (localDate: string) => day.format(atNoon(localDate));
export const formatLongDay = (localDate: string) => longDay.format(atNoon(localDate));
