import { describe, expect, it } from "vitest";
import type { Intento, ProgresoMateria, Regimen } from "../esquemas/index";
import { aplazosQueCuentan, intentosRestantes, regularidadVencida } from "./vencimiento";

const escala = { min: 1, max: 10, aprobacion: 4 };

function regimen(porFecha: number | null, porAplazos: number | null): Regimen {
  return {
    escala,
    vencimientoRegularidad: {
      porFecha: porFecha === null ? null : { meses: porFecha },
      porAplazos: porAplazos === null ? null : { maximo: porAplazos },
    },
  };
}

const aplazo = (fecha?: string): Intento => ({ tipo: "final", nota: 2, ...(fecha ? { fecha } : {}) });

function regularizada(fechaRegularizacion: string | undefined, intentos: Intento[] = []): ProgresoMateria {
  return {
    materiaId: "bdd",
    estado: "regularizada",
    ...(fechaRegularizacion ? { fechaRegularizacion } : {}),
    intentos,
  };
}

describe("aplazosQueCuentan", () => {
  const r = regimen(null, 3);

  it("cuenta los aplazos del mismo mes de la regularización o posteriores", () => {
    const progreso = regularizada("2026-11", [aplazo("2026-07"), aplazo("2026-11"), aplazo("2026-12")]);
    expect(aplazosQueCuentan(progreso, r)).toEqual([aplazo("2026-11"), aplazo("2026-12")]);
  });

  it("sin fecha de regularización, cuenta todos los aplazos (carga rápida)", () => {
    const progreso = regularizada(undefined, [aplazo("2024-07"), aplazo("2026-12")]);
    expect(aplazosQueCuentan(progreso, r)).toHaveLength(2);
  });

  it("cuenta un aplazo sin fecha aunque haya fecha de regularización", () => {
    expect(aplazosQueCuentan(regularizada("2026-11", [aplazo()]), r)).toHaveLength(1);
  });

  it("no cuenta los intentos aprobados", () => {
    const progreso = regularizada("2026-11", [aplazo("2026-12"), { tipo: "final", nota: 7, fecha: "2027-02" }]);
    expect(aplazosQueCuentan(progreso, r)).toEqual([aplazo("2026-12")]);
  });
});

describe("regularidadVencida", () => {
  const hoy = "2027-03";

  describe("por aplazos", () => {
    const r = regimen(null, 3);

    it("vence al llegar al máximo de aplazos", () => {
      const progreso = regularizada("2026-11", [aplazo("2026-12"), aplazo("2027-02"), aplazo("2027-03")]);
      expect(regularidadVencida(progreso, r, hoy)).toBe(true);
    });

    it("no vence antes del máximo", () => {
      const progreso = regularizada("2026-11", [aplazo("2026-12"), aplazo("2027-02")]);
      expect(regularidadVencida(progreso, r, hoy)).toBe(false);
    });

    it("no cuentan los aplazos de antes de la regularización (recursada)", () => {
      const progreso = regularizada("2026-11", [aplazo("2025-12"), aplazo("2026-02"), aplazo("2026-12")]);
      expect(regularidadVencida(progreso, r, hoy)).toBe(false);
    });
  });

  describe("por fecha", () => {
    const r = regimen(24, null);

    it("vence al llegar a los meses del plan", () => {
      expect(regularidadVencida(regularizada("2024-11"), r, "2026-11")).toBe(true);
    });

    it("no vence un mes antes", () => {
      expect(regularidadVencida(regularizada("2024-11"), r, "2026-10")).toBe(false);
    });

    it("no vence sin fecha de regularización", () => {
      expect(regularidadVencida(regularizada(undefined), r, "2040-01")).toBe(false);
    });
  });

  it("con las dos reglas, vence por la que se cumpla primero", () => {
    const r = regimen(24, 3);
    const porFecha = regularizada("2024-11");
    const porAplazos = regularizada("2026-11", [aplazo("2026-12"), aplazo("2027-02"), aplazo("2027-03")]);
    expect(regularidadVencida(porFecha, r, "2026-11")).toBe(true);
    expect(regularidadVencida(porAplazos, r, hoy)).toBe(true);
  });

  it("nunca vence si el plan no tiene reglas de vencimiento", () => {
    const progreso = regularizada("2000-01", [aplazo(), aplazo(), aplazo(), aplazo()]);
    expect(regularidadVencida(progreso, regimen(null, null), hoy)).toBe(false);
  });

  it("solo vence una materia marcada como regularizada", () => {
    const cursando: ProgresoMateria = {
      materiaId: "bdd",
      estado: "cursando",
      intentos: [aplazo(), aplazo(), aplazo()],
    };
    expect(regularidadVencida(cursando, regimen(null, 3), hoy)).toBe(false);
  });
});

describe("intentosRestantes", () => {
  const r = regimen(null, 3);

  it("son el máximo menos los aplazos que cuentan", () => {
    expect(intentosRestantes(regularizada("2026-11"), r)).toBe(3);
    expect(intentosRestantes(regularizada("2026-11", [aplazo("2026-07"), aplazo("2026-12")]), r)).toBe(2);
  });

  it("nunca son negativos", () => {
    const progreso = regularizada(undefined, [aplazo(), aplazo(), aplazo(), aplazo(), aplazo()]);
    expect(intentosRestantes(progreso, r)).toBe(0);
  });

  it("son null si el plan no vence por aplazos", () => {
    expect(intentosRestantes(regularizada("2026-11"), regimen(24, null))).toBeNull();
  });
});
