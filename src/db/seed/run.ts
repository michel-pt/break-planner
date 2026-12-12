import { getTableName, sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { db } from "../client";
import * as schema from "../schema";
import { generateSeed } from "./generate";

// Replaces everything in the database with the generated dataset.
// Usage: pnpm db:seed

const data = generateSeed();

// Parents before children, so the foreign keys hold while inserting.
const tables = [
  [schema.channels, data.channels],
  [schema.programmes, data.programmes],
  [schema.adBreaks, data.adBreaks],
  [schema.advertisers, data.advertisers],
  [schema.campaigns, data.campaigns],
  [schema.lineItems, data.lineItems],
  [schema.lineItemChannels, data.lineItemChannels],
  [schema.bookings, data.bookings],
  [schema.deliveries, data.deliveries],
] as const satisfies readonly (readonly [PgTable, object[]])[];

const CHUNK = 1000; // keeps each insert well under the parameter limit

async function main() {
  await db.transaction(async (tx) => {
    await tx.execute(sql`
      truncate audit_log, deliveries, bookings, line_item_channels, line_items,
        campaigns, advertisers, ad_breaks, programmes, channels
      restart identity
    `);

    for (const [table, rows] of tables) {
      for (let start = 0; start < rows.length; start += CHUNK) {
        await tx.insert(table).values(rows.slice(start, start + CHUNK));
      }
    }

    // The rows carry their own ids, so move each id sequence past them.
    for (const name of [
      "channels",
      "programmes",
      "ad_breaks",
      "advertisers",
      "campaigns",
      "line_items",
      "bookings",
    ]) {
      await tx.execute(
        sql`select setval(pg_get_serial_sequence(${name}, 'id'), (select max(id) from ${sql.identifier(name)}))`,
      );
    }
  });

  for (const [table, rows] of tables) {
    console.log(`${String(rows.length).padStart(6)}  ${getTableName(table)}`);
  }
  await db.$client.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
