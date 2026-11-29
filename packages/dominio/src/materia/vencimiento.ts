import type { Mes } from "../esquemas/comunes";
import type { Intento, ProgresoMateria, Regimen } from "../esquemas/index";
import { mesesEntre } from "../mes";
import { esAplazo } from "./intentos";

/**
 * Los aplazos que cuentan para el vencimiento por aplazos:
 * - con fechaRegularizacion: los del mismo mes o posteriores. Un aplazo sin fecha cuenta
 *   (no se puede saber si fue antes, y es un dato que la validación de progreso pide).
 * - sin fechaRegularizacion (carga rápida): todos. Limitación aceptada: si la materia
 *   se recursó, los aplazos de la cursada anterior cuentan igual.
 */
export function aplazosQueCuentan(progreso: ProgresoMateria, regimen: Regimen): Intento[] {
  const desde = progreso.fechaRegularizacion;
  return progreso.intentos.filter(
    (intento) =>
      esAplazo(intento, regimen.escala) &&
      (desde === undefined || intento.fecha === undefined || intento.fecha >= desde),
  );
}

/**
 * Si la regularidad de la materia está vencida. Solo puede estarlo si la materia está
 * marcada como regularizada. Vence por lo que pase primero:
 * - por fecha: al llegar a `meses` meses desde fechaRegularizacion (sin fecha, no vence).
 * - por aplazos: al llegar a `maximo` aplazos que cuentan.
 *
 * `hoy` se recibe como parámetro (nunca se lee el reloj) para que la función sea pura.
 */
export function regularidadVencida(progreso: ProgresoMateria, regimen: Regimen, hoy: Mes): boolean {
  if (progreso.estado !== "regularizada") return false;
  const { porFecha, porAplazos } = regimen.vencimientoRegularidad;

  const vencePorFecha =
    porFecha !== null &&
    progreso.fechaRegularizacion !== undefined &&
    mesesEntre(progreso.fechaRegularizacion, hoy) >= porFecha.meses;

  const vencePorAplazos = porAplazos !== null && aplazosQueCuentan(progreso, regimen).length >= porAplazos.maximo;

  return vencePorFecha || vencePorAplazos;
}

/**
 * Cuántos finales le quedan antes de que venza la regularidad por aplazos (los corazones
 * del detalle de materia). Nunca es negativo. Es null si el plan no vence por aplazos.
 */
export function intentosRestantes(progreso: ProgresoMateria, regimen: Regimen): number | null {
  const { porAplazos } = regimen.vencimientoRegularidad;
  if (porAplazos === null) return null;
  return Math.max(0, porAplazos.maximo - aplazosQueCuentan(progreso, regimen).length);
}
