import type { z } from "zod";
import { constructores, type Modo } from "./comunes";
import { crearEsquemasPlan } from "./plan";
import { crearEsquemasProgreso } from "./progreso";

function crearEsquemas(modo: Modo) {
  const objeto = constructores[modo];
  return { ...crearEsquemasPlan(objeto), ...crearEsquemasProgreso(objeto) };
}

/**
 * Todos los schemas, en los dos modos:
 * - En la API, para lo que entra: `esquemas.estricto.plan.parse(json)`.
 * - En la app, para lo que llega del servidor: `esquemas.tolerante.plan.parse(json)`.
 */
export const esquemas = {
  estricto: crearEsquemas("estricto"),
  tolerante: crearEsquemas("tolerante"),
} satisfies Record<Modo, unknown>;

type Esquemas = (typeof esquemas)["estricto"];

// Tipos inferidos de los schemas: si cambia un schema, cambia el tipo.
// Los dos modos dan el mismo tipo; se toma el estricto por convención.
// z.infer da el tipo *de salida* (ya validado y con los defaults aplicados): por ejemplo,
// en Materia, correlativas.paraCursar siempre es un array, aunque en el JSON faltara.
export type Escala = z.infer<Esquemas["escala"]>;
export type VencimientoRegularidad = z.infer<Esquemas["vencimientoRegularidad"]>;
export type Regimen = z.infer<Esquemas["regimen"]>;
export type Condicion = z.infer<Esquemas["condicion"]>;
export type Correlativa = z.infer<Esquemas["correlativa"]>;
export type Materia = z.infer<Esquemas["materia"]>;
export type Plan = z.infer<Esquemas["plan"]>;

export type TipoIntento = z.infer<Esquemas["tipoIntento"]>;
export type Intento = z.infer<Esquemas["intento"]>;
export type EstadoCargado = z.infer<Esquemas["estadoCargado"]>;
export type ProgresoMateria = z.infer<Esquemas["progresoMateria"]>;
export type Progreso = z.infer<Esquemas["progreso"]>;

/** Lo que se puede escribir en el JSON (con los campos que tienen default como opcionales). */
export type PlanEntrada = z.input<Esquemas["plan"]>;
export type ProgresoEntrada = z.input<Esquemas["progreso"]>;
