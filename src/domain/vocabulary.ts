// The fixed vocabulary of the domain. The database enums, the zod schemas and
// the UI all derive from these lists.

export const GENRES = [
  "news",
  "drama",
  "reality",
  "film",
  "kids",
  "documentary",
] as const;
export type Genre = (typeof GENRES)[number];

export const DAYPARTS = ["morning", "daytime", "access", "prime", "late"] as const;
export type Daypart = (typeof DAYPARTS)[number];
