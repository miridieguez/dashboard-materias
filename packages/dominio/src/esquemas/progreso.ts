import { z } from "zod";
import { esquemaId, esquemaMes, type ConstructorObjeto } from "./comunes";

// Estos schemas validan solo la forma. Lo que depende del plan (que la nota esté dentro de la
// escala, que la materia exista, que los finales tengan fecha si el plan vence por aplazos)
// no se puede chequear acá y va en las validaciones de carga de progreso.

/** Arma los schemas del progreso (ver crearEsquemasPlan). */
export function crearEsquemasProgreso(objeto: ConstructorObjeto) {
  const tipoIntento = z.enum(["final", "promocion", "equivalencia"]);

  const intento = objeto({
    tipo: tipoIntento,
    /** Sin nota: cuenta como aprobado y no entra en los promedios. */
    nota: z.number().optional(),
    fecha: esquemaMes.optional(),
  });

  /** Lo único que el usuario marca a mano. El estado que ve en la app se calcula. */
  const estadoCargado = z.enum(["cursando", "regularizada"]);

  const progresoMateria = objeto({
    materiaId: esquemaId,
    estado: estadoCargado.optional(),
    /** Puede faltar por la carga rápida. En el uso normal la app pone el mes actual. */
    fechaRegularizacion: esquemaMes.optional(),
    /** Del más viejo al más nuevo: el orden del array es el que vale. */
    intentos: z.array(intento).default([]),
  });

  /** El progreso de un usuario en un plan: una entrada por materia que tenga algo cargado. */
  const progreso = z.array(progresoMateria);

  return { tipoIntento, intento, estadoCargado, progresoMateria, progreso };
}
