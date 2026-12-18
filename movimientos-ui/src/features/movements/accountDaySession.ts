import {
  addMovement,
  ApiError,
  closeDay,
  DEFAULT_DAY,
  dayUrl,
  getDay,
  openDay,
  toBalanceCents,
  toCents,
  validateDayKey,
  type AccountDay,
  type DayKey,
  type MovementKind,
} from './accountDay'

type ListState =
  | { kind: 'loading' }
  | { kind: 'error'; error: unknown }
  | { kind: 'ready'; day: AccountDay }
export type Operation = 'read' | 'open' | 'close' | 'movement'
export interface SessionState {
  active: DayKey
  currency: string | null
  list: ListState
  pending: Operation | null
  notice: string
  errors: readonly ApiError[]
}

/** Owns a single selected day and serializes commands independently of the React views. */
export class AccountDaySession {
  private state: SessionState = {
    active: DEFAULT_DAY,
    currency: null,
    list: { kind: 'loading' },
    pending: null,
    notice: '',
    errors: [],
  }
  private listeners = new Set<() => void>()
  private request: AbortController | null = null

  getSnapshot = (): SessionState => this.state
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private update(patch: Partial<SessionState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((listener) => listener())
  }

  start = async () => {
    await this.load(this.state.active)
  }
  stop = () => {
    this.request?.abort()
  }
  clearErrors = () => this.update({ errors: [] })

  private recordError(error: unknown) {
    if (error instanceof ApiError)
      this.update({ errors: [error, ...this.state.errors].slice(0, 20) })
  }

  private async run(operation: Operation, action: () => Promise<void>) {
    if (this.state.pending) throw new Error('Hay una operación en curso.')
    this.update({ pending: operation, notice: '' })
    try {
      await action()
    } catch (error) {
      this.recordError(error)
      throw error
    } finally {
      this.update({ pending: null })
    }
  }

  private async load(key: DayKey, success = '', refreshFailure = '') {
    this.request?.abort()
    const controller = new AbortController()
    this.request = controller
    try {
      const day = await getDay(controller.signal, key)
      if (!controller.signal.aborted)
        this.update({
          list: { kind: 'ready', day },
          currency: day.currency,
          notice: success,
        })
    } catch (error) {
      if (!controller.signal.aborted) {
        this.recordError(error)
        this.update({ list: { kind: 'error', error }, notice: refreshFailure })
      }
    }
  }

  private async select(key: DayKey, success?: string, failure?: string) {
    const currency =
      dayUrl(key) === dayUrl(this.state.active) ? this.state.currency : null
    this.update({ active: key, currency, list: { kind: 'loading' } })
    await this.load(key, success, failure)
  }

  refresh = () => this.run('read', () => this.select(this.state.active))

  read = (accountNumber: string, date: string) =>
    this.run('read', () => this.select(validateDayKey(accountNumber, date)))

  open = (
    accountNumber: string,
    date: string,
    amount: string,
    currency: string,
  ) =>
    this.run('open', async () => {
      const key = validateDayKey(accountNumber, date)
      await openDay(key, toBalanceCents(amount), currency)
      await this.select(
        key,
        'Día abierto correctamente.',
        'El día se abrió. No se pudo actualizar la consulta.',
      )
    })

  add = (kind: MovementKind, amount: string, description: string) =>
    this.run('movement', async () => {
      const { active, list } = this.state
      if (list.kind !== 'ready')
        throw new Error('Consulta el día antes de registrar un movimiento.')
      const amountInCents = toCents(amount)
      const text = description.trim()
      if (!text || text.length > 200)
        throw new Error('Ingresa una descripción de hasta 200 caracteres.')
      await addMovement(
        { kind, amountInCents, description: text },
        active,
        list.day.currency,
      )
      await this.select(
        active,
        'Movimiento guardado correctamente.',
        'El movimiento se guardó. No se pudo actualizar la lista.',
      )
    })

  close = (amount: string, currency: string) =>
    this.run('close', async () => {
      const day = await closeDay(
        this.state.active,
        toBalanceCents(amount),
        currency,
      )
      this.request?.abort()
      this.update({
        list: { kind: 'ready', day },
        currency: day.currency,
        notice: 'Día cerrado correctamente.',
      })
    })
}
