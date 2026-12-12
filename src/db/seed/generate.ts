import { REFERENCE_NOW } from "@/domain/clock";
import { daypartOf, instantAt } from "@/domain/time";
import type { Genre } from "@/domain/vocabulary";
import type {
  adBreaks,
  advertisers,
  bookings,
  campaigns,
  channels,
  deliveries,
  lineItemChannels,
  lineItems,
  programmes,
} from "../schema";
import {
  CAMPAIGNS,
  CHANNELS,
  DAYPART_AUDIENCE,
  SEED_DAYS,
  SEED_FIRST_DAY,
  TITLES,
} from "./catalogue";

type Row<T extends { $inferInsert: unknown }> = Required<T["$inferInsert"]>;

export type SeedData = {
  channels: Row<typeof channels>[];
  programmes: Row<typeof programmes>[];
  adBreaks: Row<typeof adBreaks>[];
  advertisers: Row<typeof advertisers>[];
  campaigns: Row<typeof campaigns>[];
  lineItems: Row<typeof lineItems>[];
  lineItemChannels: Row<typeof lineItemChannels>[];
  bookings: Row<typeof bookings>[];
  deliveries: Row<typeof deliveries>[];
};

/** Small seeded random generator (mulberry32): same seed, same dataset. */
function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

function addDays(localDate: string, days: number): string {
  const date = new Date(`${localDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function minutesOf(clock: string): number {
  const [hours, minutes] = clock.split(":").map(Number);
  return hours! * 60 + minutes!;
}

/** How many breaks a programme of this length carries. */
function breakCount(minutes: number, genre: Genre): number {
  if (minutes < 30) return 0;
  const count = Math.min(5, Math.floor(minutes / 30));
  // Children's programmes carry fewer breaks.
  return genre === "kids" ? Math.ceil(count / 2) : count;
}

function breakCapacity(genre: Genre, startsAt: Date, random: () => number): number {
  if (genre === "kids") return 90;
  const base = { morning: 120, daytime: 120, access: 180, prime: 240, late: 90 }[
    daypartOf(startsAt)
  ];
  return base + [-30, 0, 0, 30][Math.floor(random() * 4)]!;
}

export function generateSeed(seed = 2026): SeedData {
  const random = createRandom(seed);
  const data: SeedData = {
    channels: [],
    programmes: [],
    adBreaks: [],
    advertisers: [],
    campaigns: [],
    lineItems: [],
    lineItemChannels: [],
    bookings: [],
    deliveries: [],
  };

  // What the booking step needs to know about each break.
  type BreakInfo = {
    id: number;
    channelId: number;
    genre: Genre;
    localDate: string;
    startsAt: Date;
    expectedImpressions: number;
    freeSeconds: number;
  };
  const breakInfos: BreakInfo[] = [];

  // Schedule: channels → programmes → ad breaks.
  for (const channel of CHANNELS) {
    data.channels.push({ id: channel.id, name: channel.name });
    for (let day = 0; day < SEED_DAYS; day++) {
      const localDate = addDays(SEED_FIRST_DAY, day);
      channel.day.forEach((slot, slotIndex) => {
        const start = minutesOf(slot.start);
        const titles = TITLES[slot.genre];
        // Series keep their slot every day; films change daily.
        const titleIndex = slot.genre === "film" ? slotIndex + day : slotIndex;
        const programmeId = data.programmes.length + 1;
        data.programmes.push({
          id: programmeId,
          channelId: channel.id,
          title: titles[titleIndex % titles.length]!,
          genre: slot.genre,
          startsAt: instantAt(localDate, start),
          endsAt: instantAt(localDate, start + slot.minutes),
        });

        const count = breakCount(slot.minutes, slot.genre);
        for (let i = 1; i <= count; i++) {
          const offset = Math.round((slot.minutes * i) / (count + 1));
          const startsAt = instantAt(localDate, start + offset);
          const capacitySeconds = breakCapacity(slot.genre, startsAt, random);
          const id = data.adBreaks.length + 1;
          data.adBreaks.push({ id, programmeId, startsAt, capacitySeconds });
          breakInfos.push({
            id,
            channelId: channel.id,
            genre: slot.genre,
            localDate,
            startsAt,
            expectedImpressions: Math.round(
              channel.baseAudience * DAYPART_AUDIENCE[daypartOf(startsAt)],
            ),
            freeSeconds: capacitySeconds,
          });
        }
      });
    }
  }

  // Demand: advertisers → campaigns → line items → bookings → deliveries.
  const lastDay = addDays(SEED_FIRST_DAY, SEED_DAYS - 1);
  for (const spec of CAMPAIGNS) {
    const advertiserId = data.advertisers.length + 1;
    data.advertisers.push({ id: advertiserId, name: spec.advertiser });
    const campaignId = data.campaigns.length + 1;
    data.campaigns.push({
      id: campaignId,
      advertiserId,
      name: spec.name,
      flightStart: spec.flightStart,
      flightEnd: spec.flightEnd,
      budgetCents: spec.budgetCents,
    });

    for (const item of spec.lineItems) {
      const lineItemId = data.lineItems.length + 1;
      for (const channelId of item.channelIds) {
        data.lineItemChannels.push({ lineItemId, channelId });
      }

      let expectedTotal = 0;
      for (
        let localDate = spec.flightStart;
        localDate <= spec.flightEnd && localDate <= lastDay;
        localDate = addDays(localDate, 1)
      ) {
        const eligible = breakInfos.filter(
          (info) =>
            info.localDate === localDate &&
            (item.genres.length === 0 || item.genres.includes(info.genre)) &&
            (item.dayparts.length === 0 ||
              item.dayparts.includes(daypartOf(info.startsAt))) &&
            (item.channelIds.length === 0 || item.channelIds.includes(info.channelId)),
        );
        let booked = 0;
        for (const info of shuffled(eligible, random)) {
          if (booked === item.spotsPerDay) break;
          if (info.freeSeconds < item.spotSeconds) continue;
          info.freeSeconds -= item.spotSeconds;
          booked++;
          expectedTotal += info.expectedImpressions;

          const bookingId = data.bookings.length + 1;
          data.bookings.push({
            id: bookingId,
            lineItemId,
            breakId: info.id,
            seconds: item.spotSeconds,
          });
          // A break that has aired has a measured delivery, within ±15 % of plan.
          if (info.startsAt < REFERENCE_NOW) {
            data.deliveries.push({
              bookingId,
              impressions: Math.round(
                info.expectedImpressions * (0.85 + random() * 0.3),
              ),
              recordedAt: new Date(info.startsAt.getTime() + 60 * 60_000),
            });
          }
        }
      }

      data.lineItems.push({
        id: lineItemId,
        campaignId,
        name: item.name,
        status: "active",
        targetGenres: item.genres,
        targetDayparts: item.dayparts,
        impressionGoal:
          Math.max(1, Math.round((expectedTotal * item.goalFactor) / 1000)) * 1000,
      });
    }
  }

  return data;
}
