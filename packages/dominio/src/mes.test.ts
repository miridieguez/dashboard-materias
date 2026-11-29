import { describe, expect, it } from "vitest";
import { mesesEntre } from "./mes";

describe("mesesEntre", () => {
  it.each([
    ["2026-11", "2026-11", 0],
    ["2026-11", "2026-12", 1],
    ["2026-12", "2027-01", 1],
    ["2026-11", "2027-02", 3],
    ["2024-11", "2026-11", 24],
    ["2026-11", "2026-09", -2],
  ])("de %s a %s hay %i meses", (desde, hasta, meses) => {
    expect(mesesEntre(desde, hasta)).toBe(meses);
  });
});
