import type { Escala, Intento } from "../esquemas/index";

/**
 * Un intento es aprobado si no tiene nota (se sabe que aprobó pero falta cargar la nota,
 * típico de la carga rápida) o si la nota llega a la de aprobación.
 */
export function esIntentoAprobado(intento: Intento, escala: Escala): boolean {
  return intento.nota === undefined || intento.nota >= escala.aprobacion;
}

/** Un aplazo es un intento con nota menor a la de aprobación. Siempre tiene nota. */
export function esAplazo(intento: Intento, escala: Escala): boolean {
  return intento.nota !== undefined && intento.nota < escala.aprobacion;
}
