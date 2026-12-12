import { describe, expect, it } from "vitest";
import { REFERENCE_NOW } from "@/domain/clock";
import { daypartOf, localDateOf } from "@/domain/time";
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

  it("never books a break over its capacity", () => {
    const booked = new Map<number, number>();
    for (const booking of data.bookings) {
      booked.set(booking.breakId, (booked.get(booking.breakId) ?? 0) + booking.seconds);
    }
    for (const [breakId, seconds] of booked) {
      expect(seconds).toBeLessThanOrEqual(breaks.get(breakId)!.capacitySeconds);
    }
  });

  it("books a line item at most once per break", () => {
    const keys = data.bookings.map((b) => `${b.lineItemId}:${b.breakId}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("keeps every booking inside the campaign flight", () => {
    for (const booking of data.bookings) {
      const campaign = campaigns.get(lineItems.get(booking.lineItemId)!.campaignId)!;
      const day = localDateOf(breaks.get(booking.breakId)!.startsAt);
      expect(day >= campaign.flightStart && day <= campaign.flightEnd).toBe(true);
    }
  });

  it("keeps every booking inside the line item's targeting", () => {
    const targetChannels = new Map<number, number[]>();
    for (const row of data.lineItemChannels) {
      targetChannels.set(row.lineItemId, [
        ...(targetChannels.get(row.lineItemId) ?? []),
        row.channelId,
      ]);
    }
    for (const booking of data.bookings) {
      const item = lineItems.get(booking.lineItemId)!;
      const adBreak = breaks.get(booking.breakId)!;
      const programme = programmes.get(adBreak.programmeId)!;
      const channels = targetChannels.get(item.id) ?? [];
      if (item.targetGenres.length > 0) {
        expect(item.targetGenres).toContain(programme.genre);
      }
      if (item.targetDayparts.length > 0) {
        expect(item.targetDayparts).toContain(daypartOf(adBreak.startsAt));
      }
      if (channels.length > 0) expect(channels).toContain(programme.channelId);
    }
  });

  it("has a delivery for exactly the bookings whose break has aired", () => {
    const delivered = new Set(data.deliveries.map((delivery) => delivery.bookingId));
    for (const booking of data.bookings) {
      const aired = breaks.get(booking.breakId)!.startsAt < REFERENCE_NOW;
      expect(delivered.has(booking.id)).toBe(aired);
    }
  });
});
