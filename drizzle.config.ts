import { defineConfig } from "drizzle-kit";

// drizzle-kit runs outside Next.js, so it has to load .env itself.
try {
  process.loadEnvFile();
} catch {
  // No .env file: rely on variables already in the environment (CI).
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  casing: "snake_case",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
