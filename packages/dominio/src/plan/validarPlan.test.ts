import { describe, expect, it } from "vitest";
import { materia, planCon } from "../__fixtures__/constructores";
import { planEjemplo, planEjemploEntrada } from "../__fixtures__/ejemplo";
import { validarPlan } from "./validarPlan";

describe("validarPlan", () => {
  it("acepta el plan de ejemplo y lo devuelve con los defaults aplicados", () => {
    expect(validarPlan(planEjemploEntrada)).toEqual({ ok: true, plan: planEjemplo });
  });

  describe("forma", () => {
    it("devuelve los errores de forma con su camino y su código de Zod", () => {
      const resultado = validarPlan({ ...planEjemploEntrada, version: "uno" });
      expect(resultado).toEqual({
        ok: false,
        errores: [
          { codigo: "forma-invalida", camino: ["version"], detalle: "invalid_type", mensaje: expect.any(String) },
        ],
      });
    });

    it("no sigue con la lógica si la forma está mal", () => {
      // Tiene un ciclo, pero como la forma falla, solo se informa la forma.
      const resultado = validarPlan({ ...planCon(materia("a", ["a"])), version: 0 });
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) expect(resultado.errores.map((e) => e.codigo)).toEqual(["forma-invalida"]);
    });

    it("en modo estricto (el de por defecto) rechaza claves desconocidas y dice cuáles", () => {
      const resultado = validarPlan({ ...planEjemploEntrada, materia: [] });
      expect(resultado).toEqual({
        ok: false,
        errores: [
          {
            codigo: "forma-invalida",
            camino: [],
            detalle: "unrecognized_keys",
            claves: ["materia"],
            mensaje: expect.any(String),
          },
        ],
      });
    });

    it("en modo tolerante ignora claves desconocidas", () => {
      expect(validarPlan({ ...planEjemploEntrada, campoNuevo: 1 }, { modo: "tolerante" })).toEqual({
        ok: true,
        plan: planEjemplo,
      });
    });
  });

  describe("lógica", () => {
    it("informa cada id repetido una sola vez", () => {
      const resultado = validarPlan(planCon(materia("a"), materia("a"), materia("a"), materia("b")));
      expect(resultado).toEqual({ ok: false, errores: [{ codigo: "materia-duplicada", materia: "a" }] });
    });

    it("informa las correlativas que no existen, con la lista en la que están", () => {
      const resultado = validarPlan(planCon(materia("a", ["x"], ["y"])));
      expect(resultado).toEqual({
        ok: false,
        errores: [
          { codigo: "correlativa-inexistente", materia: "a", lista: "paraCursar", referencia: "x" },
          { codigo: "correlativa-inexistente", materia: "a", lista: "paraRendir", referencia: "y" },
        ],
      });
    });

    it("informa los ciclos", () => {
      const resultado = validarPlan(planCon(materia("a", ["b"]), materia("b", ["a"])));
      expect(resultado).toEqual({
        ok: false,
        errores: [{ codigo: "ciclo-de-correlativas", materias: ["a", "b", "a"] }],
      });
    });

    it("informa una materia que se pide a sí misma como ciclo", () => {
      const resultado = validarPlan(planCon(materia("a", ["a"])));
      expect(resultado).toEqual({
        ok: false,
        errores: [{ codigo: "ciclo-de-correlativas", materias: ["a", "a"] }],
      });
    });

    it("devuelve todos los errores juntos", () => {
      const resultado = validarPlan(
        planCon(materia("a", ["b"]), materia("b", ["a"]), materia("b"), materia("c", ["x"])),
      );
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) {
        expect(resultado.errores.map((e) => e.codigo)).toEqual([
          "materia-duplicada",
          "correlativa-inexistente",
          "ciclo-de-correlativas",
        ]);
      }
    });
  });
});
