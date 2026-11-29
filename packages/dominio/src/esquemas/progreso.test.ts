import { describe, expect, it } from "vitest";
import { progresoEjemplo } from "../__fixtures__/ejemplo";
import { esquemas } from "./index";

const { intento: esquemaIntento, progreso: esquemaProgreso, progresoMateria: esquemaProgresoMateria } =
  esquemas.estricto;

describe("esquema del progreso", () => {
  it("acepta el progreso de ejemplo", () => {
    expect(esquemaProgreso.safeParse(progresoEjemplo).success).toBe(true);
  });
});

describe("esquema del progreso de una materia", () => {
  it("acepta una materia solo con id (y completa intentos vacíos)", () => {
    expect(esquemaProgresoMateria.parse({ materiaId: "am1" })).toEqual({ materiaId: "am1", intentos: [] });
  });

  it("acepta una regularizada sin fecha (caso de la carga rápida)", () => {
    expect(esquemaProgresoMateria.safeParse({ materiaId: "am1", estado: "regularizada" }).success).toBe(true);
  });

  it("rechaza estados que se calculan y no se cargan", () => {
    for (const estado of ["aprobada", "pendiente", "disponible", "vencida"]) {
      expect(esquemaProgresoMateria.safeParse({ materiaId: "am1", estado }).success).toBe(false);
    }
  });

  it("rechaza una fecha de regularización con formato inválido", () => {
    const resultado = esquemaProgresoMateria.safeParse({ materiaId: "am1", fechaRegularizacion: "11/2026" });
    expect(resultado.success).toBe(false);
  });
});

describe("esquema del intento", () => {
  it("acepta un intento sin nota ni fecha (aprobada en la carga rápida)", () => {
    expect(esquemaIntento.safeParse({ tipo: "final" }).success).toBe(true);
  });

  it("acepta los tres tipos", () => {
    for (const tipo of ["final", "promocion", "equivalencia"]) {
      expect(esquemaIntento.safeParse({ tipo, nota: 7 }).success).toBe(true);
    }
  });

  it("rechaza un tipo desconocido (por ejemplo, un ausente)", () => {
    expect(esquemaIntento.safeParse({ tipo: "ausente" }).success).toBe(false);
  });

  it("rechaza una nota que no es un número", () => {
    expect(esquemaIntento.safeParse({ tipo: "final", nota: "7" }).success).toBe(false);
  });
});
