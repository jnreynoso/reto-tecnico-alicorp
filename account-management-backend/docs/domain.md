# Domain model

The model of the domain, kept up to date by hand with the code (see AGENTS.md).

- **`Money`** (value object). An immutable amount in safe integer cents, with a three-letter uppercase currency code.
  `plus` and `minus` preserve the safe integer range; an out-of-range result is `INVALID_AMOUNT`.
  `differenceInCents` uses an exact integer (`bigint`) for reconciliation, including differences larger than that range.
  Mixing currencies is `CURRENCY_MISMATCH`. Invalid currency format is `INVALID_CURRENCY`; no exchange or currency catalog is modeled.
- **`Movement`** (entity). An immutable `CREDIT` or `DEBIT` with positive cents and a nonblank description of at most
  200 characters. Its kind determines the sign applied to a balance.
- **`AccountDay`** (aggregate). A day of a bank account: its opening balance, its movements and its status, `OPEN` or
  `CLOSED`. Its identity consists of a 6–20 digit account number and a valid calendar date in `YYYY-MM-DD` text.
  Opening always creates an `OPEN` day without movements. Rehydration verifies the status, movements, currency and balance.
  `calculatedClosing` is the opening plus the credits minus the debits. Each intermediate balance must remain a safe integer;
  adding a movement that would overflow is rejected before mutating the collection. `addMovement` refuses a movement in
  another currency (`CURRENCY_MISMATCH`) and any movement when the day is closed (`DAY_CLOSED`). `close` compares
  the reported balance with the calculated balance in the same currency. It changes the status to `CLOSED` only
  when they match. A mismatch leaves the day untouched and reports the absolute difference in cents and currency,
  as a shortage or surplus (`CLOSING_BALANCE_MISMATCH`). A closed day cannot be closed again (`DAY_CLOSED`).
  Zero and negative opening and closing balances are allowed. The movement collection is exposed as a frozen snapshot.
- **Errors.** `AccountDayError` with `CLOSING_BALANCE_MISMATCH`, `CURRENCY_MISMATCH`, `DAY_ALREADY_EXISTS`,
  `DAY_CLOSED`, `DAY_MODIFIED`, `DAY_NOT_FOUND`, `INVALID_AMOUNT`, `INVALID_ACCOUNT_DAY`, `INVALID_CURRENCY` and `INVALID_MOVEMENT`.

The in-memory repository creates a day only once per account/date and rejects a stale snapshot with `DAY_MODIFIED`.
The check and replacement are atomic within the single process. Clients can read again and explicitly retry a rejected operation.

The closing resource is created with `POST /v1/account-days/:accountNumber/:date/closures`, with
`closingBalanceInCents` and `currency`. Success returns 201 and the updated day; business errors return 400.
HTTP validation errors return 422 with the same `error.code`, `error.message`, `error.details` envelope and Spanish
messages (`VALIDATION_ERROR`). All API balances and movement amounts use safe integer cents; only an error detail can
contain a larger exact difference as text.
