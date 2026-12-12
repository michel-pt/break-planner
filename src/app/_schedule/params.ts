import { z } from "zod";
import { REFERENCE_NOW } from "@/domain/clock";
import { addDays, localDateOf } from "@/domain/time";

export const TODAY = localDateOf(REFERENCE_NOW);

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => !Number.isNaN(Date.parse(value)) && addDays(value, 0) === value);

// Anything missing or malformed in the URL falls back to a default instead of an error.
const schema = z.object({
  channel: z.coerce.number().int().positive().catch(1),
  view: z.enum(["day", "week"]).catch("day"),
  date: isoDate.catch(TODAY),
});

export type ScheduleParams = z.infer<typeof schema>;

export function parseScheduleParams(
  searchParams: Record<string, string | string[] | undefined>,
): ScheduleParams {
  return schema.parse(searchParams);
}

/** The URL of the schedule with some parameters changed. */
export function scheduleHref(
  params: ScheduleParams,
  change: Partial<ScheduleParams> = {},
) {
  const next = { ...params, ...change };
  return `/?${new URLSearchParams({ channel: String(next.channel), view: next.view, date: next.date })}`;
}
