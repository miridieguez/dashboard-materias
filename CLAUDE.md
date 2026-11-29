# Dashboard Materias

App para que estudiantes universitarios sigan su recorrido por la carrera: materias aprobadas, notas, promedios, correlativas, cuánto les falta. Se carga el plan de estudios de la carrera y la app calcula todo sola. Arranca con mi carrera (Ingeniería en Sistemas de Información, UTN FRBA), pero el motor es genérico: cualquier carrera es un archivo de datos, no código.

Es un proyecto personal que también va a ser parte de mi portfolio, así que me importa que el código sea prolijo, testeado y que yo entienda cada decisión.

## Cómo quiero que trabajemos

- Soy estudiante de 4to año. Sé TypeScript, React, Node con Express, Prisma y JWT, pero **nunca armé un monorepo** ni usé Expo. Explicame lo nuevo cuando aparezca, con ejemplos concretos.
- Vamos **de a un paso por vez**. Antes de cada etapa, contame qué vas a hacer y esperá mi OK. Al terminar un paso, decime cómo probarlo.
- **Commits:** al terminar cada paso, corré los tests (`npm test` desde la raíz). Si pasan, hacé vos el commit con un mensaje en español. Antes de cada commit revisá lo que está en stage (`git diff --cached --name-only`) y confirmá que no entre nada de `datos/privado`. Si los tests fallan, no commitees: contame qué falló.
- Cambios chicos y fáciles de revisar. Nada de generar media app de una.
- Si algo de este documento no cierra o ves una forma mejor, decímelo antes de hacerlo distinto.
- **El push lo hago yo.** No hagas push ni crees ramas remotas.
- Trabajo en **Windows**, con PowerShell y Git Bash. Tené en cuenta las diferencias de comandos (por ejemplo, `mkdir` en PowerShell crea una sola carpeta por vez).
- En textos que voy a presentar yo (README, descripciones), no uses rayas ni guiones largos como signo de puntuación; usá comas o paréntesis.

## Stack (decidido)

| Capa | Tecnología |
| --- | --- |
| App | React Native + Expo + TypeScript |
| Backend | Node + TypeScript + Express |
| Lógica compartida | `packages/dominio` (TypeScript puro + Zod para validar en runtime) |
| ORM | Prisma 7 (no usar la 8, que es release candidate) |
| Base de datos | PostgreSQL: Neon en producción, Docker en local |
| Auth | JWT en header `Authorization` + argon2 para las contraseñas. Sin cookies de sesión. En la app, el token va en `expo-secure-store` |
| Tests | Vitest (si preferís Jest, explicame por qué) |
| Deploy | A definir en la etapa final |

**TypeScript 7:** el repo usa TypeScript 7, que todavía no tiene completa la API interna que usan algunas herramientas (por ejemplo typescript-eslint). Si una herramienta falla por eso, **avisame antes de cambiar nada**. La solución prevista es instalar TypeScript 6 al lado con un alias de npm, sin sacar el 7.

Es el mismo stack que uso en otro proyecto (Chino Diaz), salvo la app móvil y la base. Uso Postgres también en local (no SQLite) para que desarrollo y producción sean iguales.

## Estado actual del repo

Monorepo con npm workspaces, subido a GitHub (`miridieguez/dashboard-materias`). Por ahora tiene:

```
dashboard-materias/
  apps/            (vacía)
  packages/
    dominio/       TypeScript 7, Vitest 5, Zod 4. Tiene schemas, tipos, validación del plan y estado de materias (pasos 1 a 4 de la etapa 1)
  .gitignore       node_modules, dist, .env, .expo
  package.json     workspaces ["apps/*", "packages/*"]; scripts test y build que corren en todos los paquetes
  tsconfig.base.json   target ES2022, strict, esModuleInterop, skipLibCheck, forceConsistentCasingInFileNames
```

Datos reales, fuera de los paquetes:

```
datos/
  planes/plan-utn-frba-sistemas-2023.json   mi plan real (K23, 36 materias, ids = códigos oficiales). Se commitea
  privado/progreso-miranda.json             mi progreso real, con mis notas. Está en el .gitignore
```

**`datos/privado` nunca se commitea ni se copia a un archivo que se commitee** (tests, fixtures, ejemplos). Se puede leer para probar en local, imprimiendo solo estructura (cantidades, ids, errores), no notas.

Comandos desde la raíz: `npm test` (todos los paquetes), `npm test -w @dashboard-materias/dominio` (uno solo), `npm run build`.

Estructura objetivo:

```
dashboard-materias/
  apps/
    api/          servidor Express
    mobile/       app Expo
  packages/
    dominio/      tipos y cálculos compartidos
```

### Por qué monorepo

`dominio` lo usan la API y la app, y tiene que ser **el mismo código** en los dos lados:

- **En la API**, para validar todo lo que llega (no confiamos en el cliente) y para validar los planes que sube la gente.
- **En la app**, para mostrar el progreso al instante, sin conexión, y para el simulador ("si apruebo X, ¿qué se me habilita?") sin pegarle al servidor en cada toque.

Cada subproyecto tiene su `tsconfig.json` que extiende `tsconfig.base.json`.

### Cómo se expone `dominio` (decidido)

- Se compila a `dist` con `tsc`, en **CommonJS**, con `.d.ts` y `declarationMap` (el "ir a la definición" del editor lleva al `.ts` original).
- El paquete se llama `@dashboard-materias/dominio`. La API y la app lo declaran como dependencia `"*"` y npm workspaces crea un link simbólico en `node_modules` que apunta a `packages/dominio`.
- En desarrollo se corre `npm run dev -w @dashboard-materias/dominio` (`tsc --watch`). Los tests de Vitest corren sobre el `.ts`, sin build.
- `tsconfig.json` cubre todo `src` (incluidos los tests) y sirve para el editor y el chequeo de tipos. `tsconfig.build.json` lo extiende, excluye los tests y es el que emite a `dist`.
- Se descartó el paquete sin compilar (`"main": "src/index.ts"`) porque complica el `tsc` de producción de la API.

## Modelo de dominio

Esta es la parte más importante. Los nombres del dominio van en español (`Plan`, `Materia`, `Intento`).

### Decisiones de diseño

1. **El plan de estudios es un dato, no código.** Cada carrera es un JSON con sus materias, correlativas y reglas.
2. **Solo se guarda la nota final de cada materia**, no parciales ni recuperatorios.
3. **Una materia puede tener varios finales.** Cada final rendido es un *intento*; así se registran los aplazos.
4. **La nota de la materia y si está aprobada no se guardan: se calculan** a partir de los intentos. Así nunca se desincronizan.
5. **El usuario siempre puede cargar a mano.** Las reglas sirven para calcular, no para bloquear casos raros.
6. **Funciones puras.** Todo recibe el plan y el progreso y devuelve datos. Lo que depende del momento (el vencimiento por fecha) recibe `hoy` como parámetro, nunca lee el reloj.
7. **Zod valida la forma; `dominio` valida la lógica.** Los schemas Zod revisan campos, tipos y rangos del JSON que llega, y los tipos de TypeScript se infieren de ellos (`z.infer`), así hay una sola fuente de verdad. Arriba van las validaciones semánticas (referencias, ciclos, orden de intentos). Los errores se devuelven con un código y datos, no con texto armado, para que la app escriba los mensajes.
8. **Dos modos de validación, con los mismos schemas.**
    - **Estricto** (rechaza claves desconocidas): para lo que entra a la API (planes subidos, intentos cargados). Es el modo por defecto.
    - **Tolerante** (ignora y descarta claves desconocidas): para lo que la app lee del servidor, así una versión vieja de la app no deja de andar cuando el servidor agrega un campo.
    - Cómo se hace: los schemas se arman con una función que recibe el constructor de objetos (`z.strictObject` o `z.object`) y se exportan ya armados en `esquemas.estricto` y `esquemas.tolerante`. Los dos dan exactamente el mismo tipo.
    - **Límite:** el modo tolerante solo cubre campos nuevos. Un valor nuevo en un enum (otro `tipo` de intento, otra `condicion`) sigue rompiendo a las apps viejas. Por eso, al evolucionar el formato: agregar campos opcionales es seguro; agregar valores a un enum hay que pensarlo como un cambio que rompe.

### El plan

```json
{
  "id": "utn-frba-sistemas-2023",
  "version": 1,
  "nombre": "Ingeniería en Sistemas de Información",
  "facultad": "UTN FRBA",
  "regimen": {
    "escala": { "min": 1, "max": 10, "aprobacion": 4 },
    "vencimientoRegularidad": {
      "porFecha": null,
      "porAplazos": { "maximo": 3 }
    }
  },
  "materias": [
    {
      "id": "am2",
      "nombre": "Análisis Matemático II",
      "anio": 2,
      "duracion": "Cuatrimestral",
      "correlativas": {
        "paraCursar": [ { "materia": "am1", "condicion": "regularizada" } ],
        "paraRendir": [ { "materia": "am1", "condicion": "aprobada" } ]
      }
    }
  ]
}
```

- Los ids (de plan y de materia) solo llevan minúsculas, números y guiones, porque terminan en URLs, en la base y en el progreso guardado.
- Se rechazan las claves desconocidas (`strictObject`): un error de tipeo en un plan subido a mano tiene que fallar, no ignorarse.
- `correlativas`, `paraCursar` y `paraRendir` se pueden omitir; valen listas vacías.
- `horasSemanales`: opcional, número positivo (admite decimales). Por ahora solo se muestra; después sirve para las electivas por horas.
- `duracion`: texto libre y opcional ("Anual", "Cuatrimestral", "Semestral", "Bimestral"...). No se usa en ningún cálculo, solo se muestra, y cada facultad tiene sus duraciones. Como texto, además, no tiene el problema de los enums con las apps viejas.
- `id`: lleva el año del plan (`utn-frba-sistemas-2023`). Un plan nuevo de la carrera es **otro plan**, con otro id.
- `version`: número entero que sube con cada corrección del mismo plan (una correlativa mal cargada, un nombre). En una corrección **los ids de las materias no cambian**, así el progreso guardado sigue apuntando bien.
- `escala.aprobacion`: nota mínima para aprobar un final. Sirve para validar y para saber si un intento es aprobado o aplazo. Una promoción o equivalencia con nota menor a `aprobacion` es inválida.
- `vencimientoRegularidad`: dos opciones que se pueden usar solas o juntas (vence por lo que pase primero). `porFecha: { "meses": N }` vence N meses después de `fechaRegularizacion`. `porAplazos: { "maximo": N }` vence al llegar a N finales desaprobados desde la última regularización. Las dos en `null` = no vence.
- **Los valores reales de UTN (nota mínima del final, máximo de aplazos, año del plan) todavía no están confirmados.** Los del ejemplo son ilustrativos.

### Progreso del usuario (por materia)

```json
{
  "materiaId": "bdd",
  "estado": "regularizada",
  "fechaRegularizacion": "2026-11",
  "intentos": [
    { "tipo": "final", "nota": 2, "fecha": "2026-12" }
  ]
}
```

- `estado` (opcional): solo `"cursando"` o `"regularizada"`. Es lo único que el usuario marca a mano. En el código es el tipo `EstadoCargado`, distinto de `EstadoMateria` (el estado calculado, con los 6 valores de la tabla de abajo).
- `fechaRegularizacion` (opcional, formato `AAAA-MM`): en el uso normal, cuando el usuario toca "Aprobé la cursada", la app pone el mes actual automáticamente. Puede faltar por la **carga rápida**, que marca regularizadas en lote sin fecha. Sin fecha:
    - el vencimiento por fecha no se calcula (no vence),
    - el vencimiento por aplazos cuenta **todos** los aplazos de la materia. **Limitación aceptada:** si la materia se recursó, los aplazos viejos cuentan igual y puede dar vencida de más.
- `intentos`, con `tipo`:
    - `final`: un final rendido, aprobado o no.
    - `promocion`: aprobada sin final, con la nota de promoción.
    - `equivalencia`: reconocida de otra carrera o plan.
- `nota` del intento: **opcional en todos los tipos**. Un intento **sin nota cuenta como aprobado** y no entra en los promedios (la app muestra "falta cargar la nota"). Esto permite la carga rápida de aprobadas, que no pide notas. Los aplazos siempre llevan nota. Caso no cubierto: un aplazo del que no se recuerda la nota.
- `fecha` del intento (opcional, formato `AAAA-MM`): hace falta cuando el plan vence por aplazos **y** la materia tiene `fechaRegularizacion` (para compararlas).
- **El orden del array de intentos es el que vale** (del más viejo al más nuevo). Si hay fechas, no pueden ir para atrás.

### Estados de una materia

| Estado | Origen | Significa |
| --- | --- | --- |
| cursando | lo carga el usuario | la está cursando |
| regularizada | lo carga el usuario | aprobó la cursada, le falta el final |
| aprobada | se deduce | tiene un intento aprobado |
| regularidad vencida | se deduce | estaba regularizada y llegó al límite de fecha o de aplazos |
| pendiente | se deduce | no tiene estado ni intento aprobado (valor por defecto) |
| disponible | se deduce | está pendiente y cumple todas sus correlativas `paraCursar` |

Orden de resolución:

1. Si tiene un intento aprobado: **aprobada** (aunque haya quedado marcada como regularizada).
2. Si está regularizada y pasó el límite de fecha o de aplazos: **regularidad vencida**.
3. Si tiene estado cargado: ese (**cursando** o **regularizada**).
4. Si no: **pendiente**, y además **disponible** si cumple todas las `paraCursar`.

Si se vence la regularidad o el usuario recursa, se borra o cambia el estado, pero **los intentos no se borran**: esos aplazos siguen contando para el promedio con aplazos.

### Correlativas

| Condición pedida | Se cumple si la materia está | No se cumple si está |
| --- | --- | --- |
| regularizada | regularizada o aprobada | pendiente, cursando, regularidad vencida |
| aprobada | aprobada | cualquier otro estado |

### Cálculos

| Dato | Cómo se calcula |
| --- | --- |
| Intento aprobado | sin nota, o con nota mayor o igual a `aprobacion` |
| Nota de la materia | la del intento aprobado (puede no tener) |
| Aplazos | los intentos con nota menor a `aprobacion` |
| Aprobadas sin nota | cantidad de materias aprobadas cuyo intento aprobado no tiene nota; sirve para avisar que el promedio está incompleto |
| Promedio sin aplazos | promedio de las notas de las materias aprobadas (las que tienen nota) |
| Promedio con aplazos | promedio de todos los intentos con nota, aprobados y aplazos |
| Vencimiento por aplazos | aplazos con fecha del **mismo mes o posterior** a `fechaRegularizacion` (todos, si no hay fecha de regularización; un aplazo sin fecha también cuenta); vence al llegar a `maximo` |
| Intentos restantes | `maximo` menos los aplazos que cuentan para el vencimiento (los corazones del detalle) |
| Vencimiento por fecha | meses entre `fechaRegularizacion` y `hoy` (parámetro); vence al llegar a `meses`. Sin `fechaRegularizacion`, no vence |
| Disponible | pendiente y con todas las `paraCursar` cumplidas |
| Puede rendir | regularizada (no vencida) y con todas las `paraRendir` cumplidas |
| Progreso de la carrera | materias aprobadas sobre el total del plan |
| Qué habilita una materia | las materias que la piden como correlativa |
| Qué se habilita si apruebo X | simulación: se calcula con un progreso modificado y se comparan las disponibles (el "dato útil" y el simulador) |

Los promedios se devuelven sin redondear; el formato (`6,5`) lo hace la UI.

Ejemplo para tests: Bases de Datos con intentos 2 y 7, Sistemas Operativos promocionada con 9 y otra materia aprobada con 8.

- Sin aplazos: (7 + 9 + 8) / 3 = **8**
- Con aplazos: (2 + 7 + 9 + 8) / 4 = **6,5**

### Validaciones

**Al cargar un plan** (importante porque cualquiera va a poder subir uno):

- Toda materia referenciada en una correlativa existe en el plan.
- No hay ciclos de correlativas (A pide B y B pide A), incluida la autorreferencia (A pide A). Las correlativas son un grafo dirigido (se arma con `paraCursar` y `paraRendir` juntas): es una búsqueda de ciclos. Ese mismo grafo se usa después para dibujar el árbol de correlativas.
- Ids de materia únicos.

**Al cargar progreso:**

- La materia existe en el plan.
- Solo un intento aprobado por materia, y tiene que ser el último del array.
- La nota está dentro de la escala del plan. Promoción y equivalencia con nota, mayor o igual a `aprobacion`.
- Las fechas de los intentos, si están, no van para atrás.
- Los ausentes no se cargan.
- Si el plan vence por aplazos y la materia tiene `fechaRegularizacion`, los finales necesitan fecha.

## Pantallas (primera versión)

Las maquetas están en Claude Design (página "Paleta Amaranth"): https://claude.ai/artifact/YAVeCoFy7PWxgLepjYurfB

**Primer uso:**

1. **Iniciar sesión / crear cuenta.**
2. **Elegir plan:** buscador y lista de planes disponibles (al principio, solo el mío). Opción "Importar plan" desde archivo.
3. **Carga inicial rápida:** todas las materias del plan por año, en una grilla. El usuario elige un modo (Aprobada, Regularizada, Cursando) y toca materias para marcarlas en lote. Las notas se completan en un paso posterior. Es clave: alguien de 4to año tiene unas 25 materias para cargar y no puede entrar a cada una.

**Uso diario** (navegación inferior: Inicio, Mapa, Cuenta):

4. **Inicio:** anillo de progreso con el % de la carrera y un hito ("75% a 6 materias"), promedios con y sin aplazos, cantidad de regularizadas y cursando, lista de finales que puede rendir, materias en las que se puede anotar y un "dato útil" (por ejemplo, qué se habilita si aprueba tal materia).
5. **Mapa de la carrera:** materias por año en grilla de 2 columnas, cada una con el color e ícono de su estado. Los años completos se muestran colapsados como logro ("¡Completo!" con trofeo). Leyenda arriba.
6. **Detalle de materia**, con acciones según el estado:
    - *Cursando:* "¿Cómo te fue en la cursada?" con "Aprobé la cursada" (pasa a regularizada), "¡Promocioné!" (pide la nota) y un link "La dejé o desaprobé la cursada" (vuelve a pendiente).
    - *Regularizada:* intentos restantes como corazones (vidas), lista de finales, botón "Cargar final", correlativas para rendir con su estado, qué se habilita al aprobarla y "Recursar".
7. **Festejo:** pantalla con confeti al aprobar una materia, con la nota, cómo quedó el promedio y qué se desbloqueó.

### Estilo

Tono amigable y motivador ("Te faltan 16. ¡Vas muy bien!", "¡La próxima sale!"). Bordes muy redondeados.

- **Tipografía:** Fraunces (títulos) y Plus Jakarta Sans (texto).
- **Colores base:** fondo crema `#F8F3EA`, tarjetas `#FFFDF9`, texto marino `#273751`, texto secundario `#5E6577`, color principal Amaranth `#933B5B`.

| Estado | Fondo | Texto | Borde | Ícono |
| --- | --- | --- | --- | --- |
| aprobada | `#933B5B` | `#FFFFFF` | `#933B5B` | tilde |
| cursando | `#F5E3EA` | `#6E2E47` | `#D7A3B6` | lápiz |
| regularizada | `#EFE6D3` | `#4F4A36` | `#C4BC9E` | hoja de examen |
| disponible | `#E1EAE3` | `#2F4A39` | `#A9BCAD` | candado abierto |
| pendiente | `#FFFDF9` | `#5E6577` | `#E0D6C4` | candado cerrado |
| vencida | `#F2DEDC` | `#642226` | `#C9908F` | alerta |

El verde y el oliva de la paleta no tienen contraste suficiente como texto: van solo como fondo. Cada estado lleva ícono y etiqueta escrita, no solo color.

## Plan de trabajo

### Etapa 1: `packages/dominio`

1. Crear el paquete: `package.json`, `tsconfig.json` y `tsconfig.build.json` que extiendan la base, Vitest.
2. Schemas Zod y tipos inferidos: `Plan`, `Regimen`, `Materia`, `Correlativa`, `ProgresoMateria`, `Intento`, `EstadoCargado`, `EstadoMateria`. Plan de ejemplo para tests en `src/__fixtures__`.
3. Validación del plan (forma, referencias, ids únicos, ciclos).
4. Estado de una materia (con el orden de resolución), incluyendo vencimiento e intentos restantes.
5. Correlativas: disponible, puede rendir, qué habilita.
6. Nota, aplazos, aprobadas sin nota y los dos promedios. Progreso de la carrera.
7. Validaciones de carga de progreso. Acá el schema del progreso pasa de ser una lista a `{ planId, materias }`, como en mi archivo real: el progreso tiene que saber a qué plan pertenece. Las `electivas` quedan para cuando se modelen.

Todas funciones puras, sin dependencias de base de datos ni de React. Cada punto con sus tests, usando los ejemplos de este documento.

### Etapa 2: mi plan real

Cargar el plan de Sistemas UTN FRBA en el formato JSON y correr la validación. Yo te paso las materias y correlativas.

Estado: el plan K23 está en `datos/planes` y pasa `validarPlan` en los dos modos (36 materias, 103 correlativas, sin ciclos ni referencias rotas). Quedan los pendientes del régimen (ver "Pendientes por definir").

**Correlativas para rendir del K23 (confirmadas).** En 26 de las 27 materias con correlativas, `paraRendir` es idéntica a `paraCursar` (todas salvo Proyecto Final), y muchas piden para rendir una correlativa solo "regularizada". Parecía un copiado del Guaraní, pero **es correcto**. Evidencia: aprobé Análisis Numérico (`232033`) por promoción en julio de 2026 teniendo Análisis Matemático II (`950703`), su correlativa, solo regularizada. En el K23, para aprobar alcanza con la correlativa regularizada. No "corregir" estos datos.

### Etapa 3: `apps/api`

- Express + TypeScript, Prisma 7, Postgres en Docker para local.
- Auth: registro y login, contraseñas con argon2, JWT en el header `Authorization`.
- Entidades: `Usuario`, `Plan` y el progreso del usuario (`ProgresoMateria` e `Intento`). Mi idea es guardar el contenido del plan como `jsonb` validado con `dominio`, porque se lee siempre entero; el progreso, en tablas normales. Si ves algo mejor, decime.
- Endpoints (a refinar): auth, listar y ver planes, subir un plan (validado), leer el progreso, cambiar el estado de una materia, cargar y borrar intentos.
- Toda escritura se valida con las funciones de `dominio`.

### Etapa 4: `apps/mobile`

Expo + TypeScript siguiendo las pantallas y el estilo de arriba, consumiendo la API y usando `dominio` para calcular en el dispositivo.

### Más adelante

- Biblioteca de planes compartida para otras carreras.
- Árbol de correlativas dibujado y simulador "si apruebo esta, ¿qué se me habilita?".
- Proyección de fecha de egreso.
- Editor de planes dentro de la app.
- Publicación en las tiendas (Android primero).

## Pendientes por definir

- **Valores del régimen UTN sin confirmar:** en el plan puse `aprobacion: 6` y las dos reglas de vencimiento en `null`. Ninguno de los dos está confirmado.
- **Requisitos que no son una materia** ("tener 20 aprobadas", "todo primer año aprobado"): se suman como otro tipo de requisito sin romper lo existente. Los casos concretos del K23 son los tres de abajo.
- **Electivas por horas.** No son materias fijas: el K23 pide 42 horas de electivas en total (6 en 3er nivel, 12 en 4to y 24 en 5to). Cada electiva tiene sus horas semanales (`horasSemanales`, ya en el schema). Mi progreso ya tiene una lista `electivas` con `{ id, nombre, horasSemanales, intentos }`, que sirve de punto de partida para el modelo.
- **Práctica Profesional Supervisada (PPS):** 200 horas reloj, requisito para rendir Proyecto Final. Probablemente es el código `231699`. No es una materia con nota ni cursada.
- **Títulos intermedios:** el K23 da el título de Analista al completar los tres primeros niveles, el Seminario Integrador y 8 horas de electivas. La app tiene que mostrar el progreso hacia cada título (no solo hacia el título final). El Seminario Integrador todavía no está en el plan.
- Dónde se despliega la API.
