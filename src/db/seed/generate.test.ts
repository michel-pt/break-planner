import { describe, expect, it } from "vitest";
import { REFERENCE_NOW } from "@/domain/clock";
import { checkBooking } from "@/domain/rules";
import { generateSeed } from "./generate";

const data = generateSeed();
const byId = <T extends { id: number }>(rows: T[]) =>
  new Map(rows.map((row) => [row.id, row]));
const breaks = byId(data.adBreaks);
const programmes = byId(data.programmes);
const lineItems = byId(data.lineItems);
const campaigns = byId(data.campaigns);

describe("generateSeed", () => {
  it("is deterministic", () => {
    expect(generateSeed()).toEqual(data);
  });

  it("gives a different dataset for a different seed", () => {
    expect(generateSeed(1).bookings).not.toEqual(data.bookings);
  });

  it("never overlaps two programmes on a channel", () => {
    for (const channel of data.channels) {
      const onChannel = data.programmes
        .filter((programme) => programme.channelId === channel.id)
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
      for (let i = 1; i < onChannel.length; i++) {
        expect(onChannel[i]!.startsAt.getTime()).toBeGreaterThanOrEqual(
          onChannel[i - 1]!.endsAt.getTime(),
        );
      }
    }
  });

  it("puts every break inside its programme", () => {
    for (const adBreak of data.adBreaks) {
      const programme = programmes.get(adBreak.programmeId)!;
      expect(adBreak.startsAt > programme.startsAt).toBe(true);
      expect(adBreak.startsAt < programme.endsAt).toBe(true);
    }
  });

  it("has a delivery for exactly the bookings whose break has aired", () => {
    const delivered = new Set(data.deliveries.map((delivery) => delivery.bookingId));
    for (const booking of data.bookings) {
      const aired = breaks.get(booking.breakId)!.startsAt < REFERENCE_NOW;
      expect(delivered.has(booking.id)).toBe(aired);
    }
  });

  it("passes the domain booking rules for every booking", () => {
    // Every spot was booked before its break aired, so check it as of then.
    const bookedAt = new Date(
      Math.min(...data.adBreaks.map((b) => b.startsAt.getTime())) - 1,
    );
    const targetChannels = new Map<number, number[]>();
    for (const row of data.lineItemChannels) {
      targetChannels.set(row.lineItemId, [
        ...(targetChannels.get(row.lineItemId) ?? []),
        row.channelId,
      ]);
    }
    const inBreak = new Map<number, typeof data.bookings>();
    for (const booking of data.bookings) {
      inBreak.set(booking.breakId, [...(inBreak.get(booking.breakId) ?? []), booking]);
    }

    for (const booking of data.bookings) {
      const adBreak = breaks.get(booking.breakId)!;
      const programme = programmes.get(adBreak.programmeId)!;
      const item = lineItems.get(booking.lineItemId)!;
      const campaign = campaigns.get(item.campaignId)!;
      const violations = checkBooking(
        { seconds: booking.seconds, existing: { id: booking.id, delivered: false } },
        {
          id: adBreak.id,
          channelId: programme.channelId,
          genre: programme.genre,
          startsAt: adBreak.startsAt,
          capacitySeconds: adBreak.capacitySeconds,
          bookings: inBreak.get(adBreak.id)!,
        },
        {
          id: item.id,
          targetGenres: item.targetGenres,
          targetDayparts: item.targetDayparts,
          targetChannelIds: targetChannels.get(item.id) ?? [],
          flightStart: campaign.flightStart,
          flightEnd: campaign.flightEnd,
        },
        bookedAt,
      );
      expect(violations, `booking ${booking.id}`).toEqual([]);
    }
  });
});
