# Nota de implementación

- Persistencia: `save(AccountDay)` guarda una copia por cuenta/fecha, rechazando duplicados y escrituras obsoletas (`DAY_MODIFIED`). El cliente puede releer y reintentar. Memoria volátil en un proceso.
- Cierre: el dominio conserva centavos enteros seguros en cada cálculo, rechaza desbordamientos antes de mutar y obtiene la diferencia exacta con `bigint`. Los movimientos son positivos, los saldos admiten cero y negativos, las fechas son días de calendario válidos y la moneda es un código de tres letras sin convertir divisas. El cierre válido es definitivo.
- API: `POST /v1/account-days/:accountNumber/:date/closures` recibe `closingBalanceInCents` y `currency`; 201 con día actualizado porque crea el cierre. Errores de negocio 400 y validación 422 comparten envelope y mensajes en español.
- Pantalla: sesión independiente de React controla carga/error/datos y una operación a la vez; componentes shadcn/ui reutilizables presentan y capturan datos con conversión exacta. La raíz conserva el día fijo del reto. El modo `?manual=1` contiene las herramientas adicionales pedidas para pruebas manuales; están separadas de la pantalla inicial.
- Alcance: sin base de datos ni autenticación. Se usó Codex para analizar la base, implementar, añadir pruebas y verificar los flujos; el candidato debe revisar y poder explicar los cambios.
