// Ayudas para armar planes chicos en los tests sin repetir todo el JSON.
import type { PlanEntrada } from "../esquemas/index";
import { planEjemploEntrada } from "./ejemplo";

type MateriaEntrada = PlanEntrada["materias"][number];

/**
 * Una materia de prueba. `paraCursar` y `paraRendir` son ids de materias pedidas
 * (con condición "regularizada" para cursar y "aprobada" para rendir).
 */
export function materia(id: string, paraCursar: string[] = [], paraRendir: string[] = []): MateriaEntrada {
  return {
    id,
    nombre: `Materia ${id}`,
    anio: 1,
    correlativas: {
      paraCursar: paraCursar.map((m) => ({ materia: m, condicion: "regularizada" })),
      paraRendir: paraRendir.map((m) => ({ materia: m, condicion: "aprobada" })),
    },
  };
}

/** El plan de ejemplo, con otras materias. */
export function planCon(...materias: MateriaEntrada[]): PlanEntrada {
  return { ...planEjemploEntrada, materias };
}
