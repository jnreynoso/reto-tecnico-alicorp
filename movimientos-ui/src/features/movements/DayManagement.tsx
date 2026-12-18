import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatMoney, type AccountDay, type DayKey } from './accountDay'
import { ErrorMessage } from './ApiErrors'
import type { Operation } from './accountDaySession'

interface Props {
  active: DayKey
  day?: AccountDay
  pending: Operation | null
  onOpen: (
    accountNumber: string,
    date: string,
    amount: string,
    currency: string,
  ) => Promise<void>
  onRead: (accountNumber: string, date: string) => Promise<void>
  onClose: (amount: string, currency: string) => Promise<void>
}

export function DayManagement({
  active,
  day,
  pending,
  onOpen,
  onRead,
  onClose,
}: Props) {
  const [accountNumber, setAccountNumber] = useState(active.accountNumber)
  const [date, setDate] = useState(active.date)
  const [openingBalance, setOpeningBalance] = useState('1000.00')
  const [currency, setCurrency] = useState(day?.currency ?? 'PEN')
  const [reportedBalance, setReportedBalance] = useState('')
  const [closingCurrency, setClosingCurrency] = useState<string | null>(null)
  const [openingError, setOpeningError] = useState<unknown>(null)
  const [closingError, setClosingError] = useState<unknown>(null)
  const busy = pending

  async function run(
    action: () => Promise<void>,
    setError: (error: unknown) => void,
  ) {
    if (pending) return
    setError(null)
    try {
      await action()
    } catch (error) {
      setError(error)
    }
  }

  function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(async () => {
      await onOpen(accountNumber, date, openingBalance, currency)
      setReportedBalance('')
      setClosingCurrency(null)
      setClosingError(null)
    }, setOpeningError)
  }

  function read() {
    void run(async () => {
      setReportedBalance('')
      setClosingCurrency(null)
      setClosingError(null)
      await onRead(accountNumber, date)
    }, setOpeningError)
  }

  function close(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void run(
      () => onClose(reportedBalance, closingCurrency ?? day?.currency ?? 'PEN'),
      setClosingError,
    )
  }

  return (
    <div className="layout">
      <Card className="card">
        <h2>Abrir o consultar un día</h2>
        <form onSubmit={open} aria-busy={busy === 'open'}>
          <fieldset disabled={busy !== null}>
            <Label htmlFor="account-number">Número de cuenta</Label>
            <Input
              id="account-number"
              value={accountNumber}
              onChange={(event) => setAccountNumber(event.target.value)}
              inputMode="numeric"
              required
            />
            <Label htmlFor="account-date">Fecha</Label>
            <Input
              id="account-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
            <Label htmlFor="opening-balance">
              Saldo inicial en moneda seleccionada
            </Label>
            <Input
              id="opening-balance"
              inputMode="decimal"
              value={openingBalance}
              onChange={(event) => setOpeningBalance(event.target.value)}
              required
            />
            <Label htmlFor="opening-currency">Moneda (tres letras)</Label>
            <Input
              id="opening-currency"
              value={currency}
              onChange={(event) =>
                setCurrency(event.target.value.toUpperCase())
              }
              maxLength={3}
              pattern="[A-Z]{3}"
              required
            />
            <div className="actions">
              <Button className="primary" type="submit">
                {busy === 'open' ? 'Abriendo…' : 'Abrir día'}
              </Button>
              <Button
                variant="outline"
                className="secondary"
                type="button"
                onClick={read}
              >
                {busy === 'read' ? 'Consultando…' : 'Leer día'}
              </Button>
            </div>
          </fieldset>
        </form>
        {openingError !== null && <ErrorMessage error={openingError} />}
        {day && (
          <details className="day-json">
            <summary>Ver respuesta JSON del día</summary>
            <pre>{JSON.stringify(day, null, 2)}</pre>
          </details>
        )}
      </Card>
      <Card className="card">
        <h2>Cerrar el día</h2>
        <p className="subtitle">
          Cuenta activa {active.accountNumber} · {active.date}
        </p>
        {day && (
          <div className="balances">
            <div>
              <span>Saldo calculado</span>
              <strong>
                {formatMoney(day.calculatedClosingInCents, day.currency)}
              </strong>
            </div>
            <div>
              <span>Estado</span>
              <strong>{day.status === 'OPEN' ? 'Abierto' : 'Cerrado'}</strong>
            </div>
          </div>
        )}
        <form onSubmit={close} aria-busy={busy === 'close'}>
          <fieldset disabled={busy !== null}>
            <Label htmlFor="closing-balance">
              Saldo final informado por el banco
            </Label>
            <Input
              id="closing-balance"
              inputMode="decimal"
              value={reportedBalance}
              onChange={(event) => setReportedBalance(event.target.value)}
              placeholder="1150.00"
              required
            />
            <Label htmlFor="closing-currency">Moneda del cierre</Label>
            <Input
              id="closing-currency"
              value={closingCurrency ?? day?.currency ?? 'PEN'}
              onChange={(event) =>
                setClosingCurrency(event.target.value.toUpperCase())
              }
              maxLength={3}
              pattern="[A-Z]{3}"
              required
            />
            <Button className="primary" type="submit">
              {busy === 'close' ? 'Cerrando…' : 'Cerrar día'}
            </Button>
          </fieldset>
        </form>
        {closingError !== null && <ErrorMessage error={closingError} />}
      </Card>
    </div>
  )
}
