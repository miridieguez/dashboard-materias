import { z } from "zod";

/**
 * Id de un plan o de una materia: minúsculas, números y guiones ("am2", "utn-frba-sistemas-2023").
 * Se restringe porque estos ids terminan en URLs, en la base y en el progreso guardado:
 * así no hay problemas de mayúsculas, espacios ni acentos.
 */
export const esquemaId = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Solo minúsculas, números y guiones");

/**
 * Un mes, con formato AAAA-MM ("2026-11").
 * Con este formato, comparar dos meses como texto da el mismo resultado que compararlos
 * como fechas ("2026-09" < "2026-11"), y eso simplifica los cálculos de vencimiento.
 */
export const esquemaMes = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Formato AAAA-MM");

export type Mes = z.infer<typeof esquemaMes>;

/**
 * Cómo se tratan las claves que el schema no conoce:
 * - "estricto": las rechaza. Para lo que entra a la API (planes subidos, intentos cargados),
 *   donde una clave desconocida casi siempre es un error de tipeo.
 * - "tolerante": las ignora (las saca del resultado). Para lo que la app lee del servidor,
 *   así una versión vieja de la app no se rompe cuando el servidor agrega un campo nuevo.
 */
export type Modo = "estricto" | "tolerante";

/**
 * La función que arma cada objeto de los schemas. Se le pasa z.strictObject (estricto)
 * o z.object (tolerante). Las dos devuelven el mismo tipo de dato validado: solo cambia
 * qué pasa con las claves de más.
 *
 * Se tipa con la firma de z.strictObject porque es la más exigente (siempre pide el shape);
 * z.object también la cumple. Con la de z.object no funcionaría al revés, porque esa permite
 * llamarla sin argumentos y z.strictObject no.
 */
export type ConstructorObjeto = typeof z.strictObject;

export const constructores: Record<Modo, ConstructorObjeto> = {
  estricto: z.strictObject,
  tolerante: z.object,
};
