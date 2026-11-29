import type { Plan } from "../esquemas/index";

/**
 * Grafo dirigido de correlativas: cada materia apunta a las materias que pide, ya sea para
 * cursar o para rendir (una flecha "am2 → am1" significa "am2 pide am1").
 * Las materias sin correlativas también están, con una lista vacía.
 */
export type GrafoCorrelativas = ReadonlyMap<string, readonly string[]>;

/** Arma el grafo de correlativas del plan, sin flechas repetidas y en el orden del plan. */
export function grafoCorrelativas(plan: Plan): GrafoCorrelativas {
  const grafo = new Map<string, string[]>();
  for (const materia of plan.materias) {
    // Si un id está repetido (error que se reporta aparte), se juntan sus flechas.
    const pedidas = grafo.get(materia.id) ?? [];
    for (const { materia: pedida } of [...materia.correlativas.paraCursar, ...materia.correlativas.paraRendir]) {
      if (!pedidas.includes(pedida)) pedidas.push(pedida);
    }
    grafo.set(materia.id, pedidas);
  }
  return grafo;
}

/**
 * Busca ciclos en el grafo con una búsqueda en profundidad (DFS). Cada materia pasa por
 * tres estados: sin visitar, "en-curso" (está en el camino que se está recorriendo) y
 * "terminada" (ya se recorrió todo lo que pide). Si desde una materia en curso se llega
 * a otra que también está en curso, se volvió sobre el propio camino: hay un ciclo.
 * Llegar a una "terminada" no es un ciclo (por ejemplo, dos materias que piden la misma).
 *
 * Cada ciclo se devuelve como camino cerrado: ["a", "b", "a"] es "a pide b y b pide a".
 * Una materia que se pide a sí misma da ["a", "a"]. Las flechas a materias que no existen
 * se ignoran acá (se reportan como correlativa inexistente).
 */
export function buscarCiclos(grafo: GrafoCorrelativas): string[][] {
  const estado = new Map<string, "en-curso" | "terminada">();
  const camino: string[] = [];
  const ciclos: string[][] = [];

  function visitar(id: string) {
    estado.set(id, "en-curso");
    camino.push(id);
    for (const pedida of grafo.get(id) ?? []) {
      if (!grafo.has(pedida)) continue;
      const estadoPedida = estado.get(pedida);
      if (estadoPedida === "en-curso") {
        ciclos.push([...camino.slice(camino.indexOf(pedida)), pedida]);
      } else if (estadoPedida === undefined) {
        visitar(pedida);
      }
    }
    camino.pop();
    estado.set(id, "terminada");
  }

  for (const id of grafo.keys()) {
    if (!estado.has(id)) visitar(id);
  }
  return ciclos;
}
