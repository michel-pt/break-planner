import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { DAYPARTS, GENRES } from "@/domain/vocabulary";

// Conventions
// - Every instant is a timestamptz. The broadcaster's local zone (Europe/Berlin)
//   is applied in the domain layer, never stored.
// - Money is an integer number of euro cents.
// - Flight dates are calendar dates in the broadcaster's zone, both inclusive.

export const genre = pgEnum("genre", GENRES);
export const daypart = pgEnum("daypart", DAYPARTS);
export const lineItemStatus = pgEnum("line_item_status", ["active", "paused"]);
export const auditActor = pgEnum("audit_actor", ["operator", "agent"]);

const id = () => integer().primaryKey().generatedByDefaultAsIdentity();
const instant = () => timestamp({ withTimezone: true, mode: "date" });

export const channels = pgTable("channels", {
  id: id(),
  name: text().notNull().unique(),
});

export const programmes = pgTable(
  "programmes",
  {
    id: id(),
    channelId: integer()
      .notNull()
      .references(() => channels.id),
    title: text().notNull(),
    genre: genre().notNull(),
    startsAt: instant().notNull(),
    endsAt: instant().notNull(),
  },
  (t) => [
    check("programmes_ends_after_start", sql`${t.endsAt} > ${t.startsAt}`),
    // The schedule grid reads one channel for one day.
    index("programmes_channel_starts_idx").on(t.channelId, t.startsAt),
  ],
);

export const adBreaks = pgTable(
  "ad_breaks",
  {
    id: id(),
    programmeId: integer()
      .notNull()
      .references(() => programmes.id),
    startsAt: instant().notNull(),
    capacitySeconds: integer().notNull(),
  },
  (t) => [
    check("ad_breaks_capacity_positive", sql`${t.capacitySeconds} > 0`),
    index("ad_breaks_programme_idx").on(t.programmeId),
    index("ad_breaks_starts_idx").on(t.startsAt),
  ],
);

export const advertisers = pgTable("advertisers", {
  id: id(),
  name: text().notNull().unique(),
});

export const campaigns = pgTable(
  "campaigns",
  {
    id: id(),
    advertiserId: integer()
      .notNull()
      .references(() => advertisers.id),
    name: text().notNull(),
    flightStart: date({ mode: "string" }).notNull(),
    flightEnd: date({ mode: "string" }).notNull(),
    budgetCents: integer().notNull(),
  },
  (t) => [
    check("campaigns_flight_order", sql`${t.flightEnd} >= ${t.flightStart}`),
    check("campaigns_budget_not_negative", sql`${t.budgetCents} >= 0`),
  ],
);

// Targeting is contextual only: where and when a spot runs, never who watches.
// An empty array or no channel rows means "no restriction" on that dimension.
export const lineItems = pgTable(
  "line_items",
  {
    id: id(),
    campaignId: integer()
      .notNull()
      .references(() => campaigns.id),
    name: text().notNull(),
    status: lineItemStatus().notNull().default("active"),
    targetGenres: genre().array().notNull().default(sql`'{}'`),
    targetDayparts: daypart().array().notNull().default(sql`'{}'`),
    impressionGoal: integer().notNull(),
  },
  (t) => [
    check("line_items_goal_positive", sql`${t.impressionGoal} > 0`),
    index("line_items_campaign_idx").on(t.campaignId),
  ],
);

// Channel targeting is a table, not an integer array, so the foreign key holds.
export const lineItemChannels = pgTable(
  "line_item_channels",
  {
    lineItemId: integer()
      .notNull()
      .references(() => lineItems.id),
    channelId: integer()
      .notNull()
      .references(() => channels.id),
  },
  (t) => [primaryKey({ columns: [t.lineItemId, t.channelId] })],
);

// One spot of a line item in one break. Capacity (the sum of seconds in a break)
// is checked in the domain layer inside the writing transaction, because it is a
// rule across rows and has to give the same typed error to the UI and the agent.
export const bookings = pgTable(
  "bookings",
  {
    id: id(),
    lineItemId: integer()
      .notNull()
      .references(() => lineItems.id),
    breakId: integer()
      .notNull()
      .references(() => adBreaks.id),
    seconds: integer().notNull(),
  },
  (t) => [
    check("bookings_seconds_positive", sql`${t.seconds} > 0`),
    // A line item appears at most once in a break.
    unique("bookings_line_item_break_unique").on(t.lineItemId, t.breakId),
    index("bookings_break_idx").on(t.breakId),
  ],
);

// What was measured, kept apart from what was planned. A booking has a row here
// once its break has aired; a booking with a delivery can no longer be moved.
export const deliveries = pgTable(
  "deliveries",
  {
    bookingId: integer()
      .primaryKey()
      .references(() => bookings.id),
    impressions: integer().notNull(),
    recordedAt: instant().notNull(),
  },
  (t) => [check("deliveries_impressions_not_negative", sql`${t.impressions} >= 0`)],
);

export const auditLog = pgTable("audit_log", {
  id: id(),
  createdAt: instant().notNull().defaultNow(),
  actor: auditActor().notNull(),
  action: text().notNull(),
  bookingId: integer().references(() => bookings.id),
  before: jsonb(),
  after: jsonb(),
});
