import type { Daypart, Genre } from "@/domain/vocabulary";

// The hand-written part of the synthetic dataset. Every name here is invented;
// any resemblance to a real broadcaster, programme or brand is coincidental.

export const SEED_FIRST_DAY = "2026-03-02"; // a Monday
export const SEED_DAYS = 21; // last week, this week, next week

type Slot = { start: string; minutes: number; genre: Genre };

export type ChannelSpec = {
  id: number;
  name: string;
  /** Viewers of an average spot, before the daypart factor. */
  baseAudience: number;
  /** One broadcast day, 06:00 to 24:00, repeated every day. */
  day: Slot[];
};

export const CHANNELS: ChannelSpec[] = [
  {
    id: 1,
    name: "KN Eins",
    baseAudience: 180_000,
    day: [
      { start: "06:00", minutes: 120, genre: "news" },
      { start: "08:00", minutes: 60, genre: "reality" },
      { start: "09:00", minutes: 60, genre: "drama" },
      { start: "10:00", minutes: 120, genre: "reality" },
      { start: "12:00", minutes: 30, genre: "news" },
      { start: "12:30", minutes: 90, genre: "drama" },
      { start: "14:00", minutes: 120, genre: "reality" },
      { start: "16:00", minutes: 60, genre: "drama" },
      { start: "17:00", minutes: 60, genre: "reality" },
      { start: "18:00", minutes: 45, genre: "news" },
      { start: "18:45", minutes: 75, genre: "drama" },
      { start: "20:00", minutes: 15, genre: "news" },
      { start: "20:15", minutes: 135, genre: "film" },
      { start: "22:30", minutes: 90, genre: "reality" },
    ],
  },
  {
    id: 2,
    name: "KN Doku",
    baseAudience: 60_000,
    day: [
      { start: "06:00", minutes: 120, genre: "documentary" },
      { start: "08:00", minutes: 60, genre: "news" },
      { start: "09:00", minutes: 180, genre: "documentary" },
      { start: "12:00", minutes: 30, genre: "news" },
      { start: "12:30", minutes: 150, genre: "documentary" },
      { start: "15:00", minutes: 120, genre: "documentary" },
      { start: "17:00", minutes: 60, genre: "news" },
      { start: "18:00", minutes: 120, genre: "documentary" },
      { start: "20:00", minutes: 15, genre: "news" },
      { start: "20:15", minutes: 105, genre: "documentary" },
      { start: "22:00", minutes: 120, genre: "film" },
    ],
  },
  {
    id: 3,
    name: "KN Familie",
    baseAudience: 45_000,
    day: [
      { start: "06:00", minutes: 180, genre: "kids" },
      { start: "09:00", minutes: 120, genre: "kids" },
      { start: "11:00", minutes: 60, genre: "documentary" },
      { start: "12:00", minutes: 120, genre: "kids" },
      { start: "14:00", minutes: 120, genre: "film" },
      { start: "16:00", minutes: 120, genre: "kids" },
      { start: "18:00", minutes: 60, genre: "reality" },
      { start: "19:00", minutes: 75, genre: "documentary" },
      { start: "20:15", minutes: 120, genre: "film" },
      { start: "22:15", minutes: 105, genre: "drama" },
    ],
  },
];

export const TITLES: Record<Genre, string[]> = {
  news: ["KN Nachrichten", "KN Morgenlage", "KN Kompakt"],
  drama: ["Lotsenhaus", "Die Deichgräfin", "Schichtwechsel Nord", "Vier Wände, ein Hafen"],
  reality: ["Küchenduell am Kai", "Umzug mit Aussicht", "Hof und Herz", "Werkstatt der Träume"],
  film: [
    "Der letzte Sommer am Deich",
    "Nachtfähre nach Morgen",
    "Zwei Koffer Hoffnung",
    "Sturmflut im Kopf",
    "Das Schweigen der Möwen",
  ],
  kids: ["Die Wattwürmer", "Robo und Mina", "Käptn Krümel", "Fuchs Ferdinand forscht"],
  documentary: ["Küstenwelten", "Maschinen in Bewegung", "Nachtschicht", "Inseln im Wind"],
};

export const DAYPART_AUDIENCE: Record<Daypart, number> = {
  morning: 0.4,
  daytime: 0.5,
  access: 0.9,
  prime: 1.6,
  late: 0.5,
};

export type LineItemSpec = {
  name: string;
  genres: Genre[];
  dayparts: Daypart[];
  channelIds: number[];
  spotSeconds: number;
  /** How many breaks per day this line item tries to book. */
  spotsPerDay: number;
  /**
   * Goal relative to what the bookings are expected to deliver.
   * 1 is on track, above 1 is booked too thin (under-delivering),
   * below 1 is booked too heavy (over-delivering).
   */
  goalFactor: number;
};

export type CampaignSpec = {
  advertiser: string;
  name: string;
  flightStart: string;
  flightEnd: string;
  budgetCents: number;
  lineItems: LineItemSpec[];
};

const ALL: never[] = [];

export const CAMPAIGNS: CampaignSpec[] = [
  {
    advertiser: "Fjordkaffee",
    name: "Frühjahrsröstung",
    flightStart: "2026-03-02",
    flightEnd: "2026-03-22",
    budgetCents: 42_000_00,
    lineItems: [
      { name: "Morgen und Tag", genres: ALL, dayparts: ["morning", "daytime"], channelIds: [1, 2], spotSeconds: 20, spotsPerDay: 14, goalFactor: 1 },
    ],
  },
  {
    advertiser: "Lumio Energie",
    name: "Ökostrom Wechselwochen",
    flightStart: "2026-03-02",
    flightEnd: "2026-03-15",
    budgetCents: 65_000_00,
    lineItems: [
      { name: "Nachrichten und Doku", genres: ["news", "documentary"], dayparts: ALL, channelIds: ALL, spotSeconds: 30, spotsPerDay: 12, goalFactor: 1.02 },
      { name: "Prime Time", genres: ALL, dayparts: ["prime"], channelIds: ALL, spotSeconds: 30, spotsPerDay: 5, goalFactor: 0.97 },
    ],
  },
  {
    advertiser: "Velora Mobil",
    name: "Tarif Frei 5G",
    flightStart: "2026-03-09",
    flightEnd: "2026-03-22",
    budgetCents: 90_000_00,
    lineItems: [
      // Narrow targeting: few breaks qualify, so it is booked too thin.
      { name: "Drama und Film in der Prime Time", genres: ["drama", "film"], dayparts: ["prime"], channelIds: ALL, spotSeconds: 30, spotsPerDay: 2, goalFactor: 1.45 },
    ],
  },
  {
    advertiser: "Kleine Helden Spielwaren",
    name: "Osterwerkstatt",
    flightStart: "2026-03-09",
    flightEnd: "2026-03-22",
    budgetCents: 18_000_00,
    lineItems: [
      { name: "Kinderprogramm", genres: ["kids"], dayparts: ["morning", "daytime"], channelIds: [3], spotSeconds: 15, spotsPerDay: 6, goalFactor: 1 },
    ],
  },
  {
    advertiser: "Nordlicht Reisen",
    name: "Sommer am Fjord",
    flightStart: "2026-03-02",
    flightEnd: "2026-03-22",
    budgetCents: 75_000_00,
    lineItems: [
      { name: "Vorabend und Prime", genres: ["reality", "documentary", "film"], dayparts: ["access", "prime"], channelIds: ALL, spotSeconds: 30, spotsPerDay: 9, goalFactor: 0.78 },
    ],
  },
  {
    advertiser: "Brotwerk",
    name: "Handwerk schmeckt",
    flightStart: "2026-03-02",
    flightEnd: "2026-03-15",
    budgetCents: 24_000_00,
    lineItems: [
      { name: "Reality am Nachmittag", genres: ["reality"], dayparts: ["daytime", "access"], channelIds: [1], spotSeconds: 20, spotsPerDay: 3, goalFactor: 1.3 },
    ],
  },
  {
    advertiser: "Hafenbank",
    name: "Girokonto ohne Wenn",
    flightStart: "2026-03-04",
    flightEnd: "2026-03-18",
    budgetCents: 55_000_00,
    lineItems: [
      { name: "Nachrichtenumfeld", genres: ["news"], dayparts: ALL, channelIds: ALL, spotSeconds: 20, spotsPerDay: 8, goalFactor: 1 },
    ],
  },
  {
    // Starts after the reference date: a campaign with nothing delivered yet.
    advertiser: "Pixelgarten",
    name: "Balkon-Startset",
    flightStart: "2026-03-12",
    flightEnd: "2026-03-22",
    budgetCents: 12_000_00,
    lineItems: [
      { name: "Doku und Reality am Tag", genres: ["documentary", "reality"], dayparts: ["daytime"], channelIds: ALL, spotSeconds: 15, spotsPerDay: 8, goalFactor: 1 },
    ],
  },
  // Broad campaigns that give the schedule a realistic base load.
  {
    advertiser: "Tannwald Möbel",
    name: "Wohnwochen",
    flightStart: "2026-03-02",
    flightEnd: "2026-03-22",
    budgetCents: 110_000_00,
    lineItems: [
      { name: "Breite Streuung", genres: ALL, dayparts: ALL, channelIds: [1, 2], spotSeconds: 30, spotsPerDay: 58, goalFactor: 1 },
    ],
  },
  {
    advertiser: "Mareo Drogerie",
    name: "Frühjahrsputz",
    flightStart: "2026-03-02",
    flightEnd: "2026-03-22",
    budgetCents: 95_000_00,
    lineItems: [
      { name: "Tagesprogramm", genres: ALL, dayparts: ["morning", "daytime", "access"], channelIds: ALL, spotSeconds: 20, spotsPerDay: 62, goalFactor: 1.04 },
      { name: "Abend", genres: ALL, dayparts: ["prime", "late"], channelIds: ALL, spotSeconds: 20, spotsPerDay: 24, goalFactor: 0.98 },
    ],
  },
  {
    advertiser: "Ostwind Versicherung",
    name: "Hausrat einfach",
    flightStart: "2026-03-02",
    flightEnd: "2026-03-22",
    budgetCents: 130_000_00,
    lineItems: [
      { name: "Erwachsenenprogramm", genres: ["news", "drama", "reality", "film", "documentary"], dayparts: ALL, channelIds: ALL, spotSeconds: 30, spotsPerDay: 56, goalFactor: 1 },
    ],
  },
  {
    advertiser: "Grünschnabel Säfte",
    name: "Saftschorle Start",
    flightStart: "2026-03-02",
    flightEnd: "2026-03-22",
    budgetCents: 48_000_00,
    lineItems: [
      { name: "Familienprogramm", genres: ["kids", "film", "reality"], dayparts: ALL, channelIds: [1, 3], spotSeconds: 15, spotsPerDay: 34, goalFactor: 1 },
    ],
  },
];
