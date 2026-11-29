// Punto de entrada del paquete: todo lo que use la API o la app se exporta desde acá.
export { esquemaId, esquemaMes, type Mes, type Modo } from "./esquemas/comunes";
export * from "./esquemas/index";
export * from "./estados";
export * from "./mes";
export * from "./materia/intentos";
export * from "./materia/vencimiento";
export * from "./materia/estado";
export * from "./plan/grafo";
export * from "./plan/validarPlan";
