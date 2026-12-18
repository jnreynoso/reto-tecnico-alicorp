# Alicorp · Cadena de prompts para Codex

Prepara una carpeta de trabajo con el adjunto renombrado ENUNCIADO.md y la base original en account-management/. Abre esa carpeta con acceso a ambos proyectos. No inicialices Git en la carpeta común. Copia un bloque completo por sesión, en orden. Conserva ESTADO.md junto a ambos repositorios entre sesiones. Si se interrumpe un paso, repite su bloque. Los identificadores permiten cruzar resultados con la matriz de la estrategia.

## P0 · Diagnóstico y base

```text
Responsable de diagnóstico. Establece la línea base sin implementar funcionalidades.

Trabaja desde la carpeta común. B = account-management y F = movimientos-ui, repositorios Git independientes. Lee primero B/AGENTS.md y las instrucciones aplicables al directorio objetivo, luego ENUNCIADO.md, B/docs/domain.md, scripts y ESTADO.md externo si existe. Las reglas del proyecto prevalecen sobre mis sugerencias. No dependas del chat anterior.

Necesitas la entrega original. Después de AGENTS.md lee ENUNCIADO.md, docs/domain.md, todo src/, las pruebas, package.json, lockfile y configuración. Localiza Money, AccountDay, los tres casos, controladores, puerto, adaptador, catálogo, filtro y módulo. Identifica reglas de URL y respuesta. Comprueba node --version, pnpm --version y git --version. Node debe ser ≥20 y compatible con engines. Comprueba con git rev-parse --show-toplevel si existe Git antes de inicializar. En base virgen haz git init en backend y primer commit chore: import original account management project antes de instalar. Conserva cualquier historia previa y pide decisión si impide acreditar el original. No incluyas secretos ni alteres la base. Si ya se hizo P0, recupera la evidencia y evita repetir la importación.

Ejecuta pnpm install y pnpm test:unit en la base. Espera exactamente estos cuatro fallos por persistencia: stores the day with its opening balance, answers 201 and keeps the day, saves the movement in the day of the account, answers 201 and keeps the movement. Distingue problemas de entorno. Si difieren, diagnostica sin tocar código y solicita la base correcta si no se explica. Verifica git show --stat HEAD y estado tras instalar. Crea ESTADO.md externo con SHA base, versiones, rutas, reglas, pruebas, plazo si se conoce y plan P1 persistir, P2 dominio, P3 HTTP, P4 UI, P5 integración, P6 entrega. Registra A01. No edites README ni AGENTS.md.

Limítate a esta fase. No debilites ni cambies pruebas recibidas, no agregues infraestructura ajena, no publiques ni reescribas historia. Si corresponde commit local, selecciona solo rutas propias, revisa git diff --cached y git diff --cached --check, usa Conventional Commits. Preserva cambios ajenos. Si falta un insumo esencial, hay conflicto de negocio, secreto, permiso insuficiente o riesgo de pérdida, agota opciones seguras y solicita la mínima intervención con evidencia. Ante un fallo corregible dentro de alcance, corrige y repite. No avances con comprobaciones obligatorias pendientes.

Actualiza ESTADO.md fuera de B y F con fase, SHA, archivos, decisiones, comandos, resultados observados por ID, pendientes y próxima acción. Si se agota el contexto, registra avance parcial y prueba por repetir. Responde con estado verificado o bloqueado, resumen del diff, pruebas y riesgos. No inicies la fase siguiente.
```

## P1 · Persistencia

```text
Desarrollador backend. Completa exclusivamente la persistencia de apertura y movimientos tras P0.

Trabaja desde la carpeta común. B = account-management y F = movimientos-ui, repositorios Git independientes. Lee primero B/AGENTS.md y las instrucciones aplicables al directorio objetivo, luego ENUNCIADO.md, B/docs/domain.md, scripts y ESTADO.md externo si existe. Las reglas del proyecto prevalecen sobre mis sugerencias. Comprueba P0 y sus evidencias antes de avanzar. En cada repo existente contrasta git status --short, git log -3 --oneline, git diff y git diff --cached con los SHA anotados. Si falta estado, reconstruye desde Git y repite verificaciones necesarias. Retoma cambios propios sin duplicarlos. No dependas del chat anterior.

Consulta puerto y adaptador de find, OpenAccountDay, AddMovement, GetAccountDay, sus pruebas y dobles. Conserva la identidad por cuenta y fecha. Añade la mínima operación de escritura compatible, preferentemente save del agregado. Invócala tras abrir y tras agregar con éxito. Respeta asincronía y mutabilidad reales. Sin base de datos, cambios HTTP ni cierre. Verifica que no se escriba al fallar. Agrega pruebas nuevas de aislamiento y escritura explícita si la memoria comparte referencias.

Ejecuta pnpm test:unit y pnpm build. Exige suite verde incluyendo los cuatro nombres de P0. Comprueba persistencia de 100000 más CREDIT 25000, duplicado sin reemplazo y separación de claves. Revisa git diff respecto de la base para descartar modificaciones a pruebas originales. Registra A02–A04 y semántica de almacenamiento en ESTADO.md, dejando evidencia HTTP pendiente para P5. Commit sugerido fix: persist account days and movements. Si el puerto exige romper consumidores externos, eleva el conflicto.

Limítate a esta fase. No debilites ni cambies pruebas recibidas, no agregues infraestructura ajena, no publiques ni reescribas historia. Si corresponde commit local, selecciona solo rutas propias, revisa git diff --cached y git diff --cached --check, usa Conventional Commits. Preserva cambios ajenos. Si falta un insumo esencial, hay conflicto de negocio, secreto, permiso insuficiente o riesgo de pérdida, agota opciones seguras y solicita la mínima intervención con evidencia. Ante un fallo corregible dentro de alcance, corrige y repite. No avances con comprobaciones obligatorias pendientes.

Actualiza ESTADO.md fuera de B y F con fase, SHA, archivos, decisiones, comandos, resultados observados por ID, pendientes y próxima acción. Si se agota el contexto, registra avance parcial y prueba por repetir. Responde con estado verificado o bloqueado, resumen del diff, pruebas y riesgos. No inicies la fase siguiente.
```

## P2 · Invariantes del cierre

```text
Especialista de dominio. Implementa y prueba la transición del día después de P1.

Trabaja desde la carpeta común. B = account-management y F = movimientos-ui, repositorios Git independientes. Lee primero B/AGENTS.md y las instrucciones aplicables al directorio objetivo, luego ENUNCIADO.md, B/docs/domain.md, scripts y ESTADO.md externo si existe. Las reglas del proyecto prevalecen sobre mis sugerencias. Comprueba P1 y sus evidencias antes de avanzar. En cada repo existente contrasta git status --short, git log -3 --oneline, git diff y git diff --cached con los SHA anotados. Si falta estado, reconstruye desde Git y repite verificaciones necesarias. Retoma cambios propios sin duplicarlos. No dependas del chat anterior.

Lee AccountDay, Money, Movement, calculatedClosing, estados, pruebas de dominio y convenciones de errores. Escribe primero casos nuevos que fallen por la regla faltante. Implementa dentro del agregado el cierre con dinero de igual moneda y saldo exacto. Usa el cálculo existente. Antes de mutar, rechaza día cerrado o descuadre. Protege también la operación de agregar movimiento. Usa errores de dominio conforme al proyecto. Si el catálogo es obligatorio para compilar, registra entradas ahora. Sin DTO, ruta ni persistencia nueva.

Ejecuta pnpm test:unit antes y después del cambio y pnpm build al terminar. Con 100000, CREDIT 25000 y DEBIT 10000 exige 115000. Informa faltante 1000 con 114000 y excedente 1000 con 116000. Comprueba OPEN, saldo y lista intactos tras rechazo, posterior cierre válido, segundo cierre y movimiento rechazados sin mutación. Prueba día sin movimientos y moneda según Money. No inventes restricciones de signo. Actualiza docs/domain.md con invariantes y ESTADO.md con A05–A07 y A10 parciales. Commit feat: enforce account day closing rules. Si Money exige una regla incompatible, presenta el caso mínimo.

Limítate a esta fase. No debilites ni cambies pruebas recibidas, no agregues infraestructura ajena, no publiques ni reescribas historia. Si corresponde commit local, selecciona solo rutas propias, revisa git diff --cached y git diff --cached --check, usa Conventional Commits. Preserva cambios ajenos. Si falta un insumo esencial, hay conflicto de negocio, secreto, permiso insuficiente o riesgo de pérdida, agota opciones seguras y solicita la mínima intervención con evidencia. Ante un fallo corregible dentro de alcance, corrige y repite. No avances con comprobaciones obligatorias pendientes.

Actualiza ESTADO.md fuera de B y F con fase, SHA, archivos, decisiones, comandos, resultados observados por ID, pendientes y próxima acción. Si se agota el contexto, registra avance parcial y prueba por repetir. Responde con estado verificado o bloqueado, resumen del diff, pruebas y riesgos. No inicies la fase siguiente.
```

## P3 · Caso de uso y API

```text
Desarrollador NestJS. Expón el cierre persistido después de P2.

Trabaja desde la carpeta común. B = account-management y F = movimientos-ui, repositorios Git independientes. Lee primero B/AGENTS.md y las instrucciones aplicables al directorio objetivo, luego ENUNCIADO.md, B/docs/domain.md, scripts y ESTADO.md externo si existe. Las reglas del proyecto prevalecen sobre mis sugerencias. Comprueba P2 y sus evidencias antes de avanzar. En cada repo existente contrasta git status --short, git log -3 --oneline, git diff y git diff --cached con los SHA anotados. Si falta estado, reconstruye desde Git y repite verificaciones necesarias. Retoma cambios propios sin duplicarlos. No dependas del chat anterior.

Lee AddMovement y su controlador, DTO, módulo, mapper de GetAccountDay, catálogo, filtros, validación global, puerto y tests análogos. Implementa CloseAccountDay junto al caso de movimientos. Busca, delega y guarda solo tras éxito. Usa DAY_NOT_FOUND y completa catálogo sin duplicar códigos. El controlador solo valida y traduce. Registra dependencias y ruta. Considera POST /v1/account-days/:accountNumber/:date/closures con closingBalanceInCents entero y currency, 201 con el día actualizado. Adapta a AGENTS.md y deja el contrato efectivo en ESTADO.md. Mantén error.code, message y details como en la API. No implementes pantalla ni otro endpoint.

Añade pruebas de caso de uso con escritura observada y del controlador incluyendo éxito y errores. Ejecuta pnpm test:unit, pnpm lint, pnpm build y pnpm start en proceso local propio. Abre con los datos del enunciado. Comprueba por HTTP cuerpo fraccionario 422, día inexistente 400, descuadre 400 con diferencia, cierre correcto y GET CLOSED. Detén solo el proceso propio. Actualiza docs/domain.md, catálogo y evidencia A05–A10. Commit feat: expose account day closing endpoint. Si el contrato local impide mostrar la diferencia, consulta antes de cambiar el formato común.

Limítate a esta fase. No debilites ni cambies pruebas recibidas, no agregues infraestructura ajena, no publiques ni reescribas historia. Si corresponde commit local, selecciona solo rutas propias, revisa git diff --cached y git diff --cached --check, usa Conventional Commits. Preserva cambios ajenos. Si falta un insumo esencial, hay conflicto de negocio, secreto, permiso insuficiente o riesgo de pérdida, agota opciones seguras y solicita la mínima intervención con evidencia. Ante un fallo corregible dentro de alcance, corrige y repite. No avances con comprobaciones obligatorias pendientes.

Actualiza ESTADO.md fuera de B y F con fase, SHA, archivos, decisiones, comandos, resultados observados por ID, pendientes y próxima acción. Si se agota el contexto, registra avance parcial y prueba por repetir. Responde con estado verificado o bloqueado, resumen del diff, pruebas y riesgos. No inicies la fase siguiente.
```

## P4 · Pantalla independiente

```text
Desarrollador React. Construye la pantalla del reto tras P3 usando solo apertura externa, lectura y alta de movimientos.

Trabaja desde la carpeta común. B = account-management y F = movimientos-ui, repositorios Git independientes. Lee primero B/AGENTS.md y las instrucciones aplicables al directorio objetivo, luego ENUNCIADO.md, B/docs/domain.md, scripts y ESTADO.md externo si existe. Las reglas del proyecto prevalecen sobre mis sugerencias. Comprueba P3 y sus evidencias antes de avanzar. En cada repo existente contrasta git status --short, git log -3 --oneline, git diff y git diff --cached con los SHA anotados. Si falta estado, reconstruye desde Git y repite verificaciones necesarias. Retoma cambios propios sin duplicarlos. No dependas del chat anterior.

Consulta DTO y respuestas de apertura, lectura y alta, filtro y scripts backend. Si movimientos-ui no existe, crea un proyecto hermano Vite React TypeScript con pnpm create vite movimientos-ui --template react-ts y git init dentro de esa carpeta. Si existe, inspecciónalo y retoma sin sobrescribir. Comprueba compatibilidad de Node y conserva lockfile. Elimina contenido demo. Configura proxy /v1 a http://localhost:3000. Usa cuenta 104020010 y fecha 2026-11-16. Separa vista con carga, error, vacío y datos, lista y filas por props, formulario con tipo, monto y descripción. Muestra envío, evita doble clic, conserva datos en error y muestra mensaje real. Tras 201 recarga, distingue fallo posterior de lectura. Convierte texto decimal de soles a centavos enteros seguros sin redondear, PEN. Sin apertura o cierre en UI ni cambios al backend.

Backend local propio con pnpm build && pnpm start. UI con pnpm install, pnpm build y pnpm dev. En navegador comprueba error antes de abrir, carga con red lenta, apertura por curl según enunciado, vacío y envío lento. Verifica en red 0,01 → 1, 1.2 → 120 y rechazo de 1.005. Prueba doble clic, error real de alta sobre día cerrado por API y fallo de refresco sin duplicado. Añade pruebas de conversión con herramientas existentes si disponibles. Si falta navegador, registra qué queda pendiente y pide verificación visual concreta. Documenta arranque, proxy y curl en README de UI. Registra A11–A13. Commit feat: list and add daily account movements. No sobrescribas otro proyecto.

Limítate a esta fase. No debilites ni cambies pruebas recibidas, no agregues infraestructura ajena, no publiques ni reescribas historia. Si corresponde commit local, selecciona solo rutas propias, revisa git diff --cached y git diff --cached --check, usa Conventional Commits. Preserva cambios ajenos. Si falta un insumo esencial, hay conflicto de negocio, secreto, permiso insuficiente o riesgo de pérdida, agota opciones seguras y solicita la mínima intervención con evidencia. Ante un fallo corregible dentro de alcance, corrige y repite. No avances con comprobaciones obligatorias pendientes.

Actualiza ESTADO.md fuera de B y F con fase, SHA, archivos, decisiones, comandos, resultados observados por ID, pendientes y próxima acción. Si se agota el contexto, registra avance parcial y prueba por repetir. Responde con estado verificado o bloqueado, resumen del diff, pruebas y riesgos. No inicies la fase siguiente.
```

## P5 · Integración y revisión

```text
Revisor de calidad. Audita P1–P4 sin agregar funcionalidades.

Trabaja desde la carpeta común. B = account-management y F = movimientos-ui, repositorios Git independientes. Lee primero B/AGENTS.md y las instrucciones aplicables al directorio objetivo, luego ENUNCIADO.md, B/docs/domain.md, scripts y ESTADO.md externo si existe. Las reglas del proyecto prevalecen sobre mis sugerencias. Comprueba P4 y sus evidencias antes de avanzar. En cada repo existente contrasta git status --short, git log -3 --oneline, git diff y git diff --cached con los SHA anotados. Si falta estado, reconstruye desde Git y repite verificaciones necesarias. Retoma cambios propios sin duplicarlos. No dependas del chat anterior.

Lee contratos, catálogo, pruebas nuevas, vista, cliente HTTP y configuración Vite. Compara git diff SHA_BASE HEAD usando el SHA real de P0, git log --oneline y git ls-files en ambos proyectos. Revisa que ningún test original se debilitó, que no se cambiaron scripts para ocultar errores y que los cambios responden al reto. Inspecciona validación, exposición de trazas, renderizado de mensajes, lockfiles y secretos sin imprimirlos. Revisa que el controlador no calcule saldos y que el dominio no dependa de Nest HTTP.

Ejecuta pnpm lint, pnpm build, pnpm test:unit en backend y pnpm build en UI. Arranca pnpm start en instancia vacía propia y pnpm dev en UI. Ejecuta la secuencia HTTP incluida en este prompt y verifica la pantalla contra esa API. Revisa cada resultado A01–A16 del registro, marca pendientes y documenta evidencia de integración, revisiones y defectos en ESTADO.md. Sin commit si no hay cambios. Si falla algo, devuelve reproducción, severidad y fase que debe corregirlo. No apruebes hasta repetir controles afectados. Si el puerto está ocupado por un proceso ajeno, no lo detengas.

Recorrido obligatorio en proceso propio vacío. Usa curl -i para observar estado y cuerpo. Adapta solo el cierre al contrato efectivo. En una terminal POSIX define
base=http://localhost:3000/v1/account-days
dia=$base/104020010/2026-11-16

1. GET de "$dia" antes de abrir → 400 DAY_NOT_FOUND. Verifica error de lista en UI.
2. curl -i -H 'Content-Type: application/json' -d '{"accountNumber":"104020010","date":"2026-11-16","openingBalanceInCents":100000,"currency":"PEN"}' "$base"
Exige 201. Repite → 400 DAY_ALREADY_EXISTS. Recarga UI y exige vacío.
3. Agrega CREDIT por 250.00 con descripción Cobranza desde la UI. Verifica POST 201 por proxy, 25000 en red y GET con total 125000. Si reproduces por terminal en lugar de UI usa una sola vez
curl -i -H 'Content-Type: application/json' -d '{"kind":"CREDIT","amountInCents":25000,"currency":"PEN","description":"Cobranza"}' "$dia/movements"
4. curl -i -H 'Content-Type: application/json' -d '{"kind":"DEBIT","amountInCents":10000,"currency":"PEN","description":"Cargo"}' "$dia/movements"
curl -i "$dia"
Exige 201 en alta y 200 en lectura con OPEN, dos movimientos y 115000.
5. Ejecuta individualmente el comando siguiente sustituyendo el importe sucesivamente por 1.5, 114000, 116000, 115000 y 115000. Haz curl -i "$dia" tras cada intento.
curl -i -H 'Content-Type: application/json' -d '{"closingBalanceInCents":114000,"currency":"PEN"}' "$dia/closures"
Espera 422, 400 faltante 1000, 400 excedente 1000, éxito según contrato y 400 cerrado. Verifica OPEN en los tres primeros y CLOSED en los dos últimos. Revisa error.code, error.message y error.details en fallos.
6. Intenta un cargo nuevo desde UI tras cerrar. Verifica 400, mensaje de API visible y GET aún CLOSED con dos movimientos y 115000. Un recorrido solo por curl deja pendiente la evidencia visual.

Limítate a esta fase. No debilites ni cambies pruebas recibidas, no agregues infraestructura ajena, no publiques ni reescribas historia. Si corresponde commit local, selecciona solo rutas propias, revisa git diff --cached y git diff --cached --check, usa Conventional Commits. Preserva cambios ajenos. Si falta un insumo esencial, hay conflicto de negocio, secreto, permiso insuficiente o riesgo de pérdida, agota opciones seguras y solicita la mínima intervención con evidencia. Ante un fallo corregible dentro de alcance, corrige y repite. No avances con comprobaciones obligatorias pendientes.

Actualiza ESTADO.md fuera de B y F con fase, SHA, archivos, decisiones, comandos, resultados observados por ID, pendientes y próxima acción. Si se agota el contexto, registra avance parcial y prueba por repetir. Responde con estado verificado o bloqueado, resumen del diff, pruebas y riesgos. No inicies la fase siguiente.
```

## P6 · Entrega y entrevista

```text
Responsable de entrega. Cierra P6 una vez verificada P5.

Trabaja desde la carpeta común. B = account-management y F = movimientos-ui, repositorios Git independientes. Lee primero B/AGENTS.md y las instrucciones aplicables al directorio objetivo, luego ENUNCIADO.md, B/docs/domain.md, scripts y ESTADO.md externo si existe. Las reglas del proyecto prevalecen sobre mis sugerencias. Comprueba P5 y sus evidencias antes de avanzar. En cada repo existente contrasta git status --short, git log -3 --oneline, git diff y git diff --cached con los SHA anotados. Si falta estado, reconstruye desde Git y repite verificaciones necesarias. Retoma cambios propios sin duplicarlos. No dependas del chat anterior.

Lee Qué entregas y Qué miramos del enunciado, docs/domain.md, ambos README si existen, contratos, historial y ESTADO.md. Redacta una sola NOTA.md en la raíz backend, máximo media página. Incluye decisiones y supuestos reales, URL, método, respuesta y razones, estados y componentes de pantalla con justificación, exclusiones y uso efectivo de IA. No atribuyas al candidato comprobaciones que no hizo. Corrige solo inconsistencias documentales de alcance. Commit docs: summarize implementation decisions and AI usage. No añadas la bitácora al Git.

Comprueba git status --short limpio y git log --oneline en ambos. Crea clones locales temporales separados desde los HEAD finales, fuera de los repositorios. Instala en ambos con pnpm install --frozen-lockfile si procede. Repite pnpm lint, pnpm build, pnpm test:unit backend y pnpm build UI. Revisa que lint no deje cambios. Verifica A14–A16 y los anteriores contra los SHA probados. Entrega localmente ambos repositorios o dos ZIP separados de clones limpios con .git sin tokens, dependencias ni builds. Si generas ZIP, extrae y comprueba git fsck y git rev-parse HEAD contra originales. No uses git archive para incluir .git. Registra en ESTADO.md las rutas, SHA, resultados y pendientes. Pide revisión humana de nota y explicación de reglas antes de publicar. No envíes nada. Si falta evidencia obligatoria, informa entrega pendiente.

Limítate a esta fase. No debilites ni cambies pruebas recibidas, no agregues infraestructura ajena, no publiques ni reescribas historia. Si corresponde commit local, selecciona solo rutas propias, revisa git diff --cached y git diff --cached --check, usa Conventional Commits. Preserva cambios ajenos. Si falta un insumo esencial, hay conflicto de negocio, secreto, permiso insuficiente o riesgo de pérdida, agota opciones seguras y solicita la mínima intervención con evidencia. Ante un fallo corregible dentro de alcance, corrige y repite. No avances con comprobaciones obligatorias pendientes.

Actualiza ESTADO.md fuera de B y F con fase, SHA, archivos, decisiones, comandos, resultados observados por ID, pendientes y próxima acción. Si se agota el contexto, registra avance parcial y prueba por repetir. Responde con estado verificado o bloqueado, resumen del diff, pruebas y riesgos. No inicies la fase siguiente.
```


