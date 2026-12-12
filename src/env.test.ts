import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("accepts a postgres connection string", () => {
    const env = parseEnv({
      DATABASE_URL: "postgres://user:pass@localhost:5433/break_planner",
    });
    expect(env.DATABASE_URL).toContain("break_planner");
  });

  it("names the missing variable", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects a URL that is not postgres", () => {
    expect(() => parseEnv({ DATABASE_URL: "https://example.com" })).toThrow(
      /DATABASE_URL/,
    );
  });
});
