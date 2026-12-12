import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "../client";
import { adBreaks, bookings, channels, programmes } from "../schema";

export function getChannels() {
  return db.select().from(channels).orderBy(asc(channels.id));
}

export type ScheduleBreak = Awaited<ReturnType<typeof getBreaks>>[number];

/** The breaks of one channel that start in [from, to), with the seconds booked in each. */
export function getBreaks(channelId: number, from: Date, to: Date) {
  return db
    .select({
      id: adBreaks.id,
      startsAt: adBreaks.startsAt,
      capacitySeconds: adBreaks.capacitySeconds,
      bookedSeconds: sql<number>`coalesce(sum(${bookings.seconds}), 0)::int`,
      programmeTitle: programmes.title,
      genre: programmes.genre,
    })
    .from(adBreaks)
    .innerJoin(programmes, eq(programmes.id, adBreaks.programmeId))
    .leftJoin(bookings, eq(bookings.breakId, adBreaks.id))
    .where(
      and(
        eq(programmes.channelId, channelId),
        gte(adBreaks.startsAt, from),
        lt(adBreaks.startsAt, to),
      ),
    )
    .groupBy(adBreaks.id, programmes.id)
    .orderBy(asc(adBreaks.startsAt));
}
