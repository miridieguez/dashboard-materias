import { z } from "zod";
import { esquemaId, type ConstructorObjeto } from "./comunes";

/**
 * Arma los schemas del plan usando `objeto` para cada objeto. Así hay una sola definición
 * para los dos modos (ver Modo en comunes.ts). Los schemas ya armados están en esquemas/index.ts.
 */
export function crearEsquemasPlan(objeto: ConstructorObjeto) {
  const escala = objeto({
    min: z.number(),
    max: z.number(),
    /** Nota mínima para aprobar un final. */
    aprobacion: z.number(),
  })
    .refine((e) => e.min < e.max, {
      message: "min tiene que ser menor que max",
      path: ["max"],
    })
    .refine((e) => e.aprobacion >= e.min && e.aprobacion <= e.max, {
      message: "aprobacion tiene que estar entre min y max",
      path: ["aprobacion"],
    });

  const vencimientoRegularidad = objeto({
    /** Vence N meses después de la fecha de regularización. */
    porFecha: objeto({ meses: z.int().positive() }).nullable(),
    /** Vence al llegar a N finales desaprobados desde la regularización. */
    porAplazos: objeto({ maximo: z.int().positive() }).nullable(),
  });

  const regimen = objeto({ escala, vencimientoRegularidad });

  const condicion = z.enum(["regularizada", "aprobada"]);

  const correlativa = objeto({ materia: esquemaId, condicion });

  const correlativas = objeto({
    paraCursar: z.array(correlativa).default([]),
    paraRendir: z.array(correlativa).default([]),
  });

  const materia = objeto({
    id: esquemaId,
    nombre: z.string().trim().min(1),
    anio: z.int().positive(),
    /**
     * Texto libre ("Anual", "Cuatrimestral", "Semestral", "Bimestral"...): no se usa en
     * ningún cálculo, solo se muestra, y cada facultad tiene sus propias duraciones.
     */
    duracion: z.string().trim().min(1).optional(),
    /**
     * Horas de cursada por semana. Por ahora solo se muestra; más adelante sirve para las
     * electivas que se piden por horas. Admite decimales (hay facultades con medias horas).
     */
    horasSemanales: z.number().positive().optional(),
    // Las materias sin correlativas (casi todo primer año) pueden omitir el campo.
    correlativas: correlativas.default({ paraCursar: [], paraRendir: [] }),
  });

  const plan = objeto({
    /** Lleva el año del plan: un plan nuevo de la carrera es otro plan. */
    id: esquemaId,
    /** Sube con cada corrección del mismo plan. Los ids de las materias no cambian. */
    version: z.int().positive(),
    nombre: z.string().trim().min(1),
    facultad: z.string().trim().min(1),
    regimen,
    materias: z.array(materia).min(1),
  });

  return { escala, vencimientoRegularidad, regimen, condicion, correlativa, correlativas, materia, plan };
}
