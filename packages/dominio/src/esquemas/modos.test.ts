import { describe, expect, it } from "vitest";
import { planEjemploEntrada, progresoEjemplo } from "../__fixtures__/ejemplo";
import { esquemas } from "./index";

// Un plan como lo mandaría un servidor más nuevo: con un campo arriba y otro adentro de una materia.
const planConCamposNuevos = {
  ...planEjemploEntrada,
  campoNuevo: "algo",
  materias: [{ ...planEjemploEntrada.materias[0], creditos: 8 }, ...planEjemploEntrada.materias.slice(1)],
};

describe("modo estricto", () => {
  it("rechaza claves desconocidas y dice cuáles y dónde, también en objetos anidados", () => {
    const resultado = esquemas.estricto.plan.safeParse(planConCamposNuevos);
    expect(resultado.success).toBe(false);
    const issues = resultado.error?.issues.map(({ code, path, ...resto }) => ({
      code,
      path,
      keys: "keys" in resto ? resto.keys : undefined,
    }));
    expect(issues).toEqual(
      expect.arrayContaining([
        { code: "unrecognized_keys", path: [], keys: ["campoNuevo"] },
        { code: "unrecognized_keys", path: ["materias", 0], keys: ["creditos"] },
      ]),
    );
  });

  it("rechaza una clave desconocida en un intento", () => {
    expect(esquemas.estricto.intento.safeParse({ tipo: "final", nota: 7, ausente: true }).success).toBe(false);
  });
});

describe("modo tolerante", () => {
  it("acepta claves desconocidas y las saca del resultado", () => {
    const plan = esquemas.tolerante.plan.parse(planConCamposNuevos);
    expect(plan).not.toHaveProperty("campoNuevo");
    expect(plan.materias[0]).not.toHaveProperty("creditos");
  });

  it("da el mismo resultado que el estricto cuando no hay claves de más", () => {
    expect(esquemas.tolerante.plan.parse(planEjemploEntrada)).toEqual(
      esquemas.estricto.plan.parse(planEjemploEntrada),
    );
    expect(esquemas.tolerante.progreso.parse(progresoEjemplo)).toEqual(progresoEjemplo);
  });

  it("sigue rechazando valores inválidos en los campos que conoce", () => {
    expect(esquemas.tolerante.plan.safeParse({ ...planEjemploEntrada, version: "1" }).success).toBe(false);
    expect(esquemas.tolerante.intento.safeParse({ tipo: "ausente" }).success).toBe(false);
  });
});
