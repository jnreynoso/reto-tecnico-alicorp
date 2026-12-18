# Prueba técnica Alicorp

Tiempo estimado: 2 horas de trabajo. Tienes hasta 24 horas de calendario para entregar.

Queremos verte trabajar como lo harías en el equipo: leer un proyecto con reglas, terminarlo, agregarle una
funcionalidad y entregarlo ordenado. Importa cómo decides y cómo dejas el repositorio, no cuánto código escribes. Puedes
usar IA; tienes que poder explicar todo lo que entregas.

Trabajas sobre `account-management`, un proyecto pequeño de NestJS y TypeScript con Clean Architecture y DDD que modela
**el día de una cuenta bancaria**: se abre con un saldo inicial, recibe movimientos (abonos y cargos) y, al final, se
cierra.

## En una mirada

| Ya está hecho                                                                                             | Lo haces tú                                                                                                          |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| El dominio: `Money`, `Movement` y `AccountDay` (saldo inicial, movimientos, estado, `calculatedClosing`). | **Parte 1.** Guardar los días y los movimientos que crean `OpenAccountDay` y `AddMovement`: diseñar la persistencia. |
| Tres endpoints: abrir un día, agregar un movimiento y leer un día.                                        | **Parte 2.** Cerrar el día: la regla en el dominio, el caso de uso y un endpoint nuevo.                              |
| Un repositorio en memoria que solo sabe **leer** un día (`find`).                                         | **Parte 3.** Una pantalla en un proyecto aparte, para listar y agregar movimientos.                                  |
| Pruebas, lint y `AGENTS.md` con las reglas del proyecto.                                                  | Pruebas de lo que escribas y `docs/domain.md` al día.                                                                |

## Antes de empezar

1. Lee `AGENTS.md` (una página). Manda sobre cualquier otra cosa.
2. Lee `docs/domain.md` y el código de `src/`: es pequeño y tiene pruebas. Los casos de uso `OpenAccountDay`,
   `AddMovement` y `GetAccountDay`, y sus controladores, son el ejemplo de cómo se hace cada cosa.
3. Necesitas Node 20 o superior y pnpm. No necesitas Docker ni base de datos. Ejecuta `pnpm install` y `pnpm test:unit`.
4. Inicia un repositorio de git con el proyecto tal como lo recibes (primer commit) y trabaja en commits.

## Reglas del juego

- **En la entrevista** te pediremos que expliques lo que entregaste, también lo que escribió la IA.
- **Los commits** siguen Conventional Commits.
- **No se pide nada fuera de lo descrito.** Un cambio que nadie pidió cuenta como un error.
- **No cambies una prueba para que pase:** cambia el código.

## Lo que ya existe

Con `pnpm build && pnpm start` la API arranca en `http://localhost:3000` **sin ningún día**. El dinero siempre va en
centavos enteros.

**Abrir un día.** `POST /v1/account-days`

```json
{
  "accountNumber": "104020010",
  "date": "2026-11-16",
  "openingBalanceInCents": 100000,
  "currency": "PEN"
}
```

Responde `201`. Si la cuenta ya tiene ese día, `400` con `DAY_ALREADY_EXISTS`.

**Agregar un movimiento.** `POST /v1/account-days/104020010/2026-11-16/movements`

```json
{
  "kind": "CREDIT",
  "amountInCents": 25000,
  "currency": "PEN",
  "description": "Cobranza"
}
```

Responde `201`. `kind` es `CREDIT` (abono) o `DEBIT` (cargo).

**Leer un día.** `GET /v1/account-days/104020010/2026-11-16`

```json
{
  "accountNumber": "104020010",
  "date": "2026-11-16",
  "status": "OPEN",
  "currency": "PEN",
  "openingBalanceInCents": 100000,
  "movements": [{ "kind": "CREDIT", "amountInCents": 25000, "description": "Cobranza" }],
  "calculatedClosingInCents": 125000
}
```

**Los errores** tienen siempre la misma forma. Un error de negocio responde `400`, y un cuerpo mal escrito, `422`:

```json
{
  "error": {
    "code": "DAY_NOT_FOUND",
    "message": "El día de la cuenta no existe.",
    "details": ["La cuenta 104020010 no tiene el día 2026-11-17."]
  }
}
```

**Hoy nada se guarda.** El repositorio solo sabe leer, así que los días que abre `OpenAccountDay` y los movimientos que agrega `AddMovement` se pierden.
Por eso `pnpm test:unit` empieza con **4 pruebas en rojo**:

- `stores the day with its opening balance`
- `answers 201 and keeps the day`
- `saves the movement in the day of the account`
- `answers 201 and keeps the movement`

## Parte 1: persistir (para que las 4 pruebas pasen)

Diseña lo que le falta al repositorio para que esos dos casos de uso guarden lo que crean y se pueda leer
después. Cambia el código (el puerto, el repositorio en memoria y los casos de uso), no las pruebas. Decides tú la forma.

## Parte 2: cerrar el día

Al final del día el banco informa el saldo final de la cuenta, y el negocio lo compara con el que calculó:

> Cuando el banco informa el saldo final de una cuenta, el día se cierra si ese saldo es igual al calculado (el saldo
> inicial más los abonos menos los cargos). Al cerrarse, el día cambia su estado a cerrado y ese estado se persiste:
> si se lee el día después, aparece cerrado. Si no cuadra, el día no se cierra, su estado no cambia y quien lo intentó
> ve cuánto es la diferencia. Un día cerrado ya no admite movimientos y no se puede cerrar otra vez.

**Ejemplo, en soles.** Saldo inicial de 1,000.00, un abono de 250.00 y un cargo de 100.00: el saldo calculado es
1,150.00.

| El banco informa                        | Qué debe pasar                                                      |
| --------------------------------------- | ------------------------------------------------------------------- |
| 1,150.00                                | El día se cierra. Al leerlo después, su estado es `CLOSED`.         |
| 1,140.00                                | No se cierra, sigue `OPEN` y se avisa que al banco le faltan 10.00. |
| (el día ya cerrado) un movimiento nuevo | Se rechaza: el día ya está cerrado.                                 |
| (el día ya cerrado) otro cierre         | Se rechaza: el día ya está cerrado.                                 |

Lo que escribes:

1. **La regla,** en el dominio, donde corresponde según `AGENTS.md`.
2. **El caso de uso** que cierra el día, junto a `AddMovement`, y que persiste el cambio con el repositorio.
3. **El endpoint:** controlador, DTO y registro en el módulo, como el de los movimientos. Recibe el saldo del banco en
   centavos y su moneda. **Diseña tú la URL, el método y la respuesta**, respetando REST como lo explica `AGENTS.md`.
4. **Los errores nuevos** en el catálogo

## Parte 3: la pantalla

En un proyecto aparte (Vite, React y TypeScript, con su propio repositorio), crea una pantalla con **la lista de
movimientos de un día y un formulario para agregar uno**, con la API que ya existe. El día es el de la cuenta
`104020010` del `2026-11-16`, que abres con `curl`. Usa el proxy de Vite hacia `http://localhost:3000`.

- **Estados:** la lista cargando, con error y vacía; el formulario enviando y con el mensaje de error de la API.
- **Componentes reutilizables:** los que solo muestran, separados de los que guardan estado.
- **Dinero:** el usuario escribe soles; la API usa centavos enteros.

## Qué entregas

1. **Parte 1:** la persistencia, con las 4 pruebas en verde.
2. **Parte 2:** la regla, el caso de uso, el endpoint y los errores, con sus pruebas (también la del controlador).
3. **`docs/domain.md` al día.**
4. **Parte 3:** la pantalla, como un proyecto aparte.
5. **Que pasen** `pnpm lint`, `pnpm build` y `pnpm test:unit` en el backend, y `pnpm build` en la pantalla.
6. **Una nota** de media página como máximo, en un archivo `NOTA.md`: qué decidiste, qué supuestos hiciste, qué URL,
   método y respuesta elegiste y por qué, cómo organizaste los estados de la pantalla y por qué esos componentes, qué
   no hiciste, y cómo usaste la IA.

Entrega los dos repositorios, el del backend y el de la pantalla (o un zip de cada uno con su carpeta `.git`).

## Después

Habrá una entrevista. En ella hablaremos de lo que entregaste, agregarás una regla pequeña en vivo y revisarás un
fragmento de código ajeno.

## Qué miramos

- Si cada regla de negocio está en la capa que le corresponde, y cómo la modelas.
- Si el modelo protege sus propias reglas, en vez de depender de quien lo usa.
- Si el controlador solo traduce HTTP, valida lo que entra y responde como el resto de la API.
- Si pruebas lo importante y entregas todo en verde.
- Si en la pantalla los estados están bien modelados y los componentes se pueden reutilizar.
- Si cambias solo lo que se pidió.
- Si preguntas, o dejas por escrito, lo que no estaba claro.
- Si puedes explicar cada línea que entregas, también las que te dio la IA.
