# Alicorp · Estrategia de implementación con Codex

**Decisión principal.** Resolver primero la pérdida de datos, después proteger el cierre dentro de AccountDay y finalmente integrar la pantalla. La prueba decisiva es intentar cerrar con un saldo incorrecto, consultar el día y corregir el saldo en el mismo proceso. Esto detecta implementaciones que devuelven un error después de haber mutado el objeto almacenado.

**Estado inicial.** Plan basado únicamente en ENUNCIADO-BACKEND(2).md. Sin acceso al proyecto base, sus instrucciones, scripts ni resultados reales. Toda evidencia de la matriz está pendiente. La cadena complementaria contiene los pasos ejecutables. No entregar estos documentos de trabajo al evaluador.

## 1. Alcance y presupuesto

**Exigido.** Dos repositorios Git. Backend account-management en NestJS, TypeScript, Clean Architecture y DDD, Node ≥20 y pnpm. Leer primero AGENTS.md, después docs/domain.md, src/ y pruebas. Primer commit con la base recibida, Conventional Commits, conservar pruebas originales, probar lo nuevo incluido el controlador. Actualizar docs/domain.md. Frontend independiente Vite, React y TypeScript con proxy. Una NOTA.md de media página como máximo. Entregar repositorios o dos ZIP con .git. El candidato explica incluso el trabajo de IA.

**Tiempo.** Dos horas estimadas de trabajo y hasta 24 horas calendario para entregar. Confirmar hora real de recepción y vencimiento. Los minutos son una distribución sugerida, incluyen comprobaciones y no garantizan terminar. Si hay retraso, eliminar pulido visual y documentación opcional. Nunca recortar requisitos ni declarar pruebas omitidas como exitosas.

| Fase | Min | Depende de | Resultado que autoriza avanzar |
|---|---:|---|---|
| P0 Diagnóstico | 10 | Base original | Commit inicial, reglas y cuatro fallos identificados |
| P1 Persistencia | 15 | P0 | Lecturas posteriores correctas y suite verde |
| P2 Dominio | 18 | P1 | Cierre, rechazo e invariantes probados directamente |
| P3 Aplicación y HTTP | 22 | P2 | Contrato probado, módulo operativo y dominio documentado |
| P4 Pantalla | 30 | P1 para la API, ejecutar tras P3 por simplicidad | Build y recorrido con API real |
| P5 Integración | 15 | P3 y P4 | Secuencia reproducible y revisión de regresiones |
| P6 Entrega | 10 | P5 | Nota, historial y validación limpia de ambos proyectos |

**Criterio de evaluación.** El evaluador mira ubicación de reglas, encapsulación, coherencia HTTP, pruebas, reutilización y estados de UI, alcance, supuestos y capacidad de explicación. No especifica porcentajes, cobertura mínima, rendimiento, despliegue ni CI. Evitar base de datos, Docker, autenticación nueva, CQRS adicional, librerías globales de estado, rediseño, pantalla de cierre y automatizaciones externas.

## 2. Decisiones propuestas y cómo refutarlas

| Decisión recomendada | Motivo y comprobación previa |
|---|---|
| Mantener versiones y scripts originales | Revisar packageManager, engines y lockfile. Elegir una versión de Node compatible también con el Vite seleccionado. Registrar versiones exactas. No actualizar backend para acomodar frontend. |
| Un puerto con find y una escritura save(day) | Un agregado contiene los movimientos. Reutilizar el adaptador y la clave real de find. Si AGENTS o el modelo separan creación y reemplazo, seguir ese patrón. |
| Guardar el agregado por cuenta y fecha | Preservar número como texto y fecha sin conversión de zona horaria. Una misma cuenta puede tener días distintos. No usar solo la fecha ni solo el número. |
| Cierre como recurso único mediante POST /v1/account-days/:accountNumber/:date/closures | Representa el cierre bajo el día y admite rechazo del segundo POST. Verificar reglas REST locales antes de adoptarlo. No agregar almacenamiento o GET de cierres. |
| Cuerpo con closingBalanceInCents y currency, 201 con representación actualizada del día | Hace visible CLOSED y reutiliza el mapeo de lectura. Si el patrón local exige otro cuerpo o estado, documentar el contrato real y ajustar pruebas y comandos juntos. |
| Diferencia = informado − calculado | Negativo significa faltante, positivo excedente. Comunicar dirección, magnitud absoluta en centavos y moneda en details, manteniendo su tipo. No exponer datos internos. |
| Una nota en raíz del backend | Ubicación no indicada. Una sola nota cubre ambos proyectos. Sin ADR separado. |

**Supuestos revisables.** No asumir que los saldos negativos están prohibidos, ni que el saldo de cierre debe ser positivo como un movimiento. Ver Money, validadores y documentación. Probar cero si el modelo lo permite. No convertir divisas. Si faltan reglas, registrar el criterio mínimo compatible. Mantener el comportamiento existente ante moneda distinta, precisión y límites. Si el dominio contradice el enunciado en una regla material, elevar la contradicción con un ejemplo antes de modificarlo. El reto permite decidir y documentar ambigüedades ordinarias.

### Modelo y flujo de escritura

- Money representa moneda e importe entero. Movement conserva clase, importe y descripción según el modelo real. AccountDay gobierna apertura, movimientos, estado y calculatedClosing. Reutilizar su cálculo. Ningún setter público nuevo debe permitir eludir el cierre.
- Apertura comprueba duplicidad según el flujo existente y guarda el nuevo día. Movimiento recupera el día, invoca la operación del dominio y guarda su resultado. Cierre recupera o devuelve DAY_NOT_FOUND, delega y guarda únicamente el éxito. Si el agregado es inmutable, persistir la instancia resultante.
- Si find devuelve referencias compartidas, una lectura exitosa puede ocultar que falta save. Probar también el puerto con un doble que observe las escrituras o devuelva instancias independientes. Validar antes de mutar. Evitar clonación JSON que pierda métodos. La memoria se pierde al reiniciar. No prometer aislamiento concurrente ni durabilidad en disco.
- Dominio protege OPEN → CLOSED solo con igualdad monetaria. CLOSED rechaza cierre y movimiento incluso al invocarlo sin HTTP. Conservar el saldo y la colección ante cualquier fallo. No almacenar otra copia del saldo calculado.
- Controlador valida estructura y traduce entrada y salida. El DTO comprueba tipos y enteros con el mecanismo existente. Aplicación coordina, infraestructura persiste, catálogo y filtro existentes traducen errores. Negocio 400, cuerpo inválido 422, envoltorio error con code, message y details. Buscar códigos equivalentes antes de proponer DAY_ALREADY_CLOSED y CLOSING_BALANCE_MISMATCH. Prueba HTTP real para detectar pipes o registro ausentes aunque el test directo del controlador pase.

### Pantalla

Una vista para 104020010 y 2026-11-16. Abrir por curl fuera de la UI. Consumir /v1 por proxy a http://localhost:3000. Contenedor propietario de carga y refresco, formulario propietario de campos y envío, lista y filas puras por props. Separar el cliente HTTP y las funciones de dinero solo si mejora las pruebas o evita duplicación.

| Evento | Comportamiento propuesto |
|---|---|
| GET inicial | Cargando → error, vacío o lista. No mostrar vacío antes de recibir datos. |
| Edición | Tipo CREDIT/DEBIT, monto en soles y descripción conforme al DTO. PEN para el ejemplo. |
| Envío | Mantener campos, deshabilitar doble envío, tratar también respuestas HTTP no exitosas. Mostrar error.message como texto y conservar lo escrito al fallar. |
| POST 201 | Limpiar tras éxito y volver a consultar. Si falla el GET, informar que se guardó y permitir recargar solo la lista. Evitar reenvío automático incluso si la red deja incierto el resultado. |
| Respuestas tardías | Ignorar lecturas obsoletas o cancelar la anterior. No sumar localmente y volver a insertar al refrescar. |

**Dinero.** Recomiendo entrada textual con punto o coma decimal, sin miles. Separar parte entera y fracción, completar a dos posiciones y validar entero seguro antes de enviar. Evitar redondeo binario y truncamiento silencioso. 0,01 → 1, 1.2 → 120, 10.10 → 1010. Rechazar 1.005, exponentes, separadores mezclados y vacío. Aplicar límites del DTO. Presentar centavos como soles con dos decimales. Usar etiquetas visibles y estados accesibles. Sin framework adicional de pruebas si no existe uno. Verificar en navegador y red con importes reales del ejemplo.

## 3. Contexto mínimo y recuperación

Abrir en Codex una carpeta de trabajo con dos repositorios hermanos, sin Git en la raíz común. Si se trabaja en sesiones remotas aisladas, proporcionar ambos checkouts en integración y trasladar el contexto externo por un medio privado autorizado. Los nombres siguientes son convenciones del plan.

| Ubicación | Función |
|---|---|
| trabajo/ENUNCIADO.md | Copia literal del adjunto. Alcance, contratos y entrega. |
| trabajo/ESTADO.md | Única bitácora privada, generada por P0. Fuera de ambos repositorios. |
| trabajo/account-management/ | AGENTS.md original, docs/domain.md, src/ y pruebas en sus rutas reales, package.json, lockfile, README existente y NOTA.md final. No reorganizar capas. |
| trabajo/movimientos-ui/ | Git propio, package.json, lockfile, configuración Vite, src/ con vista, componentes y utilidades necesarias. README breve con arranque y apertura. |

**Jerarquía operativa.** AGENTS.md del reto manda sobre las propuestas de este plan. Revisar instrucciones aplicables y overrides al cambiar de carpeta. Al abrir la raíz común, leer explícitamente las reglas del backend. No sustituirlas por un AGENTS generado ni asumir que se cargan desde una carpeta hermana. El enunciado fija el alcance. Dominio y tests describen invariantes y regresiones. Scripts y lockfiles determinan ejecución. Git acredita cambios. ESTADO es un índice que debe contrastarse con el checkout. README explica operación, docs/domain.md explica negocio y NOTA resume las decisiones. Evitar especificaciones duplicadas.

**Plantilla de ESTADO.md** — completar con datos observados.

- Base y plazo conocido · versiones · rutas reales · reglas locales relevantes.
- Último paso verificado por repo · SHA probado · estado del árbol · próximo paso.
- Decisión · alternativa descartada · motivo · supuesto o aprobación pendiente.
- Contrato vigente · cuerpo · respuesta · códigos · referencia a pruebas.
- Evidencia por ID · comando o acción · resultado esperado y observado · salida breve · fecha · SHA.
- Fallo pendiente · reproducción mínima · archivos parciales propios y ajenos · siguiente acción segura.

**Nueva sesión.** Leer reglas y estado, ejecutar git status --short, git log -3 --oneline, git diff y git diff --cached por repo. Comparar SHA, revisar archivos sin seguimiento y repetir el último control afectado. Si falta la bitácora, reconstruirla desde Git, documentos y pruebas repetidas. Marcar lo irrecuperable como desconocido. No recrear el commit inicial ni reabrir datos automáticamente. Si el checkout cambió, invalidar evidencias correspondientes.

**Ventana de contexto.** P0 inspecciona el proyecto pequeño completo. Después cargar solo regla, ejemplo homólogo, código afectado, pruebas y contrato relevantes. Evitar logs completos, node_modules y builds. Ante compactación o interrupción, guardar un punto parcial con el test pendiente y diff, iniciar sesión nueva y repetir el mismo prompt. Una fase por turno es una opción organizativa. El límite real es el resultado comprobado. Sin dependencia de historial, memoria de chat, subagentes o scripts auxiliares.

## 4. Controles de ejecución

- Instalar con pnpm install al inicio. En reproducción usar pnpm install --frozen-lockfile si hay lockfile válido. Backend con pnpm test:unit, pnpm lint, pnpm build y pnpm start tras compilar. UI con pnpm dev y pnpm build. Revisar scripts antes de ejecutarlos, especialmente lint con autofix. Revisar diff después.
- Sin variables obligatorias nuevas. Proxy local explícito, datos sintéticos, sin secretos en frontend ni archivos versionados. Mantener permisos de escritura limitados al trabajo, red solo para dependencias necesarias y servicios locales. No desactivar el aislamiento para resolver errores. Verificar que el proxy no permita destinos arbitrarios y que los errores no expongan trazas.
- Antes de cada commit, revisar git diff --cached --stat y git diff --cached, ejecutar git diff --cached --check y seleccionar rutas explícitas. Conventional Commits por unidad coherente. No modificar pruebas originales para hacerlas pasar, omitirlas ni relajar validadores. Comparar con SHA inicial incluyendo cambios de configuración. No reescribir historia.
- **Intervención humana necesaria** si falta la base, hay historia incompatible con la entrega, riesgo de perder cambios, decisiones de negocio incompatibles, permisos insuficientes o secretos expuestos. Pedir autorización antes de publicar o enviar. **Revisión humana recomendada** al fijar contrato y al entregar. El candidato debe explicar cada línea, el signo de la diferencia, la mutabilidad y el reintento del formulario. Las decisiones delegadas por el reto no requieren aprobación rutinaria.

## 5. Matriz de trazabilidad

E = exigencia, R = control recomendado, D = decisión de diseño. Todas las filas están pendientes. Los nombres son objetivos de implementación y evidencia, no resultados.

| ID | Tipo | Implementación prevista | Prueba y evidencia a registrar |
|---|---|---|---|
| A01 | E | Base y Git backend P0 | SHA inicial, versiones y nombres exactos de los cuatro fallos |
| A02 | E | Puerto, memoria, OpenAccountDay P1 | Dos tests de apertura verdes, POST 201, GET 100000 y duplicado 400 DAY_ALREADY_EXISTS |
| A03 | E | AddMovement y persistencia P1 | Dos tests de movimiento verdes, GET con CREDIT 25000 y total 125000 |
| A04 | R | Identidad y escritura P1 | Misma fecha en otra cuenta y otra fecha sin contaminación, doble confirma save |
| A05 | E | AccountDay P2 | 100000 + 25000 − 10000 = 115000, igualdad cierra, GET CLOSED tras P3 |
| A06 | E | Descuadre y catálogo P2–P3 | 114000 informa faltante 1000, 116000 excedente 1000, 400 y GET OPEN intacto, reintento correcto |
| A07 | E | Protección del agregado P2 | Segundo cierre y nuevo cargo rechazados en dominio y HTTP, GET sin mutación |
| A08 | E | Caso de uso P3 | Día inexistente 400 DAY_NOT_FOUND, escritura solo en éxito, relectura persistida |
| A09 | E/D | DTO, módulo, controlador P3 | Test del controlador, ruta real, estado y cuerpo elegidos, fracción o moneda ausente 422, error uniforme |
| A10 | R | Money y validación P2–P3 | Moneda distinta válida según modelo, día sin movimientos y límites documentados |
| A11 | E | Vista y proxy P4 | GET relativo en red, carga lenta, error antes de abrir, vacío después, lista tras alta |
| A12 | E | Formulario y presentación P4 | Envío lento, mensaje API real, props y separación revisadas, POST en centavos |
| A13 | R | Conversión y refresco P4 | Casos decimales, doble clic y GET fallido tras 201 sin POST duplicado |
| A14 | E | Documentos P3–P6 | Diff de dominio y nota de media página con todos los temas |
| A15 | E | Calidad P5–P6 | Salida 0 de lint, build y test:unit backend y build UI en revisiones finales |
| A16 | E | Dos repositorios P6 | Historial convencional, originales intactos, revisión de alcance y Git recuperable en ambos |

## 6. Checklist de entrega

- [ ] A01–A16 contrastadas con evidencia. Distinguir recomendación pendiente de incumplimiento obligatorio.
- [ ] Reinicio controlado y recorrido real completos. Ningún falso verde por caché, prueba omitida o mocks exclusivos.
- [ ] docs/domain.md y contrato coinciden. NOTA.md incluye decisiones, supuestos, URL, método, respuesta, motivos, estados, componentes, exclusiones y uso real de IA.
- [ ] Comandos obligatorios exitosos en ambos SHA finales. Árboles limpios, sin dependencias instaladas ni builds versionados.
- [ ] Dos repositorios separados. Si se comprimen, extraer ambos ZIP y verificar .git e historial. Sin credenciales, remotos privados con tokens ni bitácora.
- [ ] Ensayar explicación de una regla nueva y revisión de diff. Confirmar destino, plazo y autorización de envío.

## Fuentes de trabajo

Enunciado Alicorp adjunto, secciones Antes de empezar, Reglas del juego, Partes 1–3, Qué entregas y Qué miramos. Fuentes oficiales de OpenAI consultadas para el método de trabajo, sin convertir recomendaciones en criterios del evaluador.

- [Instrucciones persistentes y descubrimiento](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
- [Buenas prácticas de Codex](https://learn.chatgpt.com/guides/best-practices)
- [Cómo delimitar la tarea y su verificación](https://learn.chatgpt.com/docs/prompting)
- [Aislamiento, red y aprobaciones](https://learn.chatgpt.com/docs/agent-approvals-security)
