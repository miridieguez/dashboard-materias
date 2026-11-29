import { describe, expect, it } from "vitest";
import { esAplazo, esIntentoAprobado } from "./intentos";

const escala = { min: 1, max: 10, aprobacion: 4 };

describe("esIntentoAprobado", () => {
  it("aprueba con la nota de aprobación o más", () => {
    expect(esIntentoAprobado({ tipo: "final", nota: 4 }, escala)).toBe(true);
    expect(esIntentoAprobado({ tipo: "final", nota: 10 }, escala)).toBe(true);
  });

  it("no aprueba con menos de la nota de aprobación", () => {
    expect(esIntentoAprobado({ tipo: "final", nota: 3 }, escala)).toBe(false);
  });

  it("cuenta como aprobado un intento sin nota (carga rápida)", () => {
    expect(esIntentoAprobado({ tipo: "final" }, escala)).toBe(true);
    expect(esIntentoAprobado({ tipo: "equivalencia" }, escala)).toBe(true);
  });
});

describe("esAplazo", () => {
  it("es aplazo con menos de la nota de aprobación", () => {
    expect(esAplazo({ tipo: "final", nota: 2 }, escala)).toBe(true);
  });

  it("no es aplazo con la nota de aprobación", () => {
    expect(esAplazo({ tipo: "final", nota: 4 }, escala)).toBe(false);
  });

  it("no es aplazo un intento sin nota", () => {
    expect(esAplazo({ tipo: "final" }, escala)).toBe(false);
  });
});
