# Technical Review — Recheck

Revisión posterior a las correcciones de `TECHNICAL_REVIEW.md`. El informe original se conserva como diagnóstico del estado anterior; los números FINDING-001…012 se mantienen para facilitar la comparación.

## Executive Summary

**Resultado: PASS_WITH_OBSERVATIONS.** Los defectos verificables de dominio, persistencia, contrato HTTP y frontend quedaron corregidos. Se agregaron pruebas de regresión y las validaciones de backend y frontend terminaron en verde. El smoke HTTP contra la instancia corregida confirmó apertura, abono, rechazo de descuadre sin mutación y cierre exacto.

No quedan hallazgos técnicos BLOCKER o HIGH. La aplicabilidad conjunta del enunciado frontend y la aceptación de la ampliación por un evaluador siguen sin verificarse. Se mantuvo la vista principal original y se documentó el modo de herramientas manuales, pero solo el evaluador puede confirmar el alcance de entrega. La comprobación visual en navegador no se pudo realizar porque el host de automatización no expuso estado accesible; no se reporta como completada.

## Overall Verdict

`PASS_WITH_OBSERVATIONS`

## Scorecard

| Criterio | Estado | Severidad máxima restante | Confianza | Resumen |
|---|---|---|---|---|
| Reglas en capa correcta | PASS | INFO | HIGH | Positividad, calendario, divisa y secuencia se protegen en el dominio; HTTP conserva validación de formato. |
| Modelo protege invariantes | PASS | INFO | HIGH | Fábricas, operaciones, importes y snapshots ahora rechazan estados inválidos y mutaciones obsoletas. |
| Controladores delgados | PASS | INFO | HIGH | Mantienen delegación y validan/serializan HTTP con errores 400/422 consistentes. |
| Testing | PASS | INFO | HIGH | 44 pruebas B y 14 F en verde; regresiones nuevas para límites, conflictos, errores y estados de UI. |
| Estados UI y reutilización | PASS | INFO | HIGH | Lock de operaciones compartido, moneda estable, estado observable fuera de React y componentes shadcn/ui utilizados. |
| Alcance controlado | PASS | MEDIUM | MEDIUM | Herramientas manuales continúan aisladas en `?manual=1`; aceptación externa no verificable. |
| Ambigüedades gestionadas | PARTIAL | MEDIUM | MEDIUM | Calendario, moneda y forma de errores se codificaron/documentaron; aprobación del evaluador aún falta. |
| Código explicable | PASS | INFO | HIGH | Nuevos puertos, protección de snapshots, sesión frontend y componentes generados están cubiertos/documentados; ver notas por F012. |

## Requerimiento → implementación → prueba

| Hallazgo original | Resultado de re-verificación | Evidencia |
|---|---|---|
| FINDING-001 — precisión y cierre exacto | CORREGIDO | `B/src/domain/value-objects/money.value-object.ts`; `B/src/domain/aggregates/accountDay.aggregate.ts`; `B/tests/unit/domain/accountDayInvariants.test.ts`; `B/tests/unit/infrastructure/accountDayRegression.controller.test.ts`. Los cálculos controlan el rango seguro antes de mutar; la diferencia de cierre se calcula exactamente. |
| FINDING-002 — movimiento negativo o cero | CORREGIDO | `B/src/domain/entities/movement.entity.ts`; pruebas directas de `-10` y `0` en `accountDayInvariants.test.ts`. |
| FINDING-003 — apertura/rehidratación inválida | CORREGIDO | `AccountDay.open` construye OPEN vacío; `read` reconstruye movimientos validados; `accountDayInvariants.test.ts` cubre campos estructurales extra, fecha, moneda y descripción. |
| FINDING-004 — escrituras obsoletas/concurrencia | CORREGIDO para el adaptador en memoria actual | `B/src/application/repository/accountDay.repository.ts`; `B/src/infrastructure/repository/inMemoryAccountDay.repository.ts`; `B/tests/unit/application/concurrentAccountDayPersistence.test.ts`. Versiones/snapshots desactualizados devuelven `DAY_MODIFIED`; pruebas de doble apertura, movimiento concurrente y cierre frente a alta. Este contrato deberá implementarse de forma transaccional al sustituir el adaptador por una base de datos. |
| FINDING-005 — shadcn/ui condicional | CORREGIDO | Se añadieron `F/components.json`, componentes oficiales Button, Card, Input y Label y configuración Vite/Tailwind. Se usan en `F/src/features/movements/DayManagement.tsx` y otros formularios. La dependencia no usada de iconos se retiró. |
| FINDING-006 — validación 422 inconsistente | CORREGIDO | `B/src/infrastructure/presentation/http/configureApp.ts`, `httpError.filter.ts` y DTOs responden envelope en español; `accountDayRegression.controller.test.ts` cubre errores DTO y JSON malformado. |
| FINDING-007 — fecha/identidad/texto | CORREGIDO | La entidad valida cuenta y fecha calendario; `Movement` y DTO validan descripción. Tests cubren fechas imposibles y año bisiesto válido. La moneda sigue siendo un código sintáctico de tres letras, sin catálogo FX/ISO que el requisito no define. |
| FINDING-008 — bloqueo se pierde al cambiar pestaña | CORREGIDO | `F/src/features/movements/accountDaySession.ts` mantiene la operación pendiente fuera del montaje del formulario; sesión y `MovementsPage.test.tsx` cubren bloqueo y respuesta GET obsoleta. |
| FINDING-009 — presentación monetaria/moneda en carga | CORREGIDO | `F/src/features/movements/accountDay.ts` formatea centavos con partes enteras y fracción exactas; sesión conserva la moneda confirmada y bloquea acciones incompatibles mientras carga. `F/tests/money.test.ts`, `accountDaySession.test.ts` y `MovementsPage.test.tsx`. |
| FINDING-010 — typecheck y separación | CORREGIDO | `F/tsconfig.app.json` es estricto e incluye pruebas; coordinación portable se movió a `accountDaySession.ts`; contratos JSON externos se validan en `accountDay.ts`. Typecheck `tsc -b --noEmit` pasó. |
| FINDING-011 — colección mutable en runtime | CORREGIDO | `AccountDay.movements` devuelve copia congelada; `Movement` y `Money` son inmutables en runtime. Test de dominio comprueba aislamiento de la colección. |
| FINDING-012 — alcance de ampliación | OBSERVACIÓN / no es defecto de código | Se preserva la pantalla principal de Movimientos y la gestión manual ampliada se abre en `/?manual=1`; README/NOTA explican la decisión. La autorización del usuario para gestionar, abrir, cerrar y leer errores consta en la conversación, pero aceptación por el evaluador externo no es verificable. |

## Findings

### FINDING-001 — Precisión de dinero antes de cerrar

- Severity: RESOLVED (original BLOCKER)
- Confidence: HIGH
- Evidence: las operaciones `Money.plus/minus` validan resultados seguros; desbordamientos no se incorporan al agregado; cierre usa diferencia exacta. Regresión HTTP verifica que no se acepta un saldo inexacto.
- Files: `account-management-backend/src/domain/value-objects/money.value-object.ts`, `src/domain/aggregates/accountDay.aggregate.ts`, `tests/unit/domain/accountDayInvariants.test.ts`, `tests/unit/infrastructure/accountDayRegression.controller.test.ts`.
- Recommended action: ninguno en el adaptador actual.

### FINDING-002 — Movimiento con importe no positivo

- Severity: RESOLVED (original HIGH)
- Confidence: HIGH
- Evidence: el constructor público `Movement` rechaza importes cero/negativos; `AccountDay.addMovement` valida una copia antes de añadirla.
- Files: `account-management-backend/src/domain/entities/movement.entity.ts`, `tests/unit/domain/accountDayInvariants.test.ts`.
- Recommended action: ninguno.

### FINDING-003 — Apertura y lectura de agregado inválidos

- Severity: RESOLVED (original HIGH)
- Confidence: HIGH
- Evidence: `AccountDay.open` usa solo identidad y saldo inicial, y fija OPEN/vacío; `read` revalida campos, estado y movimientos. La suite prueba extensión estructural, calendario y coherencia.
- Files: `account-management-backend/src/domain/aggregates/accountDay.aggregate.ts`, `tests/unit/domain/accountDayInvariants.test.ts`.
- Recommended action: ninguno.

### FINDING-004 — Conflictos de persistencia

- Severity: RESOLVED para el repositorio en memoria (original HIGH)
- Confidence: HIGH para el adaptador comprobado; MEDIUM para una implementación futura
- Evidence: `save` verifica el snapshot leído antes de reemplazarlo; operaciones stale arrojan `DAY_MODIFIED`. Tests demuestran que no se duplica apertura, no se pierden movimientos y una escritura antigua no revierte CLOSED.
- Files: `account-management-backend/src/application/repository/accountDay.repository.ts`, `src/infrastructure/repository/inMemoryAccountDay.repository.ts`, `tests/unit/application/concurrentAccountDayPersistence.test.ts`.
- Recommended action: al introducir persistencia externa, implementar la precondición con versión/compare-and-swap o transacción atómica.

### FINDING-005 — Base visual shadcn/ui

- Severity: RESOLVED condicionalmente (original HIGH condicional)
- Confidence: HIGH sobre integración; MEDIUM sobre aplicabilidad del enunciado
- Evidence: config y componentes generados presentes y usados; frontend build/lint/typecheck pasan.
- Files: `movimientos-ui/components.json`, `src/components/ui/`, `vite.config.ts`, `src/features/movements/DayManagement.tsx`.
- Recommended action: confirmar con evaluador qué enunciado rige la entrega combinada.

### FINDING-006 — Contrato HTTP de errores

- Severity: RESOLVED (original MEDIUM)
- Confidence: HIGH
- Evidence: filtro HTTP unifica el envelope de validación con errores de negocio, en español; pruebas HTTP para DTO inválido y JSON malformado.
- Files: `account-management-backend/src/infrastructure/presentation/http/configureApp.ts`, `httpError.filter.ts`, `tests/unit/infrastructure/accountDayRegression.controller.test.ts`.
- Recommended action: ninguno.

### FINDING-007 — Validación de fecha y valores

- Severity: RESOLVED según semántica documentada (original MEDIUM)
- Confidence: HIGH
- Evidence: fecha calendario YYYY-MM-DD, cuenta, código sintáctico de moneda y texto de movimiento se validan también en dominio; HTTP valida forma y límites. Tests incluyen 2026-99-99, 2026-02-29, 0000-01-01 y bisiesto válido.
- Files: `account-management-backend/src/domain/aggregates/accountDay.aggregate.ts`, `src/domain/entities/movement.entity.ts`, `src/domain/value-objects/money.value-object.ts`, DTOs de `src/infrastructure/presentation/http/v1/dto/`.
- Recommended action: solo añadir catálogo de monedas si el negocio lo define.

### FINDING-008 — Operación pendiente y navegación

- Severity: RESOLVED (original MEDIUM)
- Confidence: HIGH
- Evidence: `AccountDaySession` posee estado y exclusión de operaciones con vida mayor que los componentes; componente deshabilita navegación durante mutación. Pruebas de UI/sesión para operación pendiente y respuestas obsoletas.
- Files: `movimientos-ui/src/features/movements/accountDaySession.ts`, `MovementsPage.tsx`, `tests/accountDaySession.test.ts`, `tests/MovementsPage.test.tsx`.
- Recommended action: ninguno.

### FINDING-009 — Centavos presentados y moneda durante carga

- Severity: RESOLVED (original MEDIUM)
- Confidence: HIGH
- Evidence: sin conversión binaria de centavos a decimal para el formateo; selección conserva moneda leída; test verifica que no se habilita alta con moneda stale.
- Files: `movimientos-ui/src/features/movements/accountDay.ts`, `accountDaySession.ts`, `tests/money.test.ts`, `tests/MovementsPage.test.tsx`.
- Recommended action: ninguno.

### FINDING-010 — Typecheck y separación frontend

- Severity: RESOLVED (original MEDIUM)
- Confidence: HIGH
- Evidence: strict TypeScript incluye código y tests; el estado de operaciones y control API residen en módulos TS independientes de React; respuestas externas se comprueban como unknown antes de usarse.
- Files: `movimientos-ui/tsconfig.app.json`, `src/features/movements/accountDay.ts`, `src/features/movements/accountDaySession.ts`.
- Recommended action: ninguno.

### FINDING-011 — Encapsulación runtime

- Severity: RESOLVED (original LOW)
- Confidence: HIGH
- Evidence: el getter de movimientos entrega una copia congelada y entidades/valores se congelan tras validación; prueba en dominio impide mutación de la colección expuesta.
- Files: `account-management-backend/src/domain/aggregates/accountDay.aggregate.ts`, `src/domain/entities/movement.entity.ts`, `src/domain/value-objects/money.value-object.ts`, `tests/unit/domain/accountDayInvariants.test.ts`.
- Recommended action: ninguno.

### FINDING-012 — Alcance y aceptación externa

- Severity: OBSERVATION (original MEDIUM)
- Confidence: HIGH para intención registrada; LOW para aceptación externa
- Evidence: `movimientos-ui/src/App.tsx` preserva la vista principal y separa herramientas manuales bajo `?manual=1`; README del frontend y `account-management-backend/NOTA.md` describen este modo. La conversación autoriza la ampliación; no hay evidencia de evaluación externa.
- Files: `movimientos-ui/src/App.tsx`, `README.md`, `account-management-backend/NOTA.md`.
- Recommended action: no código pendiente; obtener confirmación del responsable de evaluación antes de presentar alcance como aceptado.

## Testing Review

### Comandos ejecutados y resultados

| Repo | Comando | Resultado |
|---|---|---|
| Backend | `pnpm test:unit` | 14 suites, 44 tests PASS. Primera ejecución en sandbox devolvió `spawn EPERM` y ejecutó 0 tests; repetida fuera del sandbox y completada en verde. |
| Backend | `pnpm lint` | PASS, sin warnings. |
| Backend | `pnpm exec tsc --noEmit -p tsconfig.json` | PASS. |
| Backend | `pnpm build` | PASS. |
| Frontend | `pnpm test` | 3 suites, 14 tests PASS. |
| Frontend | `pnpm lint` | PASS, sin warnings. |
| Frontend | `pnpm exec tsc -b --noEmit` | PASS. |
| Frontend | `pnpm build` | PASS; Vite transformó 138 módulos. |
| B y F | `git diff --check` | PASS; sin errores de whitespace. |

No hay suite e2e configurada. Las pruebas UI usan Vitest/RTL con fetch mock. El smoke HTTP adicional se hizo en API aislada puerto 3001 y cuenta sintética: apertura 201; CREDIT PEN 250 desde 1000; cierre con 1249 respondió 400 y GET conservó OPEN/1250; cierre con 1250 respondió 201 y GET final mostró CLOSED/1250/1 movimiento. El puerto 3000 y datos que estuvieran allí no se tocaron.

## Frontend Review

| Pantalla | Estados cubiertos | Evidencia |
|---|---|---|
| Movimientos | loading, vacío, lista, error/retry, envío y operación compartida | `MovementsPage.tsx`, `MovementForm.tsx`, `accountDaySession.ts`; `tests/MovementsPage.test.tsx`, `tests/accountDaySession.test.ts`. |
| Gestión del día | entrada validada, apertura, consulta, cierre, descuadre, API errors | `DayManagement.tsx`, `ApiErrors.tsx`; shadcn Button/Card/Input/Label empleados. |

La comprobación visual del navegador no se pudo completar por fallo del host de automatización, por lo que esta sección se apoya en código, pruebas automatizadas y respuesta HTTP. La ruta manual documentada es `http://localhost:5175/?manual=1` mientras se ejecuta la instancia aislada iniciada para esta verificación. La instancia original continúa en 5174/3000 y no se reemplazó para preservar sus datos.

## Scope Review

Los cambios backend son necesarios para invariantes, contratos y persistencia; los tests añadidos son supporting. Los componentes shadcn responden al requisito explícito de `ENUNCIADO-FRONTEND.md`. Los cambios de estado React trasladan coordinación al módulo de sesión para mantener bloqueos durante navegación. El modo manual se conserva, pero ya no reemplaza la vista base. No se halló cambio ajeno al trabajo autorizado en los diff revisados.

## Unverified Items

- Aceptación del evaluador externo sobre si `ENUNCIADO-FRONTEND.md` aplica junto al enunciado backend y si acepta la ampliación manual. La intención del usuario sí está registrada; no sustituye la decisión del evaluador.
- Recorrido visual en navegador y accesibilidad visual/lector de pantalla: no verificados por indisponibilidad del host CUA. Build y pruebas de componente sí verifican el contrato de UI.
- Interfaz concreta de una futura base de datos; solo el adaptador en memoria existente se implementó y probó.
- Explicación oral del candidato en entrevista; documentación y decisiones del código se pueden revisar en repositorio, pero no se puede inferir comprensión personal.

## Required Fixes

Ninguno pendiente para los hallazgos técnicos comprobados en el adaptador actual.

## Optional Improvements

- Confirmar con quien evalúa qué enunciado aplica y cuál build presentar.
- Al adoptar una base persistente, conservar el control optimista con una operación atómica/versión transaccional.
- Ejecutar prueba visual manual y revisión de accesibilidad con un navegador accesible.
- Definir una lista permitida de divisas solo si el dominio del producto la exige.

## Final Checklist

- [x] Reglas de negocio correctamente ubicadas.
- [x] Invariantes protegidas por el modelo.
- [x] Controladores limitados a responsabilidades HTTP.
- [x] Contratos HTTP consistentes.
- [x] Comportamientos importantes probados.
- [x] Test suite en verde.
- [x] Typecheck en verde.
- [x] Lint en verde.
- [x] Build en verde.
- [x] Estados de UI correctamente modelados (automatizados).
- [x] Componentes razonablemente reutilizables.
- [x] Sin cambios fuera de alcance injustificados.
- [?] Ambigüedades aclaradas o documentadas (alcance externo pendiente).
- [x] Código entregado técnicamente explicable con evidencia de repositorio.
- [?] No existen decisiones críticas sin justificación (aceptación externa pendiente).
