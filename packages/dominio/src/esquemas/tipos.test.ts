import { describe, expectTypeOf, it } from "vitest";
import type { z } from "zod";
import { esquemas, type Correlativa, type Intento, type Plan } from "./index";

// Estos tests los chequea TypeScript (typecheck), no se ejecutan como los demás:
// si un tipo inferido cambia sin querer (o se vuelve any), falla `npm run typecheck`.
describe("tipos inferidos", () => {
  it("los dos modos dan el mismo tipo", () => {
    expectTypeOf<z.infer<typeof esquemas.tolerante.plan>>().toEqualTypeOf<Plan>();
  });

  it("las correlativas siempre son arrays después de validar", () => {
    expectTypeOf<Plan["materias"][number]["correlativas"]["paraCursar"]>().toEqualTypeOf<Correlativa[]>();
  });

  it("la nota de un intento es opcional", () => {
    expectTypeOf<Intento["nota"]>().toEqualTypeOf<number | undefined>();
  });

  it("los tipos no son any", () => {
    expectTypeOf<Plan>().not.toBeAny();
    expectTypeOf<Intento>().not.toBeAny();
  });
});
