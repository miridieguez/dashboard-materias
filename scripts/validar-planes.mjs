// Valida todos los planes de datos/planes con validarPlan (modo estricto), el mismo
// que usa la API para los planes que sube la gente. Corre dentro de `npm test`.
//
// Uso: node scripts/validar-planes.mjs [carpeta]   (por defecto, datos/planes)
// Necesita dominio compilado: `npm run validar-planes` compila antes de correrlo.
//
// Está en JavaScript, y no en TypeScript dentro de dominio, para que dominio no
// dependa de los tipos de Node (también corre en el celular).
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import dominio from "@dashboard-materias/dominio";

const { validarPlan } = dominio;
const carpeta = process.argv[2] ?? join(import.meta.dirname, "..", "datos", "planes");

const archivos = readdirSync(carpeta).filter((nombre) => nombre.endsWith(".json")).sort();
if (archivos.length === 0) {
  console.error(`No hay planes en ${carpeta}`);
  process.exit(1);
}

let hayErrores = false;
const ids = new Map();

for (const archivo of archivos) {
  const ruta = join(carpeta, archivo);
  const problemas = [];

  let datos;
  try {
    datos = JSON.parse(readFileSync(ruta, "utf8"));
  } catch (error) {
    problemas.push(`no es un JSON válido (${error.message})`);
  }

  if (datos !== undefined) {
    const resultado = validarPlan(datos);
    if (!resultado.ok) {
      problemas.push(...resultado.errores.map(describirError));
    } else {
      const { id, materias } = resultado.plan;
      // Convención: el archivo se llama como el plan, así se encuentra fácil.
      if (archivo !== `plan-${id}.json`) problemas.push(`el archivo debería llamarse plan-${id}.json`);
      if (ids.has(id)) problemas.push(`el id ${id} ya lo usa ${ids.get(id)}`);
      ids.set(id, archivo);
      if (problemas.length === 0) console.log(`✓ ${archivo}: ${materias.length} materias`);
    }
  }

  if (problemas.length > 0) {
    hayErrores = true;
    console.error(`✗ ${relative(process.cwd(), ruta)}`);
    for (const problema of problemas) console.error(`    ${problema}`);
  }
}

process.exit(hayErrores ? 1 : 0);

function describirError(error) {
  switch (error.codigo) {
    case "forma-invalida": {
      const donde = error.camino.length > 0 ? error.camino.join(".") : "(raíz)";
      const claves = error.claves ? ` [${error.claves.join(", ")}]` : "";
      return `${donde}: ${error.mensaje}${claves}`;
    }
    case "materia-duplicada":
      return `la materia ${error.materia} está repetida`;
    case "correlativa-inexistente":
      return `${error.materia} pide en ${error.lista} a ${error.referencia}, que no está en el plan`;
    case "ciclo-de-correlativas":
      return `ciclo de correlativas: ${error.materias.join(" → ")}`;
    default:
      return JSON.stringify(error);
  }
}
