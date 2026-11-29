import { describe, expect, it } from "vitest";
import { esquemaId, esquemaMes } from "./comunes";

describe("esquemaId", () => {
  it.each(["am2", "bdd", "utn-frba-sistemas-2023"])("acepta %s", (id) => {
    expect(esquemaId.safeParse(id).success).toBe(true);
  });

  it.each(["", "AM2", "am 2", "análisis", "-am2", "am2-", "am--2"])("rechaza %j", (id) => {
    expect(esquemaId.safeParse(id).success).toBe(false);
  });
});

describe("esquemaMes", () => {
  it.each(["2026-01", "2026-11", "2026-12"])("acepta %s", (mes) => {
    expect(esquemaMes.safeParse(mes).success).toBe(true);
  });

  it.each(["2026-1", "2026-00", "2026-13", "2026-11-28", "11-2026", ""])("rechaza %j", (mes) => {
    expect(esquemaMes.safeParse(mes).success).toBe(false);
  });
});
