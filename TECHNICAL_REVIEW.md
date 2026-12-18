# Technical Review

## Executive Summary

**Resultado global: FAIL.** Los cuatro endpoints funcionan en el caso normal, el cierre está modelado en el agregado y las comprobaciones automáticas están en verde. No obstante, se reprodujo un cierre que devuelve 201 y persiste `CLOSED` con un saldo incorrecto por pérdida de precisión monetaria. También se reprodujeron movimientos negativos por la API pública del dominio, apertura en estado inválido y pérdida de escrituras concurrentes. Los tests existentes no detectan esos defectos.

- **BLOCKER:** FINDING-001, cierre incorrecto mediante HTTP sobre una instancia Nest aislada.
- **HIGH:** FINDING-002, movimiento negativo admitido; FINDING-003, apertura con estado/lista inválidos; FINDING-004, sobrescritura concurrente que puede revertir el cierre; FINDING-005, falta shadcn/ui si aplica el enunciado frontend independiente.
- **Tests:** GREEN, backend 29/29 en 11 suites y frontend 8/8 en 2 archivos. Primer intento de Jest en sandbox terminó con `spawn EPERM` antes de ejecutar tests; repetición autorizada del mismo comando exit 0.
- **Typecheck, lint y build:** GREEN en ambos. El typecheck del frontend cubre src y Vite, no los tests.
- **Alcance:** el backend está estrechamente ligado al reto original; la ampliación frontend se pidió explícitamente para pruebas manuales, pero excede la pantalla fija descrita por el evaluador. Existe un documento frontend adicional cuya aplicabilidad debe confirmarse.
- **Riesgos:** integridad monetaria y de agregado, conflictos de escritura, contrato de 422, estado del formulario al navegar, discrepancia de moneda durante refrescos, requisitos de la entrega final.

### Alcance y método

Fecha de revisión: 2026-12-18. Windows, Node v24.19.0, pnpm 12.30.1, Git 2.54.0.windows.1. En todo el informe `B/` representa `account-management-backend/` y `F/` representa `movimientos-ui/`, rutas relativas a la carpeta común. Las líneas corresponden a los HEAD auditados.

| Repositorio | Base de comparación | HEAD auditado | Estado |
|---|---|---|---|
| Backend | `0070f3c` (importación original) | `588dde16bb5ef1104898f742b3d64a80cce931ac` | limpio antes y después |
| Frontend | `ecc875a` (primer proyecto funcional desde cero) | `8a46084dd34c3aa2e9278e15994efa4ee5828f7a` | limpio antes y después |

Se inspeccionaron fuentes, configuración, documentación, historial, diffs y pruebas. Se ejecutaron las suites y comprobaciones con dependencias instaladas. Las sondas de diagnóstico usaron Node sobre dist recién compilado y Supertest sobre una instancia Nest propia, con datos sintéticos en memoria. No se agregaron archivos de test, no se tocaron datos del servidor de pruebas manuales, no se modificó código ni dependencias, configuración, tests o documentación previa. Los builds/cachés ignorados son efectos normales de la verificación. Este informe es el único archivo nuevo. La evidencia histórica de `ESTADO.md` se distingue de los resultados actuales.

### 0. Comprensión previa y mapa de trazabilidad

Fuentes: `ENUNCIADO-BACKEND.md:L13-L35,L37-L153,L162-L171`, `B/AGENTS.md:L5-L31`, `B/docs/domain.md`, `B/NOTA.md:L3-L7`, `F/README.md`, `ENUNCIADO-FRONTEND.md:L13-L29`; como contexto auxiliar, `Estrategia-Alicorp.md`, `Prompts-Codex-Alicorp.md` y `ESTADO.md`. No se localizaron historias separadas, ADR, issues locales ni `docs/architecture.md` (mencionado por el lint original). AGENTS define la arquitectura. Backend no tiene README en la base ni en HEAD, pero AGENTS incluye arranque. El enunciado contiene los criterios de aceptación y ejemplos.

#### Requerimientos explícitos

| ID | Requerimiento | Implementación | Evidencia de prueba | Resultado |
|---|---|---|---|---|
| R-01 | Persistir apertura y movimientos, lectura posterior y duplicidad según contrato | `B/src/application/repository/accountDay.repository.ts:L4-L8`, `B/src/infrastructure/repository/inMemoryAccountDay.repository.ts:L17-L39`, Open/Add usecases | 4 tests históricos, `B/tests/unit/application/accountDayPersistence.test.ts:L5-L45` | PASS secuencial; F004 |
| R-02 | Calcular inicial + crédito − débito en centavos y cerrar solo con saldo exacto | `B/src/domain/aggregates/accountDay.aggregate.ts:L56-L90`, `B/src/domain/value-objects/money.value-object.ts:L11-L31` | `B/tests/unit/domain/accountDayClosing.test.ts:L13-L55`, sonda HTTP D-02 | FAIL en límite monetario |
| R-03 | Descuadre muestra diferencia; conserva OPEN, saldo/lista y permite reintento | `AccountDay.close` L80-L90 | `accountDayClosing.test.ts:L13-L41`, `closeAccountDay.controller.test.ts:L58-L83` | PASS habitual, F001 en límites |
| R-04 | Persistir CLOSED y rechazar alta/cierre posterior | `AccountDay.assertOpen` L92-L98; `B/src/application/usecases/closeAccountDay.usecase.ts:L19-L28` | `closeAccountDay.usecase.test.ts:L12-L37`, controller L80-L104 | PASS secuencial, F003/F004 |
| R-05 | Endpoint REST, DTO, módulo, catálogo y errores 400/422 | `B/src/infrastructure/presentation/http/v1/closeAccountDay.controller.ts:L5-L24`, DTO L3-L9, módulo L15-L51, catálogo L2-L8 | controller cierre L24-L105 | PASS ruta/status, F006 envelope |
| R-06 | UI independiente Vite React TS, día 104020010/2026-11-16, proxy y alta/lista | `F/vite.config.ts:L4-L7`, `F/src/features/movements/accountDay.ts:L16-L25,L75-L116`, `MovementsPage.tsx:L134-L166` | `F/tests/MovementsPage.test.tsx:L36-L126` | PASS Parte 3, ampliada después |
| R-07 | UI carga/error/vacío/envío/error API, componentes por props y soles a centavos | `F/src/features/movements/MovementsPage.tsx:L15-L18,L134-L185`, `MovementList.tsx`, `MovementForm.tsx:L29-L96` | tests UI L36-L169, `money.test.ts:L5-L28` | PASS básico, F008/F009 |
| R-08 | Tests nuevos dominio/uso/controller, conservar originales, checks verdes | 4 archivos B nuevos de tests, scripts originales | sección 4 | GREEN, gaps |
| R-09 | Dos repos Git independientes, base original, commits convencionales, nota breve y dominio actualizado | Git, `B/docs/domain.md:L7-L18`, `B/NOTA.md:L3-L7` | diff/status limpio | PASS, medida física de media página no verificada |
| R-10 | Capas/invariantes, alcance limitado, ambigüedades, explicación | `B/AGENTS.md:L5-L27`, `ENUNCIADO-BACKEND.md:L162-L171` | secciones 1–8 | PARTIAL/FAIL |

**Documento frontend independiente (aplicabilidad a esta entrega por confirmar):** React, TypeScript, Vite, **shadcn/ui**, Vitest y React Testing Library, Vertical Slicing y lógica de aplicación/presentación independiente de React cuando no corresponde al framework (`ENUNCIADO-FRONTEND.md:L13-L25`). React/TS/Vite/RTL/Vitest y feature están. Shadcn no está. El documento se centra en frontend y no requiere backend (L27); no aporta historia funcional adicional. La Parte 3 backend no exige shadcn/ui. No se presume que ambos documentos sean el mismo ejercicio ni que pueda ignorarse el segundo.

**Ampliación explícita del usuario:** pestaña para apertura/consulta/configuración/cierre e historial de errores para pruebas manuales. Evidencia `ESTADO.md:L53-L56`, `B/NOTA.md:L6`, commit F `106e46b` y petición del usuario disponible en conversación. Se audita dicha ampliación sin convertirla retroactivamente en requerimiento del evaluador.

#### Restricciones explícitas

Dependencias hacia adentro, orden del dominio, reglas de negocio en dominio, objetos conservan invariantes, dinero en centavos enteros, fecha textual YYYY-MM-DD, español de cara al usuario, errores de catálogo y REST URI versionado. Actualizar docs/domain, conservar pruebas originales, cambios solo pedidos, Conventional Commits, Node ≥20 y pnpm. `B/AGENTS.md:L5-L31`, `ENUNCIADO-BACKEND.md:L24-L35,L134-L153`. No se requiere DB, Docker, autenticación, cobertura mínima, CI o despliegue; no se penaliza su ausencia. La auditoría prohíbe arreglar código, formatear, agregar tests o cambiar deps.

#### Ambigüedades y supuestos detectados

- **Ambigüedades:** fecha real frente a regex textual; códigos moneda válidos; rango y exactitud acumulada; contrato exacto 422 frente a API inicial; atomicidad local; descripciones; aplicabilidad del segundo enunciado y alcance de entrega post-ampliación.
- **Supuestos:** almacenamiento volátil por cuenta/fecha, cierre singular `closures`, 201 con día completo, saldo cero/negativo permitido, diferencia informado − calculado, sin FX, punto/coma y dos decimales, historial de últimas 20 respuestas, cuenta/fecha editable vs activa, códigos moneda de tres letras, ejecución secuencial. Los primeros tienen soporte explícito en nota/estrategia/contrato; precisión, moneda, calendario y alcance requieren aclaración. Se distingue documentación del usuario de aceptación por evaluador (sección 7).

## Overall Verdict

FAIL

## Scorecard

| Criterio | Estado | Severidad máxima | Confianza | Resumen |
|---|---|---|---|---|
| Reglas en capa correcta | PARTIAL | HIGH | HIGH | Cierre/moneda en dominio; positividad solo DTO/UI; unicidad sin garantía atómica. |
| Modelo protege invariantes | FAIL | BLOCKER | HIGH | Cierre incorrecto reproducido y factory permite estado inválido, sobrescritura concurrente. |
| Controladores delgados | PASS | MEDIUM | HIGH | Los 4 traducen HTTP y delegan; 422 global difiere en formato/idioma. |
| Testing | PARTIAL | HIGH | HIGH | 37/37 y checks GREEN, gaps de precisión, invariantes directas y carreras. |
| Estados UI y reutilización | PARTIAL | HIGH | HIGH | Estados principales y props razonables, lifecycle/moneda; shadcn condicional F005. |
| Alcance controlado | PARTIAL | HIGH | MEDIUM | Backend y UI inicial acotados; ampliación autorizada, aplicabilidad de segundo enunciado pendiente. |
| Ambigüedades gestionadas | PARTIAL | HIGH | MEDIUM | Decisiones centrales documentadas; rango, calendario y entrega requieren definición. |
| Código explicable | PARTIAL | MEDIUM | HIGH | Núcleo explicable, límites y decisiones de coordinación necesitan explicación. |

La severidad HIGH de shadcn es condicional al enunciado frontend separado. El veredicto FAIL se sostiene aun aplicando exclusivamente el enunciado backend.

## 1. Business Rules Review

Las pruebas B citadas abreviadamente se encuentran en `B/tests/unit/` bajo las carpetas domain/application/infrastructure. Invocadores de dominio: casos de uso y cualquier consumidor de su API pública TypeScript; controllers invocan un caso de uso. «Capa» muestra ubicación actual → esperada cuando difieren. Las reglas que solo conocen varios agregados o dependen de persistencia se distinguen de invariantes internas de un objeto.

| ID | Regla | Ubicación | Capa | Protección | Tests | Estado |
|---|---|---|---|---|---|---|
| BR-001 | Día nuevo OPEN y sin movimientos (AccountDay) | `B/src/domain/aggregates/accountDay.aggregate.ts:L28-L46`, Open.execute L30-L35 | Dominio | `open(Pick<...>)` pasa objeto completo al constructor de rehidratación | `domain/accountDay.aggregate.test.ts:L21-L27` | FAIL F003 |
| BR-002 | Misma cuenta/fecha no abre dos días | `B/src/application/usecases/openAccountDay.usecase.ts:L23-L35`, repository L22-L29 | Aplicación + persistencia (invariante de conjunto), garantía atómica necesaria | `find` y DAY_ALREADY_EXISTS, save reemplaza | `application/openAccountDay.usecase.test.ts:L24-L38`, persistence L32-L43, controller L58-L84 | PARTIAL F004 |
| BR-003 | Identidad por cuenta/fecha, aislamiento y escritura | `B/src/infrastructure/repository/inMemoryAccountDay.repository.ts:L17-L39`, puerto L4-L8 | Infraestructura/puerto | clave compuesta `accountNumber|date`, copias | `application/accountDayPersistence.test.ts:L5-L45` | PASS secuencial |
| BR-004 | Money exacto, entero seguro e inmutable | `B/src/domain/value-objects/money.value-object.ts:L4-L31` | Dominio/VO | `of` comprueba entero seguro; readonly; plus/minus evitan factory | `domain/money.value-object.test.ts:L4-L33` | FAIL F001 |
| BR-005 | Movimiento CREDIT/DEBIT con importe positivo, tipo determina signo (Movement/Money) | `B/src/domain/entities/movement.entity.ts:L3-L15`, `B/src/infrastructure/presentation/http/v1/dto/addMovementRequest.dto.ts:L5-L11`, agregado L56-L76 | Tipo de dominio + DTO → dominio para signo, DTO para formato | unión literal, @Min(1) HTTP, constructor sin validación | cálculo original L13-L19, controller L57-L62 (fracción) | FAIL F002 |
| BR-006 | Movimiento misma moneda que apertura | agregado L69-L76, Money L38-L41 | Dominio | chequeo antes de push | `accountDay.aggregate.test.ts:L29-L36`, `addMovement.controller.test.ts:L64-L73`, persistence L29-L33 | PASS método; rehidratación F003 |
| BR-007 | Saldo = inicial + abonos − cargos | agregado L56-L63, mapper `B/src/application/models/accountDay.model.ts:L15-L28` | Dominio/proyección | reduce Money | `accountDay.aggregate.test.ts:L13-L19`, cierre L13-L41, GET controller L42-L56 | FAIL límites F001 |
| BR-008 | Solo cierre con saldo igual y misma moneda | agregado L79-L90, Money L28-L41 | Dominio | assertOpen, minus, isZero, mutación al final | `domain/accountDayClosing.test.ts:L13-L55` | FAIL límite F001, PASS ejemplo normal |
| BR-009 | Informar magnitud/sentido de diferencia, rechazo sin mutación | agregado L80-L89; catálogo L3 | Dominio | throw antes de cambio, Math.abs | cierre dominio L18-L41, controller L58-L75, usecase L21-L28 | PASS habitual, F001 exactitud |
| BR-010 | CLOSED rechaza movimiento y segundo cierre | agregado L69-L76,L80-L98 | Dominio | un assertOpen compartido | original `accountDay.aggregate.test.ts:L38-L49`, cierre dominio L33-L41, controller L85-L104 | PASS local, F003/F004 persistencia |
| BR-011 | DAY_NOT_FOUND al leer o mutar inexistente | `B/src/application/usecases/getAccountDay.usecase.ts:L14-L22`, Add L25-L29, Close L20-L25 | Aplicación: resolución del recurso | consulta, error de catálogo | Get controller L58-L65, Add usecase L31-L38, Close usecase L15 | PASS |
| BR-012 | Guardar solo éxito, cierre visible en GET | Open L30-L35; Add L32-L39; Close L26-L28; adapter L22-L39 | Aplicación/infraestructura | save posterior; copias | persistence L28-L43, close usecase L21-L37, HTTP L78-L104 | PARTIAL F004 |
| BR-013 | Saldos cero/negativos permitidos, movimiento no | DTO Open L11-L13, Close L4-L5, Money L11-L16; `F/src/features/movements/accountDay.ts:L118-L132` | VO/dominio + borde | enteros con signo en saldo, positividad externa | cierre dominio L44-L48, money UI L16-L27 | PARTIAL F002 |
| BR-014 | Fecha textual, cuenta de 6–20 dígitos, moneda 3 letras, descripción no vacía ≤200 | DTOs `openAccountDayRequest.dto.ts:L4-L16`, `accountDayParams.dto.ts:L5-L10`, `addMovementRequest.dto.ts:L13-L19`, `closeAccountDayRequest.dto.ts:L7-L8` | Infraestructura formato; dominio si restricciones semánticas | regex/decorators, modelo acepta primitivas | tests 422 por fracción, sin fecha/longitud | PARTIAL F007 |

Arquitectura: `B/src/infrastructure/modules/accountDays.module.ts:L15-L51` compone e inyecta un solo repositorio en los cuatro casos. `B/src/domain/aggregates/accountDay.aggregate.ts:L1-L3` importa errores/entidades/VO; puerto de aplicación importa dominio. `B/eslint.config.mjs:L4-L49` restringe dependencias por capa y lint pasa. Controllers no calculan saldos. DAY_NOT_FOUND resuelve un recurso a nivel aplicación. Unicidad se observa en conjunto de agregados, por lo que es razonable coordinarla en aplicación con garantía en persistencia; el comentario `it decides nothing` de Open L10 simplifica la comprobación de existencia L23-L28. No se fuerza servicio de dominio adicional. El signo positivo es invariante de una entidad explícita en DTO, no solo formato de transporte. frontend convierte/presenta importes y no dicta si el cierre es válido.

## 2. Domain Invariants Review

| Invariante | Modelo responsable | Protección | Camino para violarla | Test | Estado |
|---|---|---|---|---|---|
| Día nuevo OPEN y vacío | AccountDay L28-L46 | factory y constructor privado | pasar variable `AccountDayInput` con propiedades adicionales `status:'CLOSED'` y `movements` a `open(Pick<...>)`; constructor las usa | original apertura simple | FAIL F003 |
| Solo saldo exacto pasa OPEN a CLOSED | AccountDay.close L79-L90, Money L23-L31 | resta y zero antes de mutar | MAX_SAFE_INTEGER +2 −2 altera saldo, reporte menor en 1 centavo cierra | normal y faltante/excedente/moneda; cero y negativo | FAIL F001 |
| CLOSED no admite cambios | AccountDay L92-L98 | assertOpen, sin setter | directamente métodos rechazan; snapshot obsoleto de Add tras close revierte CLOSED | dominio/controller/usecase | PASS local; FAIL F004 |
| Colección exclusiva del agregado | getter L48-L50, constructor L32 | array inicial copiado y getter readonly TS | cliente JS/cast puede `day.movements.push` porque retorna array real; `read` admite lista incompatible | no test runtime getter | PARTIAL F003/F011 |
| Movimiento positivo | Movement L9-L14, agregado L69-L76 | readonly, tipo literal, sin chequeo de signo | `day.addMovement(new Movement('CREDIT',Money.of(-10,'PEN'),'x'))` | falta directo negativos/cero | FAIL F002 |
| Movimientos de única moneda | agregado L69-L76, Money L38-L41 | métodos comprueban | open con entrada extensa/read con lista USD + apertura PEN; cálculo lanza CURRENCY_MISMATCH | alta y cierre moneda distinta | PARTIAL F003 |
| Money entero seguro inmutable | Money L4-L31 | readonly, constructor privado, fábrica | `Money.of(MAX,'PEN').plus(Money.of(2,'PEN'))` no seguro | normal, fracción, immutability | FAIL F001 |
| Identidad única persistida y no perder escritura | repo L17-L39 y usecases | copia por clave, find/save | Promise.all apertura/alta/cierre + alta | secuencial | FAIL F004 |
| Fecha e identidad textual | AccountDay L28-L40, DTO params L5-L10 | regex HTTP | día inválido directo, y HTTP `2026-99-99` pasa patrón | no calendario | PARTIAL F007; calendario no definido |

`AccountDay.open(input)` con variable `AccountDayInput` estructural es válido sin cast aunque el tipo Pick no declare extras; un literal directo con propiedades extra sí puede generar excess property check. `read` es una factory de rehidratación deliberada; no se pretende prohibir cargar CLOSED legítimo ni almacenar otro saldo innecesario. `readonly` protege normalmente clientes TS, no runtime JS. Las sondas de sección 4 muestran exactamente qué ocurrió sin cambiar implementación. La prueba crucial de balance exacto se reproduce por HTTP: apertura 9007199254740991, abono y cargo 2, cierre por 9007199254740990 aceptado y persistido CLOSED.

## 3. Controller Review

| Endpoint | Controller | Responsabilidad HTTP | Lógica de negocio detectada | Consistencia API | Estado |
|---|---|---|---|---|---|
| POST `/v1/account-days` | `B/src/infrastructure/presentation/http/v1/openAccountDay.controller.ts:L6-L20` | body Open DTO (cuenta regex/fecha regex/saldo entero/moneda regex L3-L17), llama Open.execute, 201 vacío | ninguna en handler | 400 duplicado, 422 entrada | PASS handler; F006/F007 |
| POST `/v1/account-days/:accountNumber/:date/movements` | `addMovement.controller.ts:L6-L25` | params DTO L4-L11, body enum/entero ≥1/moneda/descr string no vacía ≤200 DTO L4-L20, Add.execute, 201 vacío | ninguna en handler, positividad en DTO y falta en dominio | 400 inexistente/moneda/cerrado, 422 | PASS handler; F002/F006 |
| GET `/v1/account-days/:accountNumber/:date` | `getAccountDay.controller.ts:L6-L20` | params, Get.execute, `new AccountDayDto` y 200 | ninguna; mapper usa getter | 400 inexistente, 422 params, objeto de estado y centavos | PASS handler; F001/F006 |
| POST `/v1/account-days/:accountNumber/:date/closures` | `closeAccountDay.controller.ts:L5-L24` | params, body Close DTO `@IsInt closingBalanceInCents`, moneda regex L3-L9, Close.execute, 201 día completo | ninguna | plural REST, catálogo/filtro, response justificado en nota L5 | PASS handler; F001/F006 |

`B/src/infrastructure/presentation/http/configureApp.ts:L5-L10` aplica URI versioning, ValidationPipe transform/whitelist/422, y filtro negocio. `accountDayError.filter.ts:L6-L15` mapea 400 con `error.code/message/details`, sin stack. La sonda HTTP confirma diferencia 400/422 (F006). No hay autenticación requerida. `B/src/infrastructure/modules/accountDays.module.ts:L16-L20,L40-L44` registra cierre; `accountDay.dto.ts:L16-L39` y mapper se reutilizan. Los controladores no importan repositorio ni calculan saldo. El nuevo 201 con body frente a los anteriores vacíos es decisión delegada, no inconsistencia. `@IsInt` valida forma; `Money.of` chequea rango y positividad de movimiento es regla del objeto, que conviene anticipar en HTTP sin depender de él.

## 4. Testing Review

### Comandos y resultados de la revisión actual

| Repo | Comando exacto | Exit / resultado | Estado |
|---|---|---|---|
| B | `pnpm test:unit` | 1 sandbox, spawn EPERM, 0 tests ejecutados | RED entorno, primer intento |
| B | `pnpm test:unit` (ejecución autorizada fuera del sandbox) | 0, 11/11 suites, 29/29 tests, Jest ~9.96 s, 0 snapshots | GREEN |
| B | `pnpm lint` | 0, ESLint sin warnings | GREEN |
| B | `pnpm exec tsc --noEmit -p tsconfig.json` | 0, src y tests | GREEN |
| B | `pnpm build` | 0, tsc y tsc-alias | GREEN |
| F | `pnpm test` | 0, Vitest v5.1.2, 2 archivos, 8/8 tests | GREEN |
| F | `pnpm lint` | 0, oxlint sin warnings | GREEN |
| F | `pnpm exec tsc -b --noEmit` | 0, tsconfig app/node (src y config Vite) | GREEN |
| F | `pnpm build` | 0, tsc -b y Vite v8.4.4, 22 módulos | GREEN |
| B/F | `git status --short`, `git diff --check 0070f3c HEAD` / `git diff --check ecc875a HEAD` | árboles limpios, sin errores de whitespace | GREEN |

Estado de checks obligatorios **GREEN** tras repetir Jest normal fuera del aislamiento. El primer intento no fue fallo del código. No se ejecutó `pnpm format` porque es mutante (`B/package.json` ejecuta prettier --write), prohibido por el usuario. No se reinstalaron dependencias; el aviso histórico de libuv del postinstall original Nest (`ESTADO.md:L50`) no apareció en esta corrida sin instalación. Los package.json no definen otras suites E2E/coverage/typecheck; se invocó compilador explícitamente. Los tests de controllers Supertest sí ejercitan HTTP de Nest de test. UI usa fetch mock y jsdom, no es E2E con servidor real. No hay suite navegador automatizada disponible. El backend mantiene suite tests ts-jest (incluye dominio/aplicación/http); frontend Vitest/RTL, tests de conversión y componentes; no se exige porcentaje de cobertura.

### Comportamientos críticos

| Comportamiento crítico | Test existente | Nivel | Happy path | Error/edge case | Estado |
|---|---|---|---|---|---|
| Money entero, no mutar, moneda | `B/tests/unit/domain/money.value-object.test.ts:L4-L34` | dominio | suma/resta y cero | fracción y mezcla | PASS habitual; GAP F001 |
| Día abre OPEN vacío | `B/tests/unit/domain/accountDay.aggregate.test.ts:L21-L27` | dominio | sí | falta entrada extensa/rehidratación | PARTIAL F003 |
| Apertura, persistencia, duplicado | `B/tests/unit/application/openAccountDay.usecase.test.ts:L14-L38`, `infrastructure/openAccountDay.controller.test.ts:L44-L84` | aplicación + HTTP | sí | duplicado 400, fracción 422 | PASS secuencial; concurrencia GAP |
| Alta persistida | `B/tests/unit/application/addMovement.usecase.test.ts:L16-L38`, `infrastructure/addMovement.controller.test.ts:L50-L73` | aplicación + HTTP | sí | día no existe, fracción, moneda | PASS secuencial; signo, límite, carrera GAP |
| Identidad por clave y no guardar tras rechazo | `B/tests/unit/application/accountDayPersistence.test.ts:L5-L45` | aplicación + repo | tres claves, 125000 | moneda/duplicado sin write | PASS secuencial |
| Cálculo ejemplo y CLOSED | `B/tests/unit/domain/accountDay.aggregate.test.ts:L13-L19,L29-L49` | dominio | crédito/cargo | moneda/closed | PASS habitual |
| Cierre exacto, descuadre y reintento | `B/tests/unit/domain/accountDayClosing.test.ts:L13-L41` | dominio | 115000 CLOSED | ambos sentidos, saldo/lista OPEN intacta, segundo cierre/alta | PASS habitual, precisión GAP |
| Cierre 0/negativo y moneda | `B/tests/unit/domain/accountDayClosing.test.ts:L44-L55` | dominio | 0, −100, 100 | USD | PASS |
| Persistir cierre y guardar solo éxito | `B/tests/unit/application/closeAccountDay.usecase.test.ts:L12-L37` | aplicación | save y recarga CLOSED | inexistente, descuadre, moneda y segundo cierre | PASS secuencial |
| GET objeto de día | `B/tests/unit/infrastructure/getAccountDay.controller.test.ts:L42-L65` | HTTP | cuerpo 200 exacto | inexistente | PASS |
| Nuevo endpoint registro AppModule, HTTP recorrido completo | `B/tests/unit/infrastructure/closeAccountDay.controller.test.ts:L24-L105` | integración HTTP | abrir, altas, cierre y GET | inexistente, fracción, moneda ausente, faltante/excedente, segundo cierre/alta 400 | PASS normal, sin límite numérico |
| Error 422 uniforme e idioma | Open controller L51-L56, Add L57-L62, Close L50-L56 | HTTP | n/a | prueba solo status | PARTIAL F006 |
| Fecha/cuenta/descr límites | sin tests específicos de regex/calendario/longitud, tests se concentran en fracción | HTTP/dominio | ejemplo válido | faltan bordes | PARTIAL F007 |
| Conversión decimal de soles | `F/tests/money.test.ts:L5-L28`, `MovementsPage.test.tsx:L157-L169` | función/componente | 0,01; 1.2; 10.10; 250 | 3 decimales, exponente, vacío, unsafe y negativo | PASS entrada, formato salida límite GAP |
| Cero/negativo en UI ampliada | `toBalanceCents` sin test dedicado | función | sonda −1.25→−125, 0→0 | rango seguro | PARTIAL, no suite permanente |
| Carga, error, vacío y retry | `F/tests/MovementsPage.test.tsx:L36-L56` | componente mock fetch | vacío tras GET | carga y 400 | PASS |
| Enviar, doble clic y refresh | `F/tests/MovementsPage.test.tsx:L58-L99` | componente | POST 25000, limpia tras éxito | disabled con promesa pendiente | PASS mismo montaje, navegación GAP F008 |
| Error API conserva campos | `F/tests/MovementsPage.test.tsx:L101-L126` | componente | n/a | día cerrado, conserva 0,01 | PASS |
| GET falla después de 201 y retry solo GET | `F/tests/MovementsPage.test.tsx:L128-L155` | componente | recarga | red posterior a escritura, no auto POST | PASS |
| Gestionar cuenta, apertura, cierre e historial | `F/tests/MovementsPage.test.tsx:L171-L244` | componente | cuenta distinta abre, GET, cierre 201 CLOSED | inexistente, descuadre e historial | PASS, falta read aislado/doble cierre/moneda/navegación |
| Respuestas tardías, conflictividad cuenta/moneda | `MovementsPage.tsx:L33-L94` sin test específico | componente/integración | n/a | sin test | GAP F008/F009 |

### Sondas de diagnóstico (sin añadir tests)

`node --input-type=module -` con scripts por stdin desde B, importando `./dist/domain/...`, `./dist/application/usecases/index.js` y `./dist/infrastructure/repository/inMemoryAccountDay.repository.js`. La instancia HTTP de diagnóstico se creó con `NestFactory.create(AppModule,{logger:false})`, `configureApp(app)`, `app.init()`, `request(app.getHttpServer())`, `app.close()`. Se usaron repositorios nuevos independientes del servidor manual; no se agregaron archivos, tests ni mocks al repositorio.

| Sonda | Operaciones reproducibles | Resultado observado |
|---|---|---|
| D-01 | `Money.of(Number.MAX_SAFE_INTEGER,'PEN').plus(Money.of(2,'PEN'))` | 9007199254740992, isSafeInteger false; BigInt exacto 9007199254740993 |
| D-02 | HTTP abrir 9007199254740991 → CREDIT 2 → DEBIT 2 → GET → cierre 9007199254740990 PEN → GET | `[201,201,201,200,201,200]`, esperado 9007199254740991, calculado 9007199254740990, closeResponse y GET final CLOSED |
| D-03 | sobre apertura 100, `day.addMovement(new Movement('CREDIT',Money.of(-10,'PEN'),'negative credit'))` | saldo 90, un movimiento, sin error |
| D-04 | `AccountDay.open({...input,status:'CLOSED',movements:[new Movement('DEBIT',Money.of(1,'USD'),'foreign')]})` | CLOSED, 1 movimiento; getter calculado lanza CURRENCY_MISMATCH |
| D-05 | Promise.allSettled de dos OpenAccountDay.execute misma cuenta/fecha PEN, aperturas 100 y 200 | fulfilled, fulfilled, apertura guardada 200 |
| D-06 | tras apertura 200, Promise.all de Add.execute CREDIT 10 y 20 | lista `[20]`, saldo 220 (esperado 230) |
| D-07 | tras D-06, Promise.allSettled([Close.execute con saldo 220, Add.execute CREDIT 5]) | ambas fulfilled; repo OPEN 225, cierre exitoso perdido |
| D-08 | HTTP POST apertura 1.5 / POST cierre con `closingBalanceInCents:'1'` | 422 `{message:["... must be an integer number"],error:"Unprocessable Entity",statusCode:422}` |
| D-09 | GET inexistente | 400 `{error:{code:'DAY_NOT_FOUND',message:'El día de la cuenta no existe.',details:[...]}}` |
| D-10 | POST apertura fecha `2026-99-99` | 201 |
| D-11 | desde F `node --input-type=module -e "import {formatMoney,toBalanceCents} from './src/features/movements/accountDay.ts'; console.log(formatMoney(Number.MAX_SAFE_INTEGER),toBalanceCents('-1.25'),toBalanceCents('0'))"` | S/ 90,071,992,547,409.90 en vez de .91; −125 y 0 correctos |

D-04 se ejecutó sobre JS compilado; en TS una variable `AccountDayInput` se asigna estructuralmente a `Pick` sin cast. D-05–07 son casos de uso públicos concurrentes, no se afirma que el adapter síncrono actual siempre reproduzca la carrera en peticiones HTTP independientes del único proceso Node. D-02 sí es HTTP real con Supertest contra AppModule y parámetros aceptados. Ninguna sonda modificó el estado de los servidores manuales.

## 5. Frontend Review

### Screen States

| Pantalla | Estados requeridos | Estados implementados | Gap | Estado |
|---|---|---|---|---|
| Lista movimientos | inicial/carga, éxito, vacío, error/retry, OPEN/CLOSED | `ListState` discriminado L15-L18, inicial loading L26; load AbortController L33-L55; render L147-L153; vacío `MovementList.tsx:L48-L50`; refresh L56-L60,L139-L145 | sin test respuesta tardía; fallback moneda F009 | PARTIAL |
| Formulario movimiento | inicial, validación, submitting, disabled, error, éxito y reintento | campos/estado/ref L22-L27; submit L29-L57; fieldset L61-L62; required/maxlength y feedback L63-L96; limpia tras éxito, diferencia error posterior GET | lock se reinicia al cambiar tab; F008. Se permite agregar en CLOSED para que API rechace, defendible para prueba manual | PARTIAL |
| Gestión apertura/consulta | campos, validación, busy, error, éxito y JSON | `DayManagement.tsx:L27-L91,L115-L170`; `MovementsPage.tsx:L71-L83,L167-L181` | cambio tab pierde borrador/busy; selección activa vs draft y moneda F008/F009 | PARTIAL |
| Gestión cierre | saldo informado/moneda, envío, descuadre, éxito, CLOSED/repetición | DayManagement L31-L35,L95-L108,L175-L220; page onClosed L85-L90, ErrorMessage details | lock local durante navegación; reintento manual de cerrado deliberado | PARTIAL |
| Historial errores | sin datos, errores HTTP y limpiar | ApiErrors L25-L55, page L25-L31,L184-L185 últimas 20 | no test clear, historial solo ApiError (coherente), código fallback F006 | PASS habitual |

La unión discriminada permite solo loading/error/ready. Vacío se deriva de longitud, sin booleanos contradictorios. AbortController y comprobación signal impiden GET antiguo. activeRef compara identidad por URL para ignorar retorno de cierre/alta de otra cuenta. `sending` + ref sirven rendering y exclusión inmediata antes del render; `busy` unión modela operaciones de gestión. El problema es lifecycle por montaje de tab (F008), no el uso de dos valores por sí mismo. La moneda de borrador se conserva separada del día leído y vuelve a usarse en loading (F009).

### Component Reuse

| Componente | Responsabilidad | Reutilización | Problema | Estado |
|---|---|---|---|---|
| `F/src/App.tsx:L1-L4`, `src/main.tsx` | composición/entrada/StrictMode/CSS | raíz simple | ninguno sustantivo | PASS |
| `MovementRow` `MovementList.tsx:L3-L25` | fila y signo visual por props | cada movimiento | index key L64 aceptable append-only sin estado/id; revisar si se edita/ordena | PASS |
| `MovementList` L26-L75 | saldos, lista, status y vacío por props | puro, formatMoney y fila | precisión salida F009 | PARTIAL |
| `MovementForm` L11-L99 | campos/envío, callback y error | props día/moneda/onSaved/onError | guard perece al desmontar; moneda fallback | PARTIAL |
| `MovementsPage` L20-L189 | contenedor selección, GET, tabs, errores | compone y centraliza lectura | coordinación temporal, moneda y dos fuentes de identidad; sin prueba de carrera | PARTIAL |
| `DayManagement` L20-L224 | apertura/consulta/cierre, busy y feedback | `run` reutilizado | 224 líneas por dos formularios, complejidad razonable; flujo dentro de React y lifecycle local F008/F010 | PARTIAL |
| `ErrorMessage`, `ApiErrors` `ApiErrors.tsx:L3-L55` | visual de error e historial | reutilizado en lista/gestión/formulario/history | alertas múltiples en historial pueden ser verbosas, no bloqueo probado | PASS |
| `accountDay.ts:L1-L145` (módulo no React) | contratos/cliente/parser/formatter/error | reutiliza funciones y tests independientes | JSON no validado, parse error implícito any, precisión de salida/strict F009/F010 | PARTIAL |

Accesibilidad: `MovementForm.tsx:L61-L96`, `DayManagement.tsx:L115-L220`, `ApiErrors.tsx:L3-L22`, `MovementsPage.tsx:L106-L152` usan label/htmlFor/id, controles nativos, fieldset disabled, aria-busy, alert/status, nav aria-label y aria-pressed. Tabla tiene encabezados; `F/src/index.css` incluye `:focus-visible` y media query. No se exige patrón tab ARIA avanzado, el código usa navegación de botones; no se auditó lector de pantalla/contraste WCAG exhaustivo. Favicon existe en `F/index.html:L6`, `F/public/favicon.svg`, build pasó.

Vertical Slicing se observa en `src/features/movements/`; cliente y utilidades no importan React. `DayManagement.run/open/read/close` L38-L108 y `MovementsPage.load/selectDay/onClosed` L33-L90 mezclan orquestación y hooks; Parte 3 backend permite solución proporcional. Si aplica `ENUNCIADO-FRONTEND.md:L23-L25`, justificar qué lógica portable debe salir de React. Shadcn/ui no aparece en package ni componentes reconocibles; F005.

## 6. Scope Review

Se inspeccionaron `git status --short`, `git log --oneline`, `git diff --name-status 0070f3c HEAD`, `git diff --stat 0070f3c HEAD`, `git diff --exit-code 0070f3c HEAD -- package.json pnpm-lock.yaml eslint.config.mjs jest.config.cjs`, y F `git diff ecc875a HEAD`. B cambia 18 archivos, 382 inserciones/11 eliminaciones, incluye cuatro tests nuevos y **ningún test original modificado/eliminado**, package/lock/scripts/config intactos. F nace en ecc875a y los posteriores cambian 10 archivos (698 inserciones/83 eliminaciones), sin modificar dependencias. No versionados node_modules/dist/logs/bitácora. No se observó secreto en archivos inspeccionados, no se realizó escaneo dedicado. Clasificación contra reto original; ampliación posterior autorizada se identifica explícitamente.

| Archivo/cambio | Clasificación | Justificación | Estado |
|---|---|---|---|
| B `src/application/repository/accountDay.repository.ts`, `src/infrastructure/repository/inMemoryAccountDay.repository.ts` | REQUIRED | puerto save y almacenamiento por clave R-01 | pertinente, F004 |
| B `src/application/usecases/openAccountDay.usecase.ts`, `addMovement.usecase.ts` | REQUIRED | persistir resultado | pertinente |
| B `src/domain/aggregates/accountDay.aggregate.ts` | REQUIRED | cierre/guard compartido | pertinente, F001/F003 |
| B `src/domain/errors/accountDayErrorCodes.ts` | REQUIRED | error catálogo de descuadre | pertinente |
| B `src/application/usecases/closeAccountDay.usecase.ts`, `src/infrastructure/presentation/http/v1/closeAccountDay.controller.ts`, `dto/closeAccountDayRequest.dto.ts` | REQUIRED | caso/endpoint/DTO | pertinente |
| B `src/application/usecases/index.ts`, `src/infrastructure/presentation/http/v1/dto/index.ts` | SUPPORTING | barrels originales | pertinente |
| B `src/infrastructure/modules/accountDays.module.ts` | REQUIRED | wiring | pertinente |
| B `tests/unit/application/accountDayPersistence.test.ts`, `closeAccountDay.usecase.test.ts`, `tests/unit/domain/accountDayClosing.test.ts`, `tests/unit/infrastructure/closeAccountDay.controller.test.ts` | REQUIRED | pruebas pedidas | pertinente |
| B `docs/domain.md`, `NOTA.md` | REQUIRED | modelo actualizado, nota | pertinente |
| B original Money/Movement/DTO anteriores/filtro/config/tests (sin cambios) | REQUIRED (preservación) | base y evitar churn | sin modificaciones; defectos heredados se señalan por materialidad |
| F `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `.gitignore`, `.oxlintrc.json`, `index.html`, `src/main.tsx`, `src/App.tsx` | REQUIRED / SUPPORTING | proyecto Vite React TS, proxy, lint y exclusión artefactos | pertinente, F005 condicional |
| F `src/features/movements/accountDay.ts`, `MovementList.tsx`, `MovementForm.tsx`, `MovementsPage.tsx` (núcleo ecc875a), `src/index.css` | REQUIRED | pantalla, cliente y estilos | cumple alcance P3 |
| F `tests/money.test.ts`, `tests/MovementsPage.test.tsx` iniciales | SUPPORTING | prueba UX/conversión y Vitest/RTL si aplica | pertinente |
| F `README.md` | SUPPORTING | arranque y curl | pertinente |
| F `106e46b` DayManagement, ApiErrors, cambios cliente/forma/página/css/test/README; B `588dde1` nota | QUESTIONABLE para entrega original, REQUIRED para ampliación actual | el usuario pidió pantallas de gestión/config/cierre/historial; el original fija cuenta/fecha y curl; strategy L23 excluía cierre | autorizado por usuario; riesgo F012 |
| F `8a46084`: `index.html`, `public/favicon.svg` | SUPPORTING | reparar 404 reportado, 5 líneas | justificado |

Historial convencional B `0070f3c`, `b7036b8`, `1bbc5d5`, `f363984`, `b76cca7`, `588dde1`; F `ecc875a`, `106e46b`, `8a46084`. Base B 49 archivos; 7 archivos originales de tests intactos. La UI se crea desde cero y su primer commit ya funcional no tiene scaffold original separado; no era requisito importar base frontend. No hay cambios UNRELATED inequívocos considerando solicitudes posteriores. No se presume autorización del evaluador para extras y no se recomienda eliminar trabajo solicitado sin decidir entrega.

## 7. Ambiguity Review

Una decisión documentada es evidencia de criterio técnico, no de aceptación del evaluador. Consulta previa al evaluador: **No verificable con la evidencia disponible** salvo decisión expresamente delegada o ampliación del usuario. Las clasificaciones se limitan a fuentes inspeccionadas.

| Tema ambiguo | Decisión tomada | Evidencia de aclaración | Clasificación | Riesgo |
|---|---|---|---|---|
| Persistencia | save snapshot Map por cuenta/fecha, volatilidad | `B/NOTA.md:L3`, reto L102-L105 delega, estrategia L30-L31,L43 | DOCUMENTED_ASSUMPTION | bajo secuencial |
| REST/método/respuesta cierre | POST closures, 201 objeto actualizado | enunciado L128-L132 delega, NOTA L5, dominio L17-L18 | CLARIFIED (decisión delegada) | bajo |
| Dirección diferencia | informado − calculado, absoluto centavos/moneda | NOTA L4, dominio L8-L15 y test L18-L41 | DOCUMENTED_ASSUMPTION | bajo habitual, F001 |
| Saldos cero/negativos | admitidos | NOTA L4, apertura DTO L11-L13, cierre tests L44-L48 | DOCUMENTED_ASSUMPTION | bajo |
| Positividad movimiento | DTO y UI positiva, dominio original no comprueba | DTO L8-L11 describe, falta propia protección | DOCUMENTED_ASSUMPTION (regla base) | HIGH F002 |
| Rango acumulado/diferencia | valida entrada, no operaciones | Money L11-L31, estrategia L37 habla mantener límites, nota no define acumulación | SILENT_ASSUMPTION | BLOCKER F001 |
| Atomicidad/concurrencia | secuencia find/save sin control | estrategia L43 indica no prometer aislamiento concurrente; nota no explicita secuencial | DOCUMENTED_ASSUMPTION en plan privado | HIGH F004 |
| Monedas válidas/decimales | tres letras y dos decimales sin FX | DTO y F/accountDay.ts L123-L139, nota y README amplían configuración sin catálogo | SILENT_ASSUMPTION para otras monedas | MEDIUM F009 |
| Fecha real vs texto | regex, UI input date | AGENTS L13, DTO params L8-L10, calendario no definido | SILENT_ASSUMPTION calendario, formato CLARIFIED | MEDIUM F007 |
| Descripción y blancos | DTO NotEmpty/MaxLength, UI trim | DTO L16-L19, MovementForm L37-L42, no semántica explícita adicional | SILENT_ASSUMPTION sobre blancos | LOW/MEDIUM F007 |
| Envelope y lengua 422 | Nest estándar, distinto del dominio, UI admite ambos | AGENTS L16-L18 especifica negocio; enunciado L82 dice siempre misma forma; nota L5/ESTADO P3 conserva contrato local | DOCUMENTED_ASSUMPTION | MEDIUM F006 |
| Entrada decimal | punto/coma, sin miles, entero seguro | estrategia L59, nota L6, tests money | DOCUMENTED_ASSUMPTION | bajo habitual, formato F009 |
| UI configurable y cierre | ampliación para prueba manual | conversación, NOTA L6, ESTADO L53-L56, F 106e46b | CLARIFIED (usuario actual) | MEDIUM entrega original F012 |
| Historial errores | 20 respuestas de sesión, clear | F/README.md:L15-L17, page L29-L31 | DOCUMENTED_ASSUMPTION | bajo |
| Frontend independiente y shadcn | alcance Parte 3 más RTL/Vitest, sin shadcn | estrategia basada en enunciado backend, `ENUNCIADO-FRONTEND.md:L13-L27` presente, no aclaración de aplicación | SILENT_ASSUMPTION | HIGH condicional F005/F010 |
| Plazo exacto | no conocido | ESTADO P0 plazo desconocido | NOT_APPLICABLE para código | entrega temporal no verificable |

## 8. Explainability Review

Todos los archivos nuevos/modificados están representados (agrupados únicamente cuando son homólogos). Propósito, responsabilidad, dependencias, decisiones, efectos y riesgos. «Sí» indica que el diseño es técnicamente deducible; no certifica comprensión personal. NEEDS_EXPLANATION identifica una decisión importante insuficientemente justificada o que contradice evidencia. Incluye originales materialmente relevantes.

| Archivo/símbolo | Qué hace | Por qué existe | Requisito asociado | Explicable | Observación |
|---|---|---|---|---|---|
| B `src/application/repository/accountDay.repository.ts:save` | escritura en puerto async | sin persistir fallan pruebas originales; desacopla almacenamiento | R-01 | Sí | alternativa create/update separadas; F004 |
| B `src/infrastructure/repository/inMemoryAccountDay.repository.ts:save/copyOf/keyOf` | Map, snapshot, clave | evita referencia viva, persistencia en memoria | R-01 | NEEDS_EXPLANATION parcial | copia array con entidades readonly, sobrescritura sin control; alternativas por clave/versionado |
| B `openAccountDay.usecase.ts:execute`, `addMovement.usecase.ts:execute` | lee/crea/muta y guarda | corrige tests base sin mover reglas a HTTP | R-01 | Sí secuencial | async sigue puerto, atomicidad F004 |
| B `src/domain/aggregates/accountDay.aggregate.ts:close/assertOpen/calculatedClosing` | diferencia y transición, guard compartido | reutiliza cálculo, valida antes de mutar, no duplicar guard | R-02–04 | NEEDS_EXPLANATION parcial | cierre exacto no garantizado en límite; factory open no fuerza estado |
| B `src/domain/errors/accountDayErrorCodes.ts` | código/mensaje de descuadre | filtro común, reutilización DAY_CLOSED | R-05 | Sí | evita error redundante |
| B `src/application/usecases/closeAccountDay.usecase.ts` | find, Money.of, domain, save, mapper | una sola coordinación, no cálculo en controller | R-04/05 | Sí | mapper común vs objeto nuevo, guardado posterior |
| B `src/infrastructure/presentation/http/v1/closeAccountDay.controller.ts`, `dto/closeAccountDayRequest.dto.ts` | ruta/params/cuerpo y response | 201 REST y validación | R-05 | Sí | POST plural justificado; PATCH también viable; F006 |
| B `src/application/usecases/index.ts`, `src/infrastructure/presentation/http/v1/dto/index.ts` | exports clases nuevas | barrels coherentes | R-05 | Sí | import directo alternativa, sigue convención |
| B `src/infrastructure/modules/accountDays.module.ts` | DI factory y registro | sin registro endpoint no existe, repo compartido | R-05 | Sí | aplicación independiente de Nest |
| B `tests/unit/application/accountDayPersistence.test.ts` | tres claves, save observado | evidencia de aislamiento/escritura | R-01/08 | Sí | no cubre concurrencia |
| B `tests/unit/application/closeAccountDay.usecase.test.ts` | persistir éxito y no guardar rechazo | verifica delegación | R-04/08 | Sí | spy adaptador real memoria |
| B `tests/unit/domain/accountDayClosing.test.ts` | exacto, faltante/excedente, reintento, cero, negativo, moneda | regla central del negocio | R-02–04/08 | Sí | parametrización útil, límite no probado |
| B `tests/unit/infrastructure/closeAccountDay.controller.test.ts` | recorrido AppModule con Supertest | wiring, contrato, relectura | R-05/08 | Sí | prueba real Nest, no mock exclusivo |
| B `docs/domain.md`, `NOTA.md` | modelo y decisiones, IA | entrega explícita | R-09 | Sí parcial | no trata atomicidad/rango |
| B `Money.of/plus/minus`, `Movement.constructor` heredados | cálculo y valores | reutiliza objetos base | R-02/04 | NEEDS_EXPLANATION | bypass factory en operaciones, constructor no valida signo F001/F002 |
| F `package.json`, `pnpm-lock.yaml` | scripts/dependencias reproducibles | React/Vite/TS/RTL/Vitest | R-06/08 | Sí salvo F005 | dependencias dev usadas, ausencia shadcn condicional |
| F `.gitignore`, `.oxlintrc.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` | ignora artefactos, lint, compilación | calidad, proyectos compuestos | R-06/08 | NEEDS_EXPLANATION parcial | strict no explícito y tests excluidos, template F010 |
| F `vite.config.ts` | React plugin, proxy /v1 fijo | conecta API sin CORS adicional | R-06 | Sí | alternativa CORS fuera de alcance |
| F `index.html`, `public/favicon.svg`, `src/main.tsx`, `src/App.tsx` | shell, icono, monta StrictMode/página | entrada, reparación 404 | R-06 y bug posterior | Sí | StrictMode repite efecto dev, cancelación evita stale GET; no probado en suite de página |
| F `src/index.css` | layout, estados, foco, responsividad | interfaz mínima y usable | R-07, ampliación | Sí | visual propia, shadcn condicional |
| F `src/features/movements/accountDay.ts:dayUrl/getDay/post/openDay/closeDay/addMovement` | rutas, contratos, fetch | centralización fuera de React, proxy | R-06, ampliación | Sí | encode path y headers comunes; JSON confiado F010 |
| F `accountDay.ts:ApiError/check/errorMessage` | normaliza error, status/metadata | leer mensajes reales y reusar | R-07, ampliación | Sí parcial | códigos fallback deben distinguirse, F006 |
| F `accountDay.ts:toCents/toBalanceCents/formatMoney` | regex/concatenación, formato locale | dinero centavos sin redondear entrada | R-07 | NEEDS_EXPLANATION parcial | formateo en límite pierde centavo; dos decimales otras monedas F009 |
| F `MovementList.tsx:MovementList/MovementRow` | vista pura, saldos, signo y props | reutiliza fila, no suma local | R-07 | Sí | índice de fila aceptable sin id/estado y append-only |
| F `MovementForm.tsx:submit` | campos, POST, bloqueo, error | registrar y refrescar | R-07 | NEEDS_EXPLANATION parcial | ref inmediato + state razonables, desmontaje rompe bloqueo F008 |
| F `MovementsPage.tsx:ListState/load/afterSave/selectDay/onClosed` | dueño de lectura y contexto, aborta GET, maneja persistencia | UI estados y cuentas configurables | R-06/07, ampliación | NEEDS_EXPLANATION parcial | activeRef, dos fuentes de moneda y lifecycle F008/F009/F010 |
| F `DayManagement.tsx:run/key/open/read/close` | validación UX, coordina dos formularios y busy | pruebas manuales sin curl | ampliación | NEEDS_EXPLANATION parcial | run evita duplicar try/finally; ref local y parte de lógica portable acoplada a React |
| F `ApiErrors.tsx:ErrorMessage/ApiErrors` | presentación reusable y limpiar historial | leer errores | ampliación | Sí | máximo 20 documentado, historial temporal |
| F `tests/money.test.ts`, `tests/MovementsPage.test.tsx` | conversión + componentes con mock/deferred | verifica payload, UX, error/retry | R-07/08, ampliación | Sí | mocks no son E2E, gaps de navegación/límites |
| F `README.md` | arranque, curl y tabs/volatilidad | operación manual | R-06 | Sí | proxy explícito |

### Explanation Check

- **Snapshot y save.** ¿Qué hace? copia al leer/escribir por clave. ¿Por qué existe? persistencia y evitar referencias compartidas (R-01). ¿Sin ella? reaparecen 4 fallos. ¿Elección/alternativa? copia conserva patrón de base, creación condicional o actualización con versión/exclusión local son alternativas. **NEEDS_EXPLANATION**: sobrescritura obsoleta y concurrente probada (F004), nota solo explica volatilidad.
- **Resta para cierre.** ¿Qué hace? diferencia informado − esperado, isZero, expresa signo. ¿Por qué? regla y moneda (R-02/03). ¿Sin ella? desaparece comparación/mensaje. ¿Elección/alternativa? reutilizar Money; comparación exacta luego de asegurar acumulación/diferencia. **NEEDS_EXPLANATION**: of valida rango y operaciones no, produce cierre falso F001.
- **Factories open/read.** ¿Qué hacen? construir agregado nuevo o rehidratar snapshot. ¿Por qué? preservar estado y reconstruir storage. ¿Sin ellas? adapter no rehidrata. ¿Alternativa? fijar OPEN/[] explícitos en open y validar datos coherentes de read. **NEEDS_EXPLANATION**: Pick no excluye campos extra de variable estructural F003.
- **Guard con ref y estado busy.** ¿Qué hace? bloqueo antes de render y feedback disabled. ¿Por qué? evitar doble envío R-07. ¿Sin ref? dos eventos cercanos podrían superar update de estado. ¿Alternativas? propietario estable de operación/identidad o impedir navegación mientras pendiente. **NEEDS_EXPLANATION**: pestañas desmontan guard y conservan POST pendiente F008.
- **Abort GET, activeRef y currency.** ¿Qué hace? descarta GET obsoleto y retorno de otra cuenta, selecciona día. ¿Por qué? cambio de identidad y async. ¿Sin ello? datos ajenos en vista. ¿Alternativa? consulta por identidad y estado coherente único. **NEEDS_EXPLANATION**: fallback de moneda y guard por clave, no por generación F009/F010.
- **ApiError/check.** ¿Qué hace? traduce variantes de JSON a error visible con detalles y metadatos. ¿Por qué? diagnóstico uniforme (R-07). ¿Sin ella? pierde información API. ¿Alternativa? normalizar 422 global y tipo discriminado de respuesta. **NEEDS_EXPLANATION**: fallback sintético no equivale a código de catálogo F006; JSON confiado sin validación.
- **Configuración frontend.** ¿Qué hace? scaffold, compila src/proxy y tests por runner. ¿Por qué? Vite React TS y Vitest/RTL. ¿Sin ello? no opera/compila. ¿Alternativa? strict e inclusión tests, shadcn base si enunciado aparte. **NEEDS_EXPLANATION**: aplicabilidad de F005 y F010.
- **20 registros e índice fila.** ¿Qué hace? límite historial y key para lista plana. ¿Por qué? evitar crecimiento indefinido en sesión, API no entrega ID. ¿Sin ello? memoria crece, warning React sin key. ¿Alternativas? configurable, IDs si se editan filas. Explicable y documentado; no es decisión crítica arbitraria.

La nota registra uso de Codex (`B/NOTA.md:L7`). No hay evidencia de que código de IA sea incomprendido por origen. No se detectó abstracción prematura significativa o dependencia de runtime sin uso inequívoco. No puede certificarse capacidad personal sin entrevista; las decisiones marcadas requieren explicación o cambio según hallazgos.

## Findings

### FINDING-001 — El cierre bancario acepta saldo incorrecto tras pérdida de precisión

- Severity: BLOCKER
- Confidence: HIGH
- Criterion: 1, 2, 4
- Evidence: D-01/D-02. Apertura MAX_SAFE_INTEGER 9007199254740991, abono 2 y cargo 2; saldo exacto 9007199254740991, GET 9007199254740990. Cierre por 9007199254740990 → 201 CLOSED y GET CLOSED. Cada importe individualmente seguro admitido. Suma MAX + 2 produce 9007199254740992 (exacto 9007199254740993).
- File(s): `B/src/domain/value-objects/money.value-object.ts:L11-L31`, `B/src/domain/aggregates/accountDay.aggregate.ts:L56-L62,L80-L89`, `B/src/application/usecases/addMovement.usecase.ts:L32-L39`, `B/src/application/usecases/closeAccountDay.usecase.ts:L26-L28`, `B/tests/unit/domain/money.value-object.test.ts:L4-L33`, `accountDayClosing.test.ts:L13-L55`.
- Symbol(s): Money.of/plus/minus, AccountDay.calculatedClosing/close, AddMovement.execute, CloseAccountDay.execute.
- Why it matters: Viola el requisito central de cierre con igualdad exacta, persistiendo CLOSED con descuadre real. Defecto de Money heredado que afecta directamente la nueva regla.
- Expected behavior: cálculo y diferencia exactos en rango soportado o rechazo previo a persistir cuando no es representable; jamás cerrar con saldo diferente.
- Current behavior: of valida entero seguro, plus/minus usan constructor directo, la suma pierde precisión que no se recupera tras resta. Close compara valor incorrecto.
- Recommended action: definir política de rango, acumulación y diferencia; usar representación/operaciones exactas o rechazo antes de persistir; probar borde, vuelta al rango, fallo sin mutación y cierre por HTTP. Sin infraestructura extra.

### FINDING-002 — El dominio admite un abono negativo y cambia su sentido

- Severity: HIGH
- Confidence: HIGH
- Criterion: 1, 2, 4
- Evidence: D-03, sobre apertura 100, addMovement de CREDIT Money.of(-10,'PEN') tiene éxito y saldo 90, un movimiento. DTO L8–11 expresa "always positive"; Movement admite cero también. Es constructor heredado, nuevo save permite persistirlo cuando se invoca caso de uso directamente sin HTTP.
- File(s): `B/src/domain/entities/movement.entity.ts:L3-L15`, `B/src/domain/aggregates/accountDay.aggregate.ts:L56-L76`, `B/src/infrastructure/presentation/http/v1/dto/addMovementRequest.dto.ts:L8-L11`, `B/src/application/usecases/addMovement.usecase.ts:L32-L39`, `F/src/features/movements/accountDay.ts:L118-L122`.
- Symbol(s): Movement.constructor, AccountDay.addMovement, AddMovementRequestDto.amountInCents.
- Why it matters: El modelo depende de pasar por DTO/UI para conservar sentido del movimiento.
- Expected behavior: importe positivo para movimiento, tipo determina signo; Money admite saldos negativos/cero según regla.
- Current behavior: @Min(1) y toCents validan externamente, Movement no comprueba signo.
- Recommended action: proteger positividad en entidad/agregado con error de catálogo y tests directos negativos/cero, conservar validación de entrada.

### FINDING-003 — La apertura pública puede crear un día cerrado con movimientos incompatibles

- Severity: HIGH
- Confidence: HIGH
- Criterion: 2, 4
- Evidence: D-04. AccountDay.open con entrada más amplia, status CLOSED y movimiento USD sobre apertura PEN produce CLOSED con un movimiento; cálculo lanza CURRENCY_MISMATCH. En TypeScript una variable `AccountDayInput` es asignable a Pick sin cast. `read` acepta snapshots con monedas distintas. Factory original documenta "open and without movements".
- File(s): `B/src/domain/aggregates/accountDay.aggregate.ts:L7-L15,L28-L50,L56-L62`, `B/src/infrastructure/repository/inMemoryAccountDay.repository.ts:L31-L39`, `B/tests/unit/domain/accountDay.aggregate.test.ts:L21-L27,L38-L49`.
- Symbol(s): AccountDayInput, AccountDay.open/read, constructor, calculatedClosing.
- Why it matters: API pública válida permite saltar la transición de cierre y construir agregado con colección incompatible. No se exige bloquear rehidratación CLOSED legítima ni guardar otro saldo redundante.
- Expected behavior: open fuerza OPEN y lista vacía; read valida coherencia de movimientos/moneda y conserva estado legítimo.
- Current behavior: constructor compartido recibe el objeto completo, Pick es restricción estática estructural, read no valida colección.
- Recommended action: crear explícitamente estado inicial y colección vacía, proteger rehidratación, probar entrada estructural extensa y lista incompatible.

### FINDING-004 — Persistencia permite pérdida de escrituras y reversión de cierre en operaciones concurrentes

- Severity: HIGH
- Confidence: HIGH para resultado con casos de uso públicos; MEDIUM para impacto en HTTP actual de proceso único
- Criterion: 1, 2, 4, 7
- Evidence: D-05/D-06/D-07. Dos aperturas con misma clave (100/200) fulfilled, queda 200; dos abonos 10/20 fulfilled, lista `[20]` y saldo 220, esperado 230; cierre por 220 concurrente con nuevo abono 5 ambos fulfilled, estado final OPEN 225. Reproducción real por Promise.all/Promise.allSettled sobre mismo in-memory repository. Estrategia L43 indica no prometer aislamiento concurrente. No se presume carrera HTTP confirmada.
- File(s): `B/src/application/usecases/openAccountDay.usecase.ts:L23-L35`, `addMovement.usecase.ts:L25-L39`, `closeAccountDay.usecase.ts:L20-L28`, `B/src/infrastructure/repository/inMemoryAccountDay.repository.ts:L17-L39`, `B/src/application/repository/accountDay.repository.ts:L4-L8`, `B/NOTA.md:L3-L4`.
- Symbol(s): AccountDayRepository.find/save, InMemoryAccountDayRepository, execute de casos.
- Why it matters: Apertura única, persistencia de alta y cierre definitivo se rompen cuando operaciones válidas se solapan. La base solo leía; nueva escritura reemplaza snapshots obsoletos. No hace falta DB ni sistema distribuido para proteger operaciones locales.
- Expected behavior: garantías de escritura coherentes por identidad que no deshagan un cierre ni pierdan movimientos exitosos; o contrato de invocación explícitamente limitado si el responsable lo acepta.
- Current behavior: cada caso lee copia y después guarda por key sin exclusión/versionado/creación condicional. El adapter síncrono con promesas resueltas puede serializar microtareas en el HTTP actual; no se afirma que sea siempre reproducible por dos requests; caso público sí demostrado.
- Recommended action: exclusión local, operación condicional o versión por clave según diseño; prueba doble apertura/doble alta/cierre contra alta. Si alcance se limita secuencial, aclarar/documentar esa restricción con evaluador y no atribuir garantías inexistentes.

### FINDING-005 — Falta shadcn/ui si aplica el documento frontend independiente

- Severity: HIGH (condicional al alcance del enunciado frontend independiente)
- Confidence: HIGH sobre ausencia, MEDIUM sobre aplicabilidad conjunta
- Criterion: 5, 6, 7
- Evidence: `ENUNCIADO-FRONTEND.md:L13-L25` pide shadcn/ui explícitamente. `F/package.json:L13-L29`, git ls-files y componentes muestran CSS/HTML propios, sin components.json ni componentes visuales identificables de shadcn. La Parte 3 backend solo exige Vite/React/TS.
- File(s): `ENUNCIADO-FRONTEND.md:L13-L25`, `ENUNCIADO-BACKEND.md:L134-L142`, `F/package.json:L13-L29`, `F/src/features/movements/MovementForm.tsx:L61-L95`, `F/src/index.css`, `F/src/features/movements/DayManagement.tsx:L115-L220`.
- Symbol(s): dependencias, componentes visuales React.
- Why it matters: Tecnología explícita si el documento es aplicable; CSS propio no la cumple. No se penaliza al backend por una prueba independiente si no aplica.
- Expected behavior: confirmar enunciados aplicables y cumplir shadcn como base si corresponde.
- Current behavior: React/TS/Vite/Vitest/RTL presentes, shadcn ausente. No verificable aclaración con evaluador.
- Recommended action: resolver aplicabilidad y cumplir si corresponde; sin agregar librerías por inferencia en esta auditoría.

### FINDING-006 — Errores 422 difieren en envelope y lengua de los errores de negocio

- Severity: MEDIUM
- Confidence: HIGH en diferencia; MEDIUM en obligación de envelope uniforme por conflicto de fuentes
- Criterion: 3, 4, 7
- Evidence: D-08 `{message:["closingBalanceInCents must be an integer number"],error:"Unprocessable Entity",statusCode:422}`; D-09 400 `{error:{code:'DAY_NOT_FOUND',message:'El día de la cuenta no existe.',details:[...]}}`. Enunciado L82 afirma misma forma siempre, AGENTS L16-L18 precisa envelope negocio y 422 entrada; L14 exige español. Tests solo status 422. UI asigna fallback `VALIDATION_ERROR`/`HTTP_ERROR` que no proviene necesariamente de catálogo.
- File(s): `B/src/infrastructure/presentation/http/configureApp.ts:L5-L10`, `accountDayError.filter.ts:L6-L15`, `B/tests/unit/infrastructure/closeAccountDay.controller.test.ts:L50-L56`, `F/src/features/movements/accountDay.ts:L53-L73`, `ApiErrors.tsx:L3-L20`.
- Symbol(s): ValidationPipe, AccountDayErrorFilter, check, ApiError.
- Why it matters: status correctos no garantizan formato y mensaje coherentes; cliente requiere interpretar variantes. Es patrón heredado y cierre sigue API existente, no defecto de controlador delgado.
- Expected behavior: contrato 422 acordado, mensajes en español, código real o sintético claramente distinguible; 400 negocio, 422 formato.
- Current behavior: filtro solo negocio; estándar Nest inglés/forma distinta para 422; UI fallback sintético indistinguido.
- Recommended action: aclarar contrato frente a base y enunciado; traducir centralmente si uniforme/español exigidos, probar cuerpo 422 y distinguir códigos locales. Evitar try/catch repetido.

### FINDING-007 — Calendario, identidad y descripción dependen del borde y la semántica no está definida

- Severity: MEDIUM
- Confidence: HIGH aceptación observada, MEDIUM sobre requisito de calendario/descripción
- Criterion: 1, 2, 4, 7
- Evidence: D-10 POST fecha `2026-99-99` → 201. AccountDay.open acepta cualquier strings; Money.of no valida currency no vacía; DTO regex tres letras. Descripción IsNotEmpty/MaxLength HTTP y trim UI (blancos). AGENTS L13 pide YYYY-MM-DD texto; no define calendario válido, catálogo ISO o política espacios. No hay tests de esos bordes.
- File(s): `B/src/infrastructure/presentation/http/v1/dto/openAccountDayRequest.dto.ts:L4-L16`, `accountDayParams.dto.ts:L5-L10`, `addMovementRequest.dto.ts:L13-L19`, `B/src/domain/aggregates/accountDay.aggregate.ts:L28-L40`, `B/src/domain/value-objects/money.value-object.ts:L11-L19`, `B/src/domain/entities/movement.entity.ts:L9-L14`, `F/src/features/movements/MovementForm.tsx:L36-L42`, `DayManagement.tsx:L58-L64`.
- Symbol(s): AccountDay.open, Money.of, Movement, DTOs.
- Why it matters: identidad de día imposible puede persistir por HTTP; llamadas directas no pasan regex. No se debe inventar una regla de calendario o catálogo que el enunciado no define.
- Expected behavior: contrato explícito de forma/validez de identidad, fecha, moneda, descripción; reglas semánticas definidas protegidas en dominio, formato de transporte en DTO.
- Current behavior: regex y string HTTP; fecha imposible acepta, dominio acepta primitivas, UI trim más restrictivo.
- Recommended action: aclarar semántica y alinear validación; si se confirma validez calendario, impedir fecha imposible; pruebas de bordes según decisión. Si solo se exige forma textual, documentarlo.

### FINDING-008 — El bloqueo de envío se pierde al navegar entre pestañas

- Severity: MEDIUM
- Confidence: HIGH sobre lifecycle, MEDIUM sobre reproducción visual (no ejecutada)
- Criterion: 4, 5
- Evidence: MovementForm L22-L27 crea guard/estado por montaje y L38-L46 POST async; MovementsPage L134-L166 y L167-L183 render condicional; nav L106-L128 habilitada. Con red lenta enviar, navegar a Gestión y volver desmonta/recrea formulario, submitting=false aunque POST anterior siga. Volver a introducir y enviar permite otro POST. DayManagement L35-L56 lock local similar. Test L58-L99 doble clic solo dentro del mismo montaje. Guard afterSave por URL no protege envío de misma clave/generación.
- File(s): `F/src/features/movements/MovementForm.tsx:L22-L57,L61-L62`, `MovementsPage.tsx:L61-L69,L106-L128,L134-L183`, `DayManagement.tsx:L35-L56,L66-L108`, `F/tests/MovementsPage.test.tsx:L58-L99`.
- Symbol(s): submit/submitting/sending/tab/run/pending/afterSave.
- Why it matters: navegación de ampliación puede permitir registrar dos movimientos por una intención, perder campos/error tardío. No se afirma que dos movimientos intencionales iguales sean inválidos ni se exige idempotencia de red no solicitada.
- Expected behavior: mantener control de operación durante navegación o impedir cambio de contexto mientras mutación pendiente; feedback y retry sin duplicado.
- Current behavior: guard solo local al montaje; otro montaje deja nueva solicitud mientras anterior pendiente. Error puede entrar historial global, pero pierde estado local.
- Recommended action: propietario estable por operación/identidad o limitar navegación durante mutación; probar resultado tardío, navegación y reenvío.

### FINDING-009 — Precisión de salida monetaria y moneda durante carga no se conservan

- Severity: MEDIUM
- Confidence: HIGH para precisión D-11, MEDIUM para secuencia UI estática
- Criterion: 4, 5, 7
- Evidence: formatMoney(MAX_SAFE_INTEGER) devuelve S/ 90,071,992,547,409.90 en lugar de .91 por dividir cents/100. `selectDay` guarda selectedCurrency L71-L75; GET success solo actualiza state L38-L43; form usa moneda día cuando ready y selección durante loading L160. Leer día PEN con campo moneda USD (GET no envía currency), ready muestra PEN; refrescar (loading) deja form activo con USD y POST podría rechazarse por moneda. Gestión permite 3 letras, formato siempre dos decimales.
- File(s): `F/src/features/movements/accountDay.ts:L123-L140`, `MovementsPage.tsx:L24-L27,L38-L43,L56-L60,L71-L83,L157-L163`, `DayManagement.tsx:L27-L32,L82-L91,L204-L213`, `F/tests/money.test.ts:L5-L28`.
- Symbol(s): formatMoney, currency, selectDay, MovementForm.
- Why it matters: la presentación puede mostrar centavo equivocado dentro de rango aceptado o unidad equivocada al capturar durante refresh. No es el mismo fallo que cierre backend incorrecto F001.
- Expected behavior: presentación exacta en rango admitido o límite documentado/rechazado; moneda estable por identidad, bloquear captura si desconocida; definir otros códigos si permanece ampliación.
- Current behavior: input exacto textual, output floating point; fallback moneda draft en estado no ready.
- Recommended action: formato a partir de partes enteras/fraccionales exactas o representación alineada con dominio; conservar moneda real por día, probar reload y distinta moneda; no agregar FX.

### FINDING-010 — Typecheck y separación frontend tienen límites de alcance

- Severity: MEDIUM
- Confidence: HIGH código/config; MEDIUM sobre enunciado aparte
- Criterion: 4, 5, 8
- Evidence: `tsconfig.app.json:L2-L25` no fija strict, incluye solo src; node L22 solo config Vite; tests Vitest transpilan y ejecutan pero fuera del typecheck declarado. `response.json()` en accountDay L59-L70,L75-L82,L107-L116 no valida esquema real. Cliente/parse/formato desacoplados, `DayManagement.run/open/read/close` L38-L108 y page.load/selectDay/onClosed L33-L90 mezclan flujo de aplicación con hooks. `ENUNCIADO-FRONTEND.md:L23-L25` exige separación donde no depende del framework; Parte 3 pide separar componentes presentacionales, razonablemente cumplido.
- File(s): `F/tsconfig.app.json:L2-L25`, `tsconfig.node.json:L2-L22`, `package.json:L6-L11`, `src/features/movements/accountDay.ts:L53-L116`, `DayManagement.tsx:L38-L108`, `MovementsPage.tsx:L33-L94`.
- Symbol(s): getDay/check, run/open/close, load/selectDay, tsconfig.
- Why it matters: build verde no comprueba tipos de tests o JSON externo; límites de portabilidad de flujo. No se exige perfección ni librerías extras.
- Expected behavior: contratos/tipos claros, si documento FE aplica separar lógica portable y especificar confianza en respuesta.
- Current behavior: typecheck GREEN en sus entradas, tests GREEN mediante runner; respuesta confiada, parte de coordinación en React.
- Recommended action: aclarar aplicabilidad, reforzar typecheck donde necesario y extraer solo flujo útil fuera del framework; documentar manejo payload inválido si relevante. No inventar requisito de esquema externo.

### FINDING-011 — Colección readonly estática expone referencia mutable en runtime

- Severity: LOW (heredado, TypeScript convencional protege)
- Confidence: HIGH en código, MEDIUM en impacto real
- Criterion: 2, 8
- Evidence: movements getter devuelve `_movements`; readonly bloquea push en TS pero JS/cast puede mutar directamente lista incluso CLOSED. Constructor copia array y repo copia al abrir/guardar, así que mutar una copia obtenida no cambia automáticamente array almacenado. Sin caller actual indebido identificado.
- File(s): `B/src/domain/aggregates/accountDay.aggregate.ts:L25-L33,L48-L50,L69-L98`, `B/src/infrastructure/repository/inMemoryAccountDay.repository.ts:L31-L38`.
- Symbol(s): movements getter/copyOf.
- Why it matters: AGENTS indica cambios solo por métodos, protección runtime más débil; distinto de uso TS válido F003.
- Expected behavior: encapsulación apropiada a clientes soportados; si JS es público, no exponer mutación fuera de métodos.
- Current behavior: protección tipo estático, no defensiva runtime.
- Recommended action: considerar copia readonly defensiva/documentar frontera TS y probar aislamiento si se exige; no introducir deep freeze general sin motivación.

### FINDING-012 — Ampliación manual autorizada, alcance de la entrega original sin confirmar

- Severity: MEDIUM
- Confidence: HIGH diferencia y autorización usuario, MEDIUM aceptación evaluador
- Criterion: 6, 7
- Evidence: `ENUNCIADO-BACKEND.md:L134-L142` cuenta/fecha fijas, apertura curl, lista/alta; Estrategia L23 excluía pantalla cierre. F 106e46b abre/consulta/cierra/configura/historial; B 588dde1 nota. NOTA L6, ESTADO L53-L56 y petición de usuario acreditan que extras fueron solicitados posteriormente. No hay aceptación del evaluador disponible.
- File(s): `ENUNCIADO-BACKEND.md:L30-L35,L134-L142,L162-L171`, `B/AGENTS.md:L24`, `B/NOTA.md:L6`, `F/README.md`, `F/src/features/movements/DayManagement.tsx`, `ApiErrors.tsx`, Git `ecc875a..HEAD`.
- Symbol(s): DayManagement, ApiErrors, DayKey, navegación.
- Why it matters: ampliación legítima para manual pero puede penalizar si se presenta como respuesta original de alcance estricto. Aumentó coordinación que F008/F009 evalúan.
- Expected behavior: definir revisión de entrega y extras aceptados con el evaluador, preservar trabajo hasta decisión.
- Current behavior: HEAD incluye ampliación documentada/autorizada por usuario; historial la separa.
- Recommended action: aclarar alcance de entrega, seleccionar revisión coherente preservando trabajo manual y fixes esenciales si corresponde. No borrar funcionalidad ni reescribir Git durante auditoría.

## Unverified Items

- Aplicabilidad conjunta de ENUNCIADO-FRONTEND frente a Parte 3 backend y aceptación de ampliación manual por evaluador. Falta shadcn demostrado; condición de evaluación no verificada.
- Capacidad personal del candidato de explicar código y regla en vivo. Evidencia técnica/nota disponible, entrevista no realizada.
- Aceptación externa de política de moneda/calendario/422, concurrencia y límites. Enunciado/nota no sustituyen respuesta del evaluador.
- E2E automática actual de UI contra backend/browser, lector de pantalla y contraste WCAG: suites mockean fetch; ESTADO reporta recorridos históricos Chrome previos a ampliación/fix; no se ejecutó navegador en esta revisión para evitar interferir con manual del usuario.
- F008/F009 secuencia de pestañas y moneda durante refresh se infieren de lifecycle/props, no se reprodujeron visualmente. F001–004, F006/F007 fecha y F009 formato sí se ejecutaron mediante sondas.
- Concurrencia por HTTP independiente en proceso único no validada; concurrencia pública de aplicación sí demostrada. Comportamiento de futura DB no evaluado.
- Instalación congelada en clones de HEAD actuales no repetida: dependencias existentes y prohibición de cambios; ESTADO L47-L51 documenta clones de commits anteriores. Checks actuales GREEN.
- Medida física de NOTA.md media página depende del render; siete líneas de Markdown concisas, no se imprimió. No se verificó publicación, recepción externa o vencimiento. No hay credenciales/servicios externos necesarios para el diagnóstico local.
- Cuando falta una prueba y hay una sonda que confirma el defecto, se indica FAIL. Cuando falta criterio o medición se indica condicional/no verificable.

## Required Fixes

Ordenados por severidad, únicamente necesarios o condicionados a aclaración de alcance. No se ejecutaron en esta revisión.

1. **BLOCKER — F001:** garantizar exactitud de centavos en acumulación, comparación y diferencia dentro del rango que el API acepta; rechazar antes de guardar si el rango no se soporta; cubrir cierre incorrecto, límites y ausencia de mutación.
2. **HIGH — F002:** proteger positividad del movimiento en dominio, mantener validación HTTP, pruebas directas de negativo/cero.
3. **HIGH — F003:** factory open fuerza OPEN y vacío; validar coherencia de rehidratación y colección según lo exigido, proteger moneda/estado; tests de input estructural y rehidratación.
4. **HIGH — F004:** impedir escrituras obsoletas/doble apertura, pérdida de alta y reversión de cierre con operaciones concurrentes locales; si responsable acepta invocación secuencial restringida, especificarlo. Pruebas de escenarios D-05–07.
5. **HIGH condicional — F005:** confirmar aplicabilidad del documento frontend independiente y, si corresponde, cumplir shadcn/ui.
6. **MEDIUM — F006:** acordar envelope/idioma 422 y mantener contrato verificado, distinguir código de negocio de fallback sintético; prueba cuerpo de error.
7. **MEDIUM — F007:** definir fecha válida vs texto, alcance semántico de moneda/descripción; alinear validadores/invariantes que se confirmen, cubrir bordes. No inventar catálogo.
8. **MEDIUM — F008:** si ampliación sigue, conservar control de mutaciones durante navegación y feedback; verificar respuesta tardía y doble envío en pestañas.
9. **MEDIUM — F009:** formato monetario exacto dentro del rango y moneda estable del día durante carga; tests de límites/refresco.
10. **MEDIUM condicional — F010/F012:** confirmar enunciado FE y alcance de entrega original vs manual; si aplica independencia, separar lógica portable y verificar tipos de tests. Decidir entrega sin reescribir el trabajo.

## Optional Improvements

- F011: copiar/freeze superficial del getter de movimientos si se requiere protección JS runtime y test de aislamiento; readonly ya protege TS habitual. F003 permanece esencial.
- Mayor validación de forma de respuesta frontend y typecheck strict de tests si se considera pertinente; no agregar librería de esquema por rutina. Si el enunciado FE independiente aplica, revisar como requisito F010.
- Tests de limpiar historial, errores sintéticos y stale GET; auditoría de accesibilidad semántica si requerida. No se exige framework E2E nuevo ni cobertura porcentaje.
- Si se necesitan ediciones/reordenamiento, evaluar clave estable en filas/fuente de IDs. Si se requiere moneda distinta de PEN, definir reglas de unidades (no FX por defecto).
- Corregir cuando se autorice documentación heredada: comentario ESLint apunta a `docs/architecture.md` no existente y número de regla desalineado (`B/eslint.config.mjs:L4-L20`), Open indica «decides nothing» aunque consulta existencia (`B/src/application/usecases/openAccountDay.usecase.ts:L10-L28`). Sin impacto funcional por sí solos.

## Final Checklist

- [ ] Failed — Reglas de negocio correctamente ubicadas. Positividad solo DTO/UI y unicidad no garantizada F002/F004.
- [ ] Failed — Invariantes protegidas por el modelo. F001–004.
- [x] Verified — Controladores limitados a responsabilidades HTTP.
- [ ] Failed — Contratos HTTP consistentes. Status correctos, 422 envelope/idioma difieren del texto anunciado F006.
- [ ] Failed — Comportamientos importantes probados. Gaps críticos reproducidos pese a cobertura normal.
- [x] Verified — Test suite en verde 29 B, 8 F, repetición autorizada del comando Jest.
- [x] Verified — Typecheck en verde para entradas configuradas; tests F no incluidos.
- [x] Verified — Lint en verde.
- [x] Verified — Build en verde.
- [ ] Failed — Estados de UI correctamente modelados en ampliación; lista discriminada buena, lifecycle/moneda F008/F009.
- [x] Verified — Componentes razonablemente reutilizables, con condición separada de F010 para otro enunciado.
- [?] Unable to verify — Sin cambios fuera de alcance injustificados para evaluador; extras autorizados por usuario, aceptación final y FE aparte pendientes.
- [ ] Failed — Ambigüedades aclaradas o documentadas por completo; precisión, calendario, 422 y segundo documento sin resolución suficiente.
- [?] Unable to verify — Código entregado explicable por cada persona que lo entrega; la revisión identifica decisiones NEEDS_EXPLANATION, entrevista no realizada.
- [ ] Failed — No existen decisiones críticas sin justificación; política de rango y garantía de persistencia pendientes.

**Cierre:** no se han aplicado fixes ni agregado tests. Los checks GREEN son evidencia de ejecución de las suites existentes, no aprobación global. Los hallazgos de integridad impiden aprobar los HEAD auditados.
