import type { z } from "zod";
import type { Modo } from "../esquemas/comunes";
import { esquemas, type Plan } from "../esquemas/index";
import { buscarCiclos, grafoCorrelativas } from "./grafo";

/**
 * Un problema encontrado en un plan. Lleva un código y los datos necesarios para que
 * la app arme el mensaje en su idioma y su tono; no trae texto para el usuario.
 */
export type ErrorPlan =
  | {
      /** El JSON no tiene la forma esperada (campo faltante, tipo incorrecto, clave desconocida...). */
      codigo: "forma-invalida";
      /** Dónde está el problema, por ejemplo ["materias", 3, "anio"]. */
      camino: (string | number)[];
      /** El código de Zod ("invalid_type", "unrecognized_keys", "too_small"...). */
      detalle: string;
      /** Las claves de más, cuando detalle es "unrecognized_keys". */
      claves?: string[];
      /** El mensaje de Zod: sirve para depurar, no para mostrarle al usuario. */
      mensaje: string;
    }
  | { codigo: "materia-duplicada"; materia: string }
  | {
      codigo: "correlativa-inexistente";
      materia: string;
      lista: "paraCursar" | "paraRendir";
      referencia: string;
    }
  | {
      /** Camino cerrado: ["a", "b", "a"] es "a pide b y b pide a". */
      codigo: "ciclo-de-correlativas";
      materias: string[];
    };

export type ResultadoValidacionPlan = { ok: true; plan: Plan } | { ok: false; errores: ErrorPlan[] };

export interface OpcionesValidacion {
  /** "estricto" (por defecto) para lo que sube un usuario; "tolerante" para lo que llega del servidor. */
  modo?: Modo;
}

/**
 * Valida un plan que llega como JSON. Primero la forma (con Zod) y, si la forma está bien,
 * la lógica: ids únicos, correlativas que existan y que no haya ciclos.
 * Devuelve todos los errores juntos, para que quien sube un plan pueda corregirlos de una.
 */
export function validarPlan(datos: unknown, opciones: OpcionesValidacion = {}): ResultadoValidacionPlan {
  const forma = esquemas[opciones.modo ?? "estricto"].plan.safeParse(datos);
  // Sin la forma correcta no tiene sentido seguir: no hay materias ni correlativas confiables.
  if (!forma.success) {
    return { ok: false, errores: forma.error.issues.map(errorDeForma) };
  }

  const plan = forma.data;
  const errores: ErrorPlan[] = [
    ...materiasDuplicadas(plan),
    ...correlativasInexistentes(plan),
    ...buscarCiclos(grafoCorrelativas(plan)).map(
      (materias): ErrorPlan => ({ codigo: "ciclo-de-correlativas", materias }),
    ),
  ];
  return errores.length === 0 ? { ok: true, plan } : { ok: false, errores };
}

function errorDeForma(issue: z.core.$ZodIssue): ErrorPlan {
  return {
    codigo: "forma-invalida",
    // Zod admite símbolos en el camino; en un JSON nunca aparecen, pero el tipo lo pide.
    camino: issue.path.map((parte) => (typeof parte === "symbol" ? parte.toString() : parte)),
    detalle: issue.code,
    ...(issue.code === "unrecognized_keys" ? { claves: issue.keys } : {}),
    mensaje: issue.message,
  };
}

/** Un error por id repetido, aunque aparezca más de dos veces. */
function materiasDuplicadas(plan: Plan): ErrorPlan[] {
  const vistas = new Set<string>();
  const repetidas = new Set<string>();
  for (const { id } of plan.materias) {
    if (vistas.has(id)) repetidas.add(id);
    vistas.add(id);
  }
  return [...repetidas].map((materia) => ({ codigo: "materia-duplicada", materia }));
}

function correlativasInexistentes(plan: Plan): ErrorPlan[] {
  const ids = new Set(plan.materias.map((m) => m.id));
  const errores: ErrorPlan[] = [];
  for (const materia of plan.materias) {
    for (const lista of ["paraCursar", "paraRendir"] as const) {
      for (const { materia: referencia } of materia.correlativas[lista]) {
        if (!ids.has(referencia)) {
          errores.push({ codigo: "correlativa-inexistente", materia: materia.id, lista, referencia });
        }
      }
    }
  }
  return errores;
}
