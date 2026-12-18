# Estado de implementación Alicorp

## P0 — Diagnóstico

- Backend real: `account-management-backend/`. Frontend previsto: `movimientos-ui/`.
- Base original importada en Git: `0070f3c` (`chore: import original account management project`), 49 archivos.
- Node v24.19.0, pnpm 12.30.1, Git 2.54.0.windows.1.
- Plazo de entrega: desconocido.
- Reglas: dependencias hacia el dominio; dinero en centavos enteros; fecha textual; errores de negocio 400, validación 422; REST versionado; pruebas originales intactas; commits convencionales.
- El adaptador devuelve copias de AccountDay y guarda por cuenta y fecha. El puerto solo tiene find; OpenAccountDay y AddMovement no escriben.
- AccountDay ya rechaza movimientos de días cerrados mediante DAY_CLOSED. Money admite saldos negativos y verifica moneda en operaciones.
- A01 parcial: pendiente instalar y reproducir los cuatro fallos originales. `pnpm install --frozen-lockfile` falló por acceso al lock del almacén pnpm (os error 5); solicitada ejecución autorizada.
- Próximo paso: verificar P0, P1 persistencia, P2 dominio, P3 HTTP, P4 UI, P5 integración, P6 entrega.

## P0 verificado
- Instalación congelada completada, lockfile intacto. `pnpm test:unit --runInBand`: 4 fallos exactos esperados, 17 éxitos; árbol limpio. A01 verificado.

## P1 verificado — b7036b8
- `save` almacena copia por cuenta/fecha. Apertura y movimiento invocan escritura después de éxito; tests de aislamiento, duplicidad y rechazo sin escritura.
- Suite 22/22, lint y build correctos. A02–A04 unitarios verificados.

## P2 verificado — 1bbc5d5
- AccountDay.close reutiliza Money.minus y calculatedClosing; diferencia informado menos calculado, faltante/excedente absoluto en centavos. DAY_CLOSED reutilizado; admite cero y negativos.
- Test previo falla por ausencia de close; posterior 27/27, lint y build correctos. A05–A07 y A10 dominio verificados.

## P3 verificado — f363984
- POST `/v1/account-days/:accountNumber/:date/closures` con `closingBalanceInCents`, `currency`; 201 con día actualizado. `CLOSING_BALANCE_MISMATCH` 400 con details string[]. Validación 422 conserva formato Nest original (distinto de errores de negocio).
- 29/29 pruebas, lint y build correctos. Supertest con AppModule comprueba registro y recorrido completo. HTTP real GET inexistente 400, apertura 201, fracción 422, faltante 400, GET OPEN, cierre 201, GET CLOSED. Proceso propio detenido. A05–A10 verificados.

## P4 en curso
- Proyecto independiente creado con Vite React TS, proxy, vista, formulario, lista y conversión decimal. Pendientes instalación, build y recorrido visual.

## P4 verificado — ecc875a
- UI independiente, Vite proxy relativo /v1, funcionalidades separadas por movimientos, componentes por props. Conversión decimal, campos preservados al fallar, bloqueo de envío y GET cancelable.
- `pnpm build`, `pnpm lint`, `pnpm test`: 7/7 pruebas Vitest/React Testing Library. Carga y envío lentos mediante promesas controladas, doble clic, error de refresco, reintento GET, moneda y cantidades 0,01/1.2/1.005 cubiertas automáticamente. No se aplicó throttling de red en DevTools; se verificaron estados con pruebas de componentes.
- Chrome contra API real: error previo a abrir, vacío tras 201, abono S/250, lista recargada S/1,250, día cerrado S/1,150 y rechazo de cargo S/0,01 con campos conservados. A11–A13 verificados mediante navegador y pruebas.

## P5 verificado
- Backend original intacto en tests (solo 4 archivos añadidos); scripts y lockfile originales intactos. Backend lint/build y 29/29 pruebas; frontend build/lint y 7/7 pruebas.
- Recorrido real en instancia vacía propia, puerto 3000, UI puerto 5174 (5173 ocupado): GET 400 DAY_NOT_FOUND, POST apertura 201, duplicado 400 DAY_ALREADY_EXISTS, alta CREDIT 25000 desde Chrome comprobada por GET 125000, alta DEBIT 10000 por curl, GET OPEN 115000 con 2 movimientos. Cierre 1.5 → 422, 114000 → 400 faltante 1000, 116000 → 400 excedente 1000; GET tras cada intento OPEN sin cambios. 115000 → 201 CLOSED, repetición → 400 DAY_CLOSED, GET CLOSED; alta desde Chrome rechazada con mensaje real y GET final CLOSED, 2 movimientos, 115000. A02–A09, A11–A13 contrastados.

## P6 en curso — backend b76cca7, frontend ecc875a
- NOTA.md creada en backend. Dos repositorios con historial convencional, originales intactos y árboles limpios. A14 verificado; A15–A16 pendientes de resultados de clones temporales.
- Clones en directorio temporal `alicorp-verification-f0d300fe42bf4bf6ac14796451e6f535`, instalación congelada y verificación en ejecución.
- La entrega local son ambos repositorios existentes en la carpeta común, sin publicación.

## P6 verificado
- Clones temporales con HEAD exactos backend `b76cca75cf167840ed7fc25560e394a170b1ec08` y frontend `ecc875a196d477bb4fe6065f57edcccd50aa2f21`.
- Instalación `pnpm install --frozen-lockfile` exit 0 en ambos; backend lint/build/test:unit exit 0 (29/29); frontend build/test/lint exit 0 (7/7). `git fsck` exit 0, `git status --short` vacío en ambos clones.

## Revisión de hallazgos — 2026-12-18
- Corregidos los hallazgos FINDING-001…011: precisión/invariantes monetarias, concurrencia del repositorio en memoria, validación de dominio, envelope HTTP, ciclo de vida UI, formateo, typecheck y shadcn/ui. FINDING-012 permanece como observación de aceptación externa; la vista base queda en `/` y las herramientas manuales en `/?manual=1`.
- Re-verificación: backend 44/44 pruebas, lint, typecheck y build GREEN; frontend 14/14 pruebas, lint, typecheck y build GREEN. El primer `pnpm test:unit` dentro del sandbox falló al crear workers (`spawn EPERM`); se repitió fuera del sandbox y completó 14 suites en verde.
- Smoke HTTP exitoso contra el backend aislado en 3001 con cuenta sintética: abrir 201, abono 201, descuadre 400 sin mutación, cierre exacto 201 y lectura final CLOSED. La instancia 3000/datos preexistentes no se tocó.
- El host de automatización del navegador no permitió ver el árbol UI; no se afirma recorrido visual. Vite aislado sigue disponible en 5175 apuntando a API 3001; conservar los procesos 3000/5174.
- Resultado y matriz de los doce hallazgos: `TECHNICAL_REVIEW_RECHECK.md`. Aceptación externa de los enunciados/alcance y futura garantía transaccional de otra base de datos siguen por confirmar.
- A15–A16 verificados. El postinstall original de Nest muestra aviso/assert de libuv en Windows, instalación exit 0 y pruebas completas exitosas. No se cambiaron dependencias del backend.
- Procesos propios de verificación detenidos. Entrega local: `account-management-backend/` y `movimientos-ui/`, cada uno con `.git`. No se publicaron ni enviaron archivos. Revisar NOTA.md y practicar la explicación antes de entregar.

## Ampliación posterior solicitada por el usuario
- Frontend 106e46b: pestañas Movimientos, Gestión del día y Errores API. Apertura/lectura por cuenta y fecha configurables, cierre con moneda y saldo informado; historial de últimas 20 respuestas de error. Se conservan los endpoints del backend.
- `pnpm build`, `pnpm test` (8/8), `pnpm lint` exit 0. Prueba de componentes cubre apertura de cuenta distinta, GET, descuadre, cierre exitoso e historial. Servidores activos en 3000 y 5174; proxy responde HTTP 400 DAY_NOT_FOUND para el día aún no creado. Se dejó la memoria intacta para pruebas del usuario.
- Backend 588dde1: NOTA.md actualizada para reflejar ampliación. Árboles Git limpios.
