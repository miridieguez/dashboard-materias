import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { planEjemplo } from "../__fixtures__/ejemplo";
import { esquemas } from "./index";

const { plan: esquemaPlan, escala: esquemaEscala, materia: esquemaMateria } = esquemas.estricto;

/** Devuelve el camino del primer error (por ejemplo ["materias", 0, "anio"]), o null si es válido. */
function caminoDelError(esquema: z.ZodType, valor: unknown) {
  const resultado = esquema.safeParse(valor);
  return resultado.success ? null : resultado.error.issues[0].path;
}

const materiaMinima = { id: "am1", nombre: "Análisis Matemático I", anio: 1 };

describe("esquema del plan", () => {
  it("acepta el plan de ejemplo", () => {
    expect(caminoDelError(esquemaPlan, planEjemplo)).toBeNull();
  });

  it("rechaza un plan sin materias", () => {
    expect(caminoDelError(esquemaPlan, { ...planEjemplo, materias: [] })).toEqual(["materias"]);
  });

  it("rechaza una versión que no es entera y positiva", () => {
    expect(caminoDelError(esquemaPlan, { ...planEjemplo, version: 0 })).toEqual(["version"]);
    expect(caminoDelError(esquemaPlan, { ...planEjemplo, version: 1.5 })).toEqual(["version"]);
  });

  it("acepta que no venza la regularidad (las dos opciones en null)", () => {
    const sinVencimiento = {
      ...planEjemplo,
      regimen: { ...planEjemplo.regimen, vencimientoRegularidad: { porFecha: null, porAplazos: null } },
    };
    expect(caminoDelError(esquemaPlan, sinVencimiento)).toBeNull();
  });

  it("rechaza un máximo de aplazos que no es positivo", () => {
    const plan = {
      ...planEjemplo,
      regimen: { ...planEjemplo.regimen, vencimientoRegularidad: { porFecha: null, porAplazos: { maximo: 0 } } },
    };
    expect(caminoDelError(esquemaPlan, plan)).toEqual([
      "regimen", "vencimientoRegularidad", "porAplazos", "maximo",
    ]);
  });
});

describe("esquema de la escala", () => {
  it("acepta una escala de 1 a 10 que aprueba con 4", () => {
    expect(caminoDelError(esquemaEscala, { min: 1, max: 10, aprobacion: 4 })).toBeNull();
  });

  it("rechaza min mayor o igual que max", () => {
    expect(caminoDelError(esquemaEscala, { min: 10, max: 10, aprobacion: 10 })).toEqual(["max"]);
  });

  it("rechaza una nota de aprobación fuera de la escala", () => {
    expect(caminoDelError(esquemaEscala, { min: 1, max: 10, aprobacion: 11 })).toEqual(["aprobacion"]);
  });
});

describe("esquema de la materia", () => {
  it("completa las correlativas vacías si faltan", () => {
    const materia = esquemaMateria.parse(materiaMinima);
    expect(materia.correlativas).toEqual({ paraCursar: [], paraRendir: [] });
  });

  it("completa solo la lista que falta", () => {
    const materia = esquemaMateria.parse({
      ...materiaMinima,
      correlativas: { paraCursar: [{ materia: "am1", condicion: "regularizada" }] },
    });
    expect(materia.correlativas.paraRendir).toEqual([]);
  });

  it.each(["Anual", "Cuatrimestral", "Semestral", "Trimestral", "Bimestral"])(
    "acepta la duración %s (es texto libre)",
    (duracion) => {
      expect(caminoDelError(esquemaMateria, { ...materiaMinima, duracion })).toBeNull();
    },
  );

  it("acepta una materia sin duración", () => {
    expect(caminoDelError(esquemaMateria, materiaMinima)).toBeNull();
  });

  it("rechaza una duración vacía", () => {
    expect(caminoDelError(esquemaMateria, { ...materiaMinima, duracion: "  " })).toEqual(["duracion"]);
  });

  it("acepta horas semanales, que son opcionales", () => {
    expect(caminoDelError(esquemaMateria, { ...materiaMinima, horasSemanales: 5 })).toBeNull();
    expect(esquemaMateria.parse(materiaMinima)).not.toHaveProperty("horasSemanales");
  });

  it("rechaza horas semanales que no son positivas", () => {
    expect(caminoDelError(esquemaMateria, { ...materiaMinima, horasSemanales: 0 })).toEqual(["horasSemanales"]);
  });

  it("rechaza un año que no es entero y positivo", () => {
    expect(caminoDelError(esquemaMateria, { ...materiaMinima, anio: 0 })).toEqual(["anio"]);
  });

  it("rechaza un nombre vacío", () => {
    expect(caminoDelError(esquemaMateria, { ...materiaMinima, nombre: "   " })).toEqual(["nombre"]);
  });

  it("rechaza una condición de correlativa desconocida", () => {
    const materia = {
      ...materiaMinima,
      correlativas: { paraCursar: [{ materia: "am1", condicion: "cursada" }] },
    };
    expect(caminoDelError(esquemaMateria, materia)).toEqual(["correlativas", "paraCursar", 0, "condicion"]);
  });
});
