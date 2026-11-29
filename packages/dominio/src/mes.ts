import type { Mes } from "./esquemas/comunes";

/**
 * Cuántos meses hay de `desde` a `hasta` (negativo si `hasta` es anterior).
 * mesesEntre("2026-11", "2027-02") === 3.
 *
 * Se trabaja con meses AAAA-MM y no con Date a propósito: no hay zonas horarias ni días
 * en el medio, y el resultado es el mismo en el servidor y en el celular.
 */
export function mesesEntre(desde: Mes, hasta: Mes): number {
  const [anioDesde, mesDesde] = partes(desde);
  const [anioHasta, mesHasta] = partes(hasta);
  return (anioHasta - anioDesde) * 12 + (mesHasta - mesDesde);
}

function partes(mes: Mes): [number, number] {
  const [anio, numero] = mes.split("-").map(Number);
  return [anio, numero];
}
