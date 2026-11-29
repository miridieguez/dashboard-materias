// Datos de ejemplo para los tests. Son ilustrativos: no es el plan real de UTN.
// Se pasan por los schemas al cargarse, así un fixture inválido rompe enseguida
// y además quedan con los defaults aplicados, igual que un plan real.
import { esquemas, type PlanEntrada, type ProgresoEntrada } from "../esquemas/index";

export const planEjemploEntrada = {
  id: "utn-frba-sistemas-2023",
  version: 1,
  nombre: "Ingeniería en Sistemas de Información",
  facultad: "UTN FRBA",
  regimen: {
    escala: { min: 1, max: 10, aprobacion: 4 },
    vencimientoRegularidad: { porFecha: null, porAplazos: { maximo: 3 } },
  },
  materias: [
    { id: "am1", nombre: "Análisis Matemático I", anio: 1, duracion: "Anual" },
    { id: "ayed", nombre: "Algoritmos y Estructuras de Datos", anio: 1, duracion: "Anual" },
    {
      id: "am2",
      nombre: "Análisis Matemático II",
      anio: 2,
      duracion: "Anual",
      correlativas: {
        paraCursar: [{ materia: "am1", condicion: "regularizada" }],
        paraRendir: [{ materia: "am1", condicion: "aprobada" }],
      },
    },
    {
      id: "so",
      nombre: "Sistemas Operativos",
      anio: 3,
      duracion: "Anual",
      correlativas: { paraCursar: [{ materia: "ayed", condicion: "regularizada" }] },
    },
    {
      id: "bdd",
      nombre: "Bases de Datos",
      anio: 3,
      duracion: "Anual",
      correlativas: {
        paraCursar: [{ materia: "ayed", condicion: "regularizada" }],
        paraRendir: [{ materia: "ayed", condicion: "aprobada" }],
      },
    },
  ],
} satisfies PlanEntrada;

export const planEjemplo = esquemas.estricto.plan.parse(planEjemploEntrada);

// El ejemplo de promedios del CLAUDE.md: Bases de Datos con intentos 2 y 7,
// Sistemas Operativos promocionada con 9 y otra materia (AM I) aprobada con 8.
// Sin aplazos da 8; con aplazos, 6,5.
export const progresoEjemplo = esquemas.estricto.progreso.parse([
  { materiaId: "am1", intentos: [{ tipo: "final", nota: 8, fecha: "2025-12" }] },
  {
    materiaId: "bdd",
    estado: "regularizada",
    fechaRegularizacion: "2026-11",
    intentos: [
      { tipo: "final", nota: 2, fecha: "2026-12" },
      { tipo: "final", nota: 7, fecha: "2027-02" },
    ],
  },
  { materiaId: "so", intentos: [{ tipo: "promocion", nota: 9, fecha: "2026-11" }] },
] satisfies ProgresoEntrada);
