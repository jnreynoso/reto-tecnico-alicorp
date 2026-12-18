/** Every error code of the business errors of the day of an account, with the headline the user reads, in Spanish. */
const CATALOG = [
  ['CLOSING_BALANCE_MISMATCH', 'El saldo informado no coincide con el saldo calculado.'],
  ['CURRENCY_MISMATCH', 'Los montos están en monedas distintas.'],
  ['DAY_ALREADY_EXISTS', 'El día de la cuenta ya existe.'],
  ['DAY_CLOSED', 'El día ya está cerrado: no admite cambios.'],
  ['DAY_MODIFIED', 'El día fue modificado. Actualiza la consulta e inténtalo de nuevo.'],
  ['DAY_NOT_FOUND', 'El día de la cuenta no existe.'],
  ['INVALID_AMOUNT', 'El monto no es válido.'],
  ['INVALID_CURRENCY', 'La moneda debe tener tres letras mayúsculas.'],
  ['INVALID_ACCOUNT_DAY', 'Los datos del día de la cuenta no son válidos.'],
  ['INVALID_MOVEMENT', 'El movimiento no es válido.'],
] as const;

export type AccountDayErrorCode = (typeof CATALOG)[number][0];

const HEADLINES = new Map<AccountDayErrorCode, string>(CATALOG);

export function toAccountDayHeadline(code: AccountDayErrorCode): string {
  return HEADLINES.get(code) ?? code;
}
