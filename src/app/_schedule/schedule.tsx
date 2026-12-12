import Link from "next/link";
import { getBreaks, getChannels } from "@/db/queries/schedule";
import { addDays, instantAt, mondayOf } from "@/domain/time";
import { DayView } from "./day-view";
import { formatDay, formatLongDay } from "./format";
import { parseScheduleParams, type ScheduleParams, scheduleHref, TODAY } from "./params";
import { WeekView } from "./week-view";

export async function Schedule({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = parseScheduleParams(await searchParams);
  const channels = await getChannels();
  // An unknown channel id falls back to the first channel.
  const channel = channels.find((c) => c.id === parsed.channel) ?? channels[0];
  if (!channel) return <Empty>There are no channels. Run pnpm db:seed.</Empty>;
  const params = { ...parsed, channel: channel.id };

  const first = params.view === "week" ? mondayOf(params.date) : params.date;
  const length = params.view === "week" ? 7 : 1;
  const days = Array.from({ length }, (_, i) => addDays(first, i));
  const breaks = await getBreaks(
    channel.id,
    instantAt(first, 0),
    instantAt(addDays(first, length), 0),
  );

  return (
    <>
      <nav aria-label="Channel" className="flex flex-wrap gap-2">
        {channels.map((c) => (
          <Link
            key={c.id}
            href={scheduleHref(params, { channel: c.id })}
            aria-current={c.id === channel.id ? "page" : undefined}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm aria-[current=page]:border-zinc-900 aria-[current=page]:bg-zinc-900 aria-[current=page]:text-white dark:border-zinc-700 dark:aria-[current=page]:border-zinc-100 dark:aria-[current=page]:bg-zinc-100 dark:aria-[current=page]:text-zinc-900"
          >
            {c.name}
          </Link>
        ))}
      </nav>

      <DateNav params={params} first={first} last={days.at(-1)!} length={length} />

      {breaks.length === 0 ? (
        <Empty>
          No breaks are scheduled for this {params.view}. The demo data covers 2 to 22
          March 2026.{" "}
          <Link href={scheduleHref(params, { date: TODAY })} className="underline">
            Go to the reference day
          </Link>
          .
        </Empty>
      ) : params.view === "week" ? (
        <WeekView days={days} breaks={breaks} params={params} />
      ) : (
        <DayView breaks={breaks} />
      )}
    </>
  );
}

function DateNav({
  params,
  first,
  last,
  length,
}: {
  params: ScheduleParams;
  first: string;
  last: string;
  length: number;
}) {
  const link =
    "rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700";
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <h2 className="text-lg font-medium">
        {params.view === "week"
          ? `${formatDay(first)} to ${formatDay(last)}`
          : formatLongDay(first)}
      </h2>
      <div className="flex flex-wrap gap-2">
        <Link
          className={link}
          href={scheduleHref(params, { date: addDays(params.date, -length) })}
        >
          Previous {params.view}
        </Link>
        <Link className={link} href={scheduleHref(params, { date: TODAY })}>
          Reference day
        </Link>
        <Link
          className={link}
          href={scheduleHref(params, { date: addDays(params.date, length) })}
        >
          Next {params.view}
        </Link>
        <Link
          className={link}
          href={scheduleHref(params, { view: params.view === "week" ? "day" : "week" })}
        >
          {params.view === "week" ? "Day view" : "Week view"}
        </Link>
      </div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-zinc-600 dark:text-zinc-400">{children}</p>;
}

export function ScheduleSkeleton() {
  return (
    <div aria-busy="true" className="space-y-3">
      <p className="sr-only">Loading the schedule</p>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="h-6 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
      ))}
    </div>
  );
}
