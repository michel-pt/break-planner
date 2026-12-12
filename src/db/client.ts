import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { parseEnv } from "@/env";
import * as schema from "./schema";

const { DATABASE_URL } = parseEnv(process.env);

// In development Next.js reloads modules on every change. Keeping the
// connection on globalThis stops each reload from opening a new pool.
const globalForDb = globalThis as unknown as { sql?: postgres.Sql };
const sql = globalForDb.sql ?? postgres(DATABASE_URL);
if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;

export const db = drizzle(sql, { schema, casing: "snake_case" });
