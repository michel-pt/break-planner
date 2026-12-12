import Link from "next/link";
import type { ScheduleBreak } from "@/db/queries/schedule";
import { REFERENCE_NOW } from "@/domain/clock";
import { localDateOf } from "@/domain/time";
import { FillBar } from "./fill-bar";
import { formatDay, formatTime } from "./format";
import { type ScheduleParams, scheduleHref } from "./params";

export function WeekView({
  days,
  breaks,
  params,
}: {
  days: string[];
  breaks: ScheduleBreak[];
  params: ScheduleParams;
}) {
  return (
    <div className="grid gap-6 md:grid-cols-4 xl:grid-cols-7 xl:gap-5">
      {days.map((date) => {
        const ofDay = breaks.filter((adBreak) => localDateOf(adBreak.startsAt) === date);
        return (
          <section key={date} aria-labelledby={`day-${date}`}>
            <h3 id={`day-${date}`} className="mb-2 text-sm font-medium">
              <Link
                href={scheduleHref(params, { view: "day", date })}
                className="underline-offset-4 hover:underline"
              >
                {formatDay(date)}
              </Link>
            </h3>
            {ofDay.length === 0 ? (
              <p className="text-xs text-zinc-500">No breaks</p>
            ) : (
              <ul className="space-y-1">
                {ofDay.map((adBreak) => (
                  <li
                    key={adBreak.id}
                    title={`${adBreak.programmeTitle}: ${adBreak.bookedSeconds}/${adBreak.capacitySeconds} s`}
                    className="flex items-center gap-2"
                  >
                    <span
                      className={`font-mono text-xs tabular-nums ${adBreak.startsAt <= REFERENCE_NOW ? "text-zinc-400" : ""}`}
                    >
                      {formatTime(adBreak.startsAt)}
                      {adBreak.startsAt <= REFERENCE_NOW && (
                        <span className="sr-only"> aired</span>
                      )}
                    </span>
                    <FillBar
                      booked={adBreak.bookedSeconds}
                      capacity={adBreak.capacitySeconds}
                      compact
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
