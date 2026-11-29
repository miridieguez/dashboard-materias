import { describe, expect, it } from "vitest";
import { materia, planCon } from "../__fixtures__/constructores";
import { planEjemplo } from "../__fixtures__/ejemplo";
import { esquemas } from "../esquemas/index";
import { buscarCiclos, grafoCorrelativas } from "./grafo";

/** Valida solo la forma, para poder armar a propósito planes con ciclos. */
const parsear = (...materias: Parameters<typeof planCon>) => esquemas.estricto.plan.parse(planCon(...materias));

describe("grafoCorrelativas", () => {
  it("arma una flecha por cada materia pedida, incluidas las que no piden nada", () => {
    expect(grafoCorrelativas(planEjemplo)).toEqual(
      new Map([
        ["am1", []],
        ["ayed", []],
        ["am2", ["am1"]],
        ["so", ["ayed"]],
        ["bdd", ["ayed"]],
      ]),
    );
  });

  it("no repite una materia pedida para cursar y para rendir", () => {
    const grafo = grafoCorrelativas(parsear(materia("a"), materia("b", ["a"], ["a"])));
    expect(grafo.get("b")).toEqual(["a"]);
  });

  it("junta paraCursar y paraRendir, en ese orden", () => {
    const grafo = grafoCorrelativas(parsear(materia("a"), materia("b"), materia("c", ["a"], ["b"])));
    expect(grafo.get("c")).toEqual(["a", "b"]);
  });
});

describe("buscarCiclos", () => {
  it("no encuentra ciclos en el plan de ejemplo", () => {
    expect(buscarCiclos(grafoCorrelativas(planEjemplo))).toEqual([]);
  });

  it("detecta una materia que se pide a sí misma", () => {
    expect(buscarCiclos(grafoCorrelativas(parsear(materia("a", ["a"]))))).toEqual([["a", "a"]]);
  });

  it("detecta un ciclo de dos materias", () => {
    const plan = parsear(materia("a", ["b"]), materia("b", ["a"]));
    expect(buscarCiclos(grafoCorrelativas(plan))).toEqual([["a", "b", "a"]]);
  });

  it("detecta un ciclo largo y devuelve el camino en orden", () => {
    const plan = parsear(materia("a", ["b"]), materia("b", ["c"]), materia("c", ["a"]));
    expect(buscarCiclos(grafoCorrelativas(plan))).toEqual([["a", "b", "c", "a"]]);
  });

  it("detecta ciclos que pasan por correlativas para rendir", () => {
    const plan = parsear(materia("a", [], ["b"]), materia("b", ["a"]));
    expect(buscarCiclos(grafoCorrelativas(plan))).toEqual([["a", "b", "a"]]);
  });

  it("no confunde dos materias que piden la misma con un ciclo (rombo)", () => {
    // a pide b y c; b y c piden d. Se llega a d dos veces, pero no hay vuelta atrás.
    const plan = parsear(materia("a", ["b", "c"]), materia("b", ["d"]), materia("c", ["d"]), materia("d"));
    expect(buscarCiclos(grafoCorrelativas(plan))).toEqual([]);
  });

  it("encuentra ciclos que no están conectados entre sí", () => {
    const plan = parsear(materia("a", ["b"]), materia("b", ["a"]), materia("c", ["d"]), materia("d", ["c"]));
    expect(buscarCiclos(grafoCorrelativas(plan))).toEqual([
      ["a", "b", "a"],
      ["c", "d", "c"],
    ]);
  });

  it("ignora las flechas a materias que no existen", () => {
    expect(buscarCiclos(grafoCorrelativas(parsear(materia("a", ["no-existe"]))))).toEqual([]);
  });
});
