export type MovementKind = 'CREDIT' | 'DEBIT'
export interface Movement {
  kind: MovementKind
  amountInCents: number
  description: string
}
export interface AccountDay {
  accountNumber: string
  date: string
  currency: string
  status: 'OPEN' | 'CLOSED'
  openingBalanceInCents: number
  calculatedClosingInCents: number
  movements: Movement[]
}
export const ACCOUNT_NUMBER = '104020010'
export const DATE = '2026-11-16'
export interface DayKey {
  accountNumber: string
  date: string
}
export const DEFAULT_DAY: DayKey = { accountNumber: ACCOUNT_NUMBER, date: DATE }
const baseUrl = '/v1/account-days'
export function dayUrl(day: DayKey): string {
  return `${baseUrl}/${encodeURIComponent(day.accountNumber)}/${encodeURIComponent(day.date)}`
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: readonly string[]
  readonly method: string
  readonly path: string
  readonly source: 'api' | 'client'

  constructor(
    message: string,
    status: number,
    code: string,
    details: readonly string[],
    method: string,
    path: string,
    source: 'api' | 'client' = 'api',
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.method = method
    this.path = path
    this.source = source
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isMovement(value: unknown): value is Movement {
  return (
    isRecord(value) &&
    (value.kind === 'CREDIT' || value.kind === 'DEBIT') &&
    typeof value.amountInCents === 'number' &&
    Number.isSafeInteger(value.amountInCents) &&
    value.amountInCents > 0 &&
    typeof value.description === 'string'
  )
}

function isDay(value: unknown): value is AccountDay {
  return (
    isRecord(value) &&
    typeof value.accountNumber === 'string' &&
    typeof value.date === 'string' &&
    typeof value.currency === 'string' &&
    /^[A-Z]{3}$/.test(value.currency) &&
    (value.status === 'OPEN' || value.status === 'CLOSED') &&
    typeof value.openingBalanceInCents === 'number' &&
    Number.isSafeInteger(value.openingBalanceInCents) &&
    typeof value.calculatedClosingInCents === 'number' &&
    Number.isSafeInteger(value.calculatedClosingInCents) &&
    Array.isArray(value.movements) &&
    value.movements.every(isMovement)
  )
}

async function readDayResponse(
  response: Response,
  expected: DayKey,
  method: string,
  path: string,
): Promise<AccountDay> {
  const body: unknown = await response.json().catch(() => null)
  if (!isDay(body) || dayUrl(body) !== dayUrl(expected)) {
    throw new ApiError(
      'La respuesta del día no es válida.',
      response.status,
      'INVALID_RESPONSE',
      [],
      method,
      path,
      'client',
    )
  }
  return body
}

async function check(
  response: Response,
  method: string,
  path: string,
): Promise<void> {
  if (response.ok) return
  const body: unknown = await response.json().catch(() => null)
  const envelope = isRecord(body) && isRecord(body.error) ? body.error : null
  const message =
    envelope?.message ?? (isRecord(body) ? body.message : undefined)
  const code = typeof envelope?.code === 'string' ? envelope.code : undefined
  throw new ApiError(
    typeof message === 'string'
      ? message
      : Array.isArray(message)
        ? message.join('. ')
        : 'No se pudo completar la solicitud.',
    response.status,
    code ?? (response.status === 422 ? 'VALIDATION_ERROR' : 'HTTP_ERROR'),
    Array.isArray(envelope?.details)
      ? envelope.details.filter(
          (detail): detail is string => typeof detail === 'string',
        )
      : [],
    method,
    path,
    code ? 'api' : 'client',
  )
}
export async function getDay(
  signal?: AbortSignal,
  day = DEFAULT_DAY,
): Promise<AccountDay> {
  const url = dayUrl(day)
  const response = await fetch(url, { signal })
  await check(response, 'GET', url)
  return readDayResponse(response, day, 'GET', url)
}
export async function addMovement(
  movement: Movement,
  day = DEFAULT_DAY,
  currency = 'PEN',
): Promise<void> {
  await post(`${dayUrl(day)}/movements`, { ...movement, currency })
}
async function post(path: string, body: object): Promise<Response> {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  await check(response, 'POST', path)
  return response
}
export async function openDay(
  day: DayKey,
  openingBalanceInCents: number,
  currency: string,
): Promise<void> {
  await post(baseUrl, { ...day, openingBalanceInCents, currency })
}
export async function closeDay(
  day: DayKey,
  closingBalanceInCents: number,
  currency: string,
): Promise<AccountDay> {
  const response = await post(`${dayUrl(day)}/closures`, {
    closingBalanceInCents,
    currency,
  })
  return readDayResponse(response, day, 'POST', `${dayUrl(day)}/closures`)
}
export function toCents(value: string): number {
  const cents = toBalanceCents(value)
  if (cents < 1) throw new Error('Ingresa un monto positivo válido.')
  return cents
}
export function toBalanceCents(value: string): number {
  const input = value.trim()
  if (!/^-?\d+(?:[.,]\d{1,2})?$/.test(input))
    throw new Error('Ingresa un monto con hasta dos decimales.')
  const [whole, fraction = ''] = input.split(/[.,]/)
  const cents = Number(whole + fraction.padEnd(2, '0'))
  if (!Number.isSafeInteger(cents))
    throw new Error('Ingresa un monto válido dentro del rango permitido.')
  return cents
}
export function formatMoney(cents: number, currency = 'PEN'): string {
  if (!Number.isSafeInteger(cents))
    throw new Error('El saldo no contiene centavos exactos.')
  const absolute = BigInt(cents < 0 ? -cents : cents)
  const fraction = String(absolute % 100n).padStart(2, '0')
  const whole = Number(absolute / 100n)
  const signed = cents < 0 ? -whole : whole
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .formatToParts(signed)
    .map((part) => (part.type === 'fraction' ? fraction : part.value))
    .join('')
}
export function validateDayKey(accountNumber: string, date: string): DayKey {
  if (!/^\d{6,20}$/.test(accountNumber))
    throw new Error('La cuenta debe tener de 6 a 20 dígitos.')
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(date))
    throw new Error('Selecciona una fecha válida.')
  const parsed = new Date(`${date}T00:00:00.000Z`)
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  )
    throw new Error('Selecciona una fecha válida.')
  return { accountNumber, date }
}
export function errorMessage(error: unknown): string {
  return error instanceof Error && !(error instanceof TypeError)
    ? error.message
    : 'No se pudo conectar con la API.'
}
