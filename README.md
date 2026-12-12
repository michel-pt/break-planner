# Break Planner

[![CI](https://github.com/michel-pt/break-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/michel-pt/break-planner/actions/workflows/ci.yml)

An operator tool for a fictional broadcaster, "Kanal Nord", to plan and monitor ad breaks across
its TV schedule. An ad-ops manager matches advertiser campaigns to ad breaks, watches delivery
pacing and fixes problems. An AI agent helps analyse the data and **proposes** changes; a human
approves every one of them before anything is written.

> **Status: in progress.** I am building this in the open as a portfolio project for a job
> application, one small commit at a time. The table below says what works today; anything not
> marked done does not exist yet. All data is synthetic: no real broadcaster, advertiser or brand
> appears in it.

## Status

| Area | State |
| --- | --- |
| Next.js 16 (App Router), strict TypeScript, CI (lint, typecheck, test, migrate, seed, build) | Done |
| PostgreSQL in Docker, Drizzle client, validated environment | Done |
| Schema, migration and deterministic seed tested against the business rules | Done |
| Domain rules (capacity, flight dates, targeting, booking state) with unit tests | Done |
| Schedule grid per channel (day and week) with fill level per break | Done |
| Drag and drop of a booking between breaks, with rollback on error | Planned |
| Campaign list with pacing status | Planned |
| Agent with read tools and a "How I got this" trace | Planned |
| Agent proposals with diff, human approval, one transaction, audit log | Planned |
| Number check on agent answers (verified / unverified badge) | Planned |
| Eval script against a real model, results table in this README | Planned |

![The week view of the schedule grid: every break of one channel with its fill level](docs/schedule-week.png)

## Run it

Needs Node 24, pnpm and Docker.

```bash
cp .env.example .env
pnpm install
pnpm db:setup   # start Postgres 17 on localhost:5433, migrate, seed
pnpm dev        # http://localhost:3000
```

Checks:

```bash
pnpm check      # lint, typecheck, tests
pnpm build
```

## The idea

The person using this is an ad-ops manager. Their day is a loop: look at the schedule, see which
breaks are full or empty, see which campaigns are behind, move bookings to fix it. The standard UI
covers that loop completely and works with no AI at all.

The agent sits on top of the same data and the same rules:

- It answers questions ("Which campaigns are under-delivering this week?") only from tool calls
  against the database, and shows which calls it made.
- It never writes. To change something it creates a proposal with a before/after diff. Only an
  approved proposal runs, in one transaction, with an audit log entry.
- A proposal from the agent and a drag-and-drop move by a person go through the same validation.
  There is one domain layer, not two.
- Numbers in an answer are checked against the tool outputs and marked verified or unverified.

## Decisions so far

- **Drizzle, not Prisma.** The schema is plain TypeScript close to the SQL it produces, and the
  migrations are SQL files a reviewer can read, with no generated client to keep in sync.
- **Environment validated once with zod.** `src/env.ts` fails at start with a message that names
  the missing or wrong variable, instead of failing later at the first query.
- **A fixed "now".** `src/domain/clock.ts` pins the demo to Wednesday 11 March 2026, 12:00 in
  Berlin, and the data is seeded around it, so pacing, "this week" and every test give the same
  answer on any day. A production system would read the real clock in that one place.
- **Capacity checked in the domain layer, not by a database trigger.** It is a rule across rows
  that drag and drop and the agent must both hit and get the same typed error back; one tested
  function inside the writing transaction does that. Single-row rules are `CHECK` constraints.
- **Booking rules are one pure function.** `checkBooking` in `src/domain/rules.ts` takes the
  rows and returns every violation with a code and a readable message, so drag and drop and the
  agent refuse the same moves and can both say why. Every seeded booking is tested against it.
- **The grid is Server Components with the state in the URL.** Channel, view and date are
  search parameters, so every view can be linked and the page needs no client JavaScript yet. The
  data streams in behind a `<Suspense>` skeleton.
- **Postgres on port 5433.** So the container does not collide with a Postgres already running on
  the default port.

## Data model

```
channels ─< programmes ─< ad_breaks ─< bookings >─ line_items >─ campaigns >─ advertisers
                                          │            │
                                     deliveries   line_item_channels >─ channels
audit_log ─> bookings
```

The schema is in [`src/db/schema.ts`](src/db/schema.ts) and the SQL it produces in
[`drizzle/`](drizzle/).

- **Plan and measurement are separate tables.** A booking is a plan: a spot of some seconds in a
  break. A delivery is a measurement: the impressions that spot got once the break aired.
- **Capacity is checked in the domain layer, not by a trigger.** "The seconds booked in a break
  must not exceed its capacity" is a rule across rows. It lives in one function that drag and drop
  and the agent both call, inside the transaction that writes, so both get the same typed error.
  Rules about a single row (positive seconds, flight end after flight start, budget not negative)
  are `CHECK` constraints.
- **Daypart is derived, not stored.** It follows from the break's start time in the broadcaster's
  zone (Europe/Berlin). Storing it too would allow the two to disagree.
- **Instants are `timestamptz`, flight dates are `date`.** A break starts at an instant. A flight
  runs over calendar days in the broadcaster's zone, both ends inclusive.
- **Targeting is contextual.** Genres and dayparts are enum arrays on the line item; channels are
  a join table so the foreign key holds. Empty means "no restriction".
- **Money is integer cents.**

## Synthetic data

`pnpm db:seed` replaces the database content with a generated dataset: 3 channels, 21 days of
schedule, 12 campaigns. The generator ([`src/db/seed/generate.ts`](src/db/seed/generate.ts)) is a
pure function with a seeded random generator, so it always produces the same rows, and its tests
check the dataset against the business rules (no break over capacity, bookings inside flight and
targeting, no overlapping programmes). Some campaigns are deliberately booked too thin or too
heavy, so there is something to find.

More decisions (Server Components and client components, schema design, tool design) are written
down here as the parts they belong to are built.

## Privacy

Targeting is contextual only: channel, genre, daypart, programme. There is no user-level data, no
profiles and no cookies anywhere in the model.

## Out of scope

Authentication, pricing and budget enforcement, real ad serving, VAST / OpenRTB, real advertiser
data and multi-tenancy. A production system would need all of them; this demo deliberately leaves
them out.

## How AI was used to build this

The project is built with a coding agent (Claude Code). This section will describe, once the
project is further along, what the agent wrote, what was reviewed and changed by hand, and where
the agent was wrong.
