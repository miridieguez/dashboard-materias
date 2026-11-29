/**
 * Los estados que puede tener una materia en la app. No se guardan: se calculan a partir
 * del estado cargado y de los intentos (ver el orden de resolución en el CLAUDE.md).
 *
 * Está como array además de tipo para que la UI pueda recorrerlo (por ejemplo, la leyenda
 * del mapa). El orden es el de resolución.
 */
export const ESTADOS_MATERIA = [
  "aprobada",
  "vencida", // regularidad vencida
  "cursando",
  "regularizada",
  "disponible",
  "pendiente",
] as const;

export type EstadoMateria = (typeof ESTADOS_MATERIA)[number];
