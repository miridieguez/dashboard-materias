import type { Mes } from "../esquemas/comunes";
import type { Correlativa, Materia, Plan, ProgresoMateria } from "../esquemas/index";
import type { EstadoMateria } from "../estados";
import { esIntentoAprobado } from "./intentos";
import { regularidadVencida } from "./vencimiento";

/** Todo lo que hace falta para calcular estados: el plan, lo que cargó el usuario y el mes actual. */
export interface Contexto {
  plan: Plan;
  /** Una entrada por materia con algo cargado; las que no están se toman como sin cargar. */
  progreso: readonly ProgresoMateria[];
  hoy: Mes;
}

/** El estado sin "disponible": lo que se usa para evaluar correlativas. */
export type EstadoBase = Exclude<EstadoMateria, "disponible">;

/** Lo que cargó el usuario para una materia, o una entrada vacía si no cargó nada. */
export function progresoDe(ctx: Contexto, materiaId: string): ProgresoMateria {
  return ctx.progreso.find((p) => p.materiaId === materiaId) ?? { materiaId, intentos: [] };
}

/**
 * El estado de una materia sin mirar correlativas (pasos 1 a 3 del orden de resolución):
 * 1. con un intento aprobado: aprobada (aunque siga marcada como regularizada o cursando);
 * 2. regularizada y pasada del límite de fecha o de aplazos: vencida;
 * 3. con estado cargado: ese;
 * 4. si no: pendiente.
 */
export function estadoBase(ctx: Contexto, materiaId: string): EstadoBase {
  const progreso = progresoDe(ctx, materiaId);
  const { regimen } = ctx.plan;
  if (progreso.intentos.some((intento) => esIntentoAprobado(intento, regimen.escala))) return "aprobada";
  if (regularidadVencida(progreso, regimen, ctx.hoy)) return "vencida";
  return progreso.estado ?? "pendiente";
}

/**
 * Si se cumple una correlativa:
 * - "regularizada" se cumple con la materia regularizada (no vencida) o aprobada;
 * - "aprobada" se cumple solo con la materia aprobada.
 */
export function cumpleCorrelativa(ctx: Contexto, correlativa: Correlativa): boolean {
  const estado = estadoBase(ctx, correlativa.materia);
  if (correlativa.condicion === "aprobada") return estado === "aprobada";
  return estado === "aprobada" || estado === "regularizada";
}

/**
 * El estado de una materia, con el orden de resolución completo: el estado base y, si está
 * pendiente y cumple todas sus correlativas para cursar, disponible.
 */
export function estadoMateria(ctx: Contexto, materiaId: string): EstadoMateria {
  const estado = estadoBase(ctx, materiaId);
  if (estado !== "pendiente") return estado;
  const { paraCursar } = buscarMateria(ctx.plan, materiaId).correlativas;
  return paraCursar.every((correlativa) => cumpleCorrelativa(ctx, correlativa)) ? "disponible" : "pendiente";
}

function buscarMateria(plan: Plan, materiaId: string): Materia {
  const materia = plan.materias.find((m) => m.id === materiaId);
  // Con un plan validado no pasa: es un error de programación, no un dato del usuario.
  if (materia === undefined) throw new Error(`La materia ${materiaId} no está en el plan ${plan.id}`);
  return materia;
}
