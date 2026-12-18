# Reto Alicorp · Estrategia de solución                                                                                                           
                                                                                                                                                        
  • Frontend: http://localhost:5175                                                                                                                  
  • Gestión manual: http://localhost:5175/?manual=1                                                                                                  
  • Backend: http://localhost:3001                                                                                                                                                                                             

Mi primera tarea fue definir cómo pedirle ayuda a la IA. Partí de una instrucción breve, la afiné con el propio modelo y usé el resultado para diseñar una estrategia de implementación. Después, delegué la ejecución por etapas en Codex y contrasté el trabajo generado con los criterios del reto.

## 1. Afinar el prompt mediante retroalimentación

Mi punto de partida fue una petición abierta.

> Diseña una estrategia de implementación para el reto adjunto, considerando buenas prácticas de ingeniería de software y el uso de inteligencia artificial.

La petición dejaba varias decisiones en manos del modelo. Podía recibir un plan razonable y aun así tener que averiguar cómo ejecutarlo, qué información pasarle a Codex o cómo saber si una etapa estaba terminada.

Para resolverlo, usé el propio modelo como revisor del prompt. En cada iteración le pedí que identificara ambigüedades y propusiera una nueva redacción. Comparé su propuesta con el enunciado, señalé lo que seguía faltando y le devolví esas observaciones para la siguiente versión.

Estos ejemplos resumen cómo fue cambiando la instrucción.

| Lo que quedaba abierto | Retroalimentación al modelo |
| --- | --- |
| El plan podía quedarse en recomendaciones generales. | «Convierte cada etapa en un prompt que pueda ejecutar en Codex». |
| Una tarea podía depender de lo hablado en el chat. | «Indica qué debe leer el agente para retomar el trabajo en una sesión nueva». |
| El agente podía dar por terminada una tarea al generar el código. | «Define qué resultado debe observarse y cómo comprobarlo antes de avanzar». |

Di por cerrado este primer ciclo cuando pude responder tres preguntas al leer la instrucción. ¿Qué debía producir el modelo? ¿Qué decisiones seguían bajo mi responsabilidad? ¿Cómo iba a evaluar el resultado?

## 2. Del metaprompt a la estrategia

Llamé **metaprompt** a la instrucción que utilicé para generar otro prompt. Su función era reunir lo aprendido durante las iteraciones y convertirlo en una petición de planificación que pudiera revisar antes de usarla.

### Metaprompt resumido

> Redacta un prompt que pueda usar junto con el enunciado del reto para obtener una estrategia de implementación incremental y una secuencia de prompts ejecutables por Codex. Pide que se distingan los requisitos de los supuestos, que cada etapa tenga criterios de aceptación y que se indiquen las decisiones que requieren intervención humana. Devuelve únicamente el prompt de planificación.

Después de revisar el prompt generado, lo ejecuté junto con el enunciado original. Obtuve dos documentos de trabajo que cumplían funciones distintas.

- **`Estrategia-Alicorp.md`** explicaba cómo dividir el problema, en qué orden abordarlo y cómo comprobar la solución.
- **`Prompts-Codex-Alicorp.md`** traducía esa estrategia en instrucciones que podía ejecutar una por una.

Separar estos pasos me permitió cuestionar el plan antes de que una interpretación equivocada se propagara al código y a las pruebas.

## 3. Ejecutar la estrategia con Codex

Revisé la estrategia y pasé a Codex los prompts en el orden previsto. Cada uno indicaba qué debía resolver el agente, qué contexto necesitaba, qué quedaba fuera del alcance y qué evidencia debía entregar.

La retroalimentación cambió de foco durante la ejecución. Al principio evaluaba la claridad de una instrucción. Ahora comparaba el comportamiento observado con el resultado esperado.

Por ejemplo, si una operación debía rechazarse, comprobar únicamente el mensaje de error dejaba una duda. **¿Habían cambiado los datos a pesar del rechazo?** Esa pregunta se convirtió en una instrucción más precisa.

> Intenta la operación con un dato incorrecto. Después del rechazo, vuelve a consultar el estado y compáralo con el inicial. Repite la operación con el dato correcto e informa qué ocurrió en cada paso.

## 4. Verificar lo generado y corregir

Volví al enunciado original para evaluar la solución. Si el modelo interpreta mal un requisito y utiliza esa misma interpretación para escribir las pruebas, el código y las pruebas pueden coincidir entre sí y aun así incumplir el reto.

| Revisión | Cómo la utilicé |
| --- | --- |
| **Automática** | Ejecuté las pruebas y comprobaciones disponibles para detectar fallos y posibles regresiones. |
| **Asistida por IA** | En una ejecución separada, pedí al agente que auditara la solución contra la sección «Qué miramos», sin modificar el código ni las pruebas. El informe `TECHNICAL_REVIEW.md` debía respaldar cada hallazgo con evidencia e identificar lo que no pudo verificar. |
| **Humana** | Revisé los cambios y las pruebas, comprobé el funcionamiento y evalué si podía explicar las decisiones tomadas durante la implementación. |

Cuando aparecía una discrepancia, volvía al punto donde se había originado. Si el agente había seguido una instrucción ambigua, afinaba el prompt. Si la estrategia partía de un supuesto incorrecto, revisaba el plan. Si el comportamiento se apartaba de un criterio claro, corregía la implementación y repetía la comprobación.

La decisión final de aceptar los cambios quedó bajo mi responsabilidad.

![Flujo](./diagrama.svg)
