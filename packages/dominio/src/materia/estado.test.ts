import { describe, expect, it } from "vitest";
import { planEjemplo, progresoEjemplo } from "../__fixtures__/ejemplo";
import type { ProgresoMateria } from "../esquemas/index";
import { cumpleCorrelativa, estadoBase, estadoMateria, type Contexto } from "./estado";

// En el plan de ejemplo: am2 pide am1 regularizada; so y bdd piden ayed regularizada.
// Aprueba con 4 y la regularidad vence a los 3 aplazos.
const hoy = "2027-03";
const ctx = (...progreso: ProgresoMateria[]): Contexto => ({ plan: planEjemplo, progreso, hoy });

const aplazo = (fecha: string) => ({ tipo: "final" as const, nota: 2, fecha });
const ayedVencida: ProgresoMateria = {
  materiaId: "ayed",
  estado: "regularizada",
  fechaRegularizacion: "2026-11",
  intentos: [aplazo("2026-12"), aplazo("2027-02"), aplazo("2027-03")],
};

describe("estadoMateria con el progreso de ejemplo", () => {
  const ejemplo: Contexto = { plan: planEjemplo, progreso: progresoEjemplo, hoy };

  it.each([
    ["am1", "aprobada"], // final con 8
    ["so", "aprobada"], // promoción con 9
    ["bdd", "aprobada"], // aplazo y después 7, aunque siga marcada como regularizada
    ["ayed", "disponible"], // sin nada cargado y sin correlativas
    ["am2", "disponible"], // pide am1 regularizada, y am1 está aprobada
  ])("%s está %s", (materia, estado) => {
    expect(estadoMateria(ejemplo, materia)).toBe(estado);
  });
});

describe("orden de resolución", () => {
  it("1. un intento aprobado gana sobre el estado cargado", () => {
    const progreso: ProgresoMateria = { materiaId: "so", estado: "cursando", intentos: [{ tipo: "promocion", nota: 8 }] };
    expect(estadoMateria(ctx(progreso), "so")).toBe("aprobada");
  });

  it("1. un intento sin nota cuenta como aprobado (carga rápida)", () => {
    expect(estadoMateria(ctx({ materiaId: "so", intentos: [{ tipo: "final" }] }), "so")).toBe("aprobada");
  });

  it("1. un intento aprobado gana aunque antes se haya vencido la regularidad", () => {
    const progreso = { ...ayedVencida, intentos: [...ayedVencida.intentos, { tipo: "final" as const, nota: 6 }] };
    expect(estadoMateria(ctx(progreso), "ayed")).toBe("aprobada");
  });

  it("2. regularizada y pasada del límite: vencida", () => {
    expect(estadoMateria(ctx(ayedVencida), "ayed")).toBe("vencida");
  });

  it("3. sin intento aprobado ni vencimiento: el estado cargado", () => {
    expect(estadoMateria(ctx({ materiaId: "so", estado: "cursando", intentos: [] }), "so")).toBe("cursando");
    const regularizada: ProgresoMateria = { materiaId: "so", estado: "regularizada", intentos: [aplazo("2027-01")] };
    expect(estadoMateria(ctx(regularizada), "so")).toBe("regularizada");
  });

  it("4. sin estado ni intento aprobado y sin correlativas cumplidas: pendiente", () => {
    expect(estadoMateria(ctx(), "am2")).toBe("pendiente");
  });

  it("4. los aplazos sin estado no cambian nada: sigue pendiente o disponible", () => {
    const soloAplazos: ProgresoMateria = { materiaId: "am1", intentos: [aplazo("2026-12"), aplazo("2027-02")] };
    expect(estadoMateria(ctx(soloAplazos), "am1")).toBe("disponible");
  });
});

describe("disponible según las correlativas para cursar", () => {
  it("está disponible si la correlativa está regularizada", () => {
    expect(estadoMateria(ctx({ materiaId: "ayed", estado: "regularizada", intentos: [] }), "so")).toBe("disponible");
  });

  it("no está disponible si la correlativa está cursando", () => {
    expect(estadoMateria(ctx({ materiaId: "ayed", estado: "cursando", intentos: [] }), "so")).toBe("pendiente");
  });

  it("no está disponible si la correlativa tiene la regularidad vencida", () => {
    expect(estadoMateria(ctx(ayedVencida), "so")).toBe("pendiente");
  });

  it("una materia sin correlativas está disponible", () => {
    expect(estadoMateria(ctx(), "am1")).toBe("disponible");
  });
});

describe("cumpleCorrelativa", () => {
  const aprobada = { materia: "am1", condicion: "aprobada" } as const;
  const regularizada = { materia: "am1", condicion: "regularizada" } as const;
  const am1 = (p: Omit<ProgresoMateria, "materiaId">) => ctx({ materiaId: "am1", ...p });

  it.each([
    ["aprobada", am1({ intentos: [{ tipo: "final", nota: 8 }] }), true, true],
    ["regularizada", am1({ estado: "regularizada", intentos: [] }), true, false],
    ["cursando", am1({ estado: "cursando", intentos: [] }), false, false],
    ["pendiente", ctx(), false, false],
  ])("con la correlativa %s: pide regularizada → %s, pide aprobada → %s", (_, contexto, siRegularizada, siAprobada) => {
    expect(cumpleCorrelativa(contexto, regularizada)).toBe(siRegularizada);
    expect(cumpleCorrelativa(contexto, aprobada)).toBe(siAprobada);
  });

  it("una correlativa vencida no cumple ninguna condición", () => {
    const contexto = ctx({ ...ayedVencida, materiaId: "am1" });
    expect(estadoBase(contexto, "am1")).toBe("vencida");
    expect(cumpleCorrelativa(contexto, regularizada)).toBe(false);
    expect(cumpleCorrelativa(contexto, aprobada)).toBe(false);
  });
});

describe("errores de programación", () => {
  it("falla con una materia que no está en el plan", () => {
    expect(() => estadoMateria(ctx(), "no-existe")).toThrow("no-existe");
  });
});
