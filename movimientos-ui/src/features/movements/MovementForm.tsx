import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { MovementKind } from './accountDay'
import { ErrorMessage } from './ApiErrors'

interface Props {
  currency: string | null
  disabled: boolean
  sending: boolean
  onSubmit: (
    kind: MovementKind,
    amount: string,
    description: string,
  ) => Promise<void>
}

export function MovementForm({ currency, disabled, sending, onSubmit }: Props) {
  const [kind, setKind] = useState<MovementKind>('CREDIT')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<unknown>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled) return
    setError(null)
    try {
      await onSubmit(kind, amount, description)
      setAmount('')
      setDescription('')
      setKind('CREDIT')
    } catch (error) {
      setError(error)
    }
  }

  return (
    <form onSubmit={submit} className="form" aria-busy={sending}>
      <fieldset disabled={disabled}>
        <Label htmlFor="kind">Tipo de movimiento</Label>
        <select
          id="kind"
          value={kind}
          onChange={(event) => setKind(event.target.value as MovementKind)}
        >
          <option value="CREDIT">Abono</option>
          <option value="DEBIT">Cargo</option>
        </select>
        <Label htmlFor="amount">
          {currency === 'PEN'
            ? 'Monto en soles (S/)'
            : currency
              ? `Monto (${currency})`
              : 'Monto'}
        </Label>
        <Input
          id="amount"
          inputMode="decimal"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="0,00"
          required
        />
        <Label htmlFor="description">Descripción</Label>
        <Input
          id="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={200}
          placeholder="Ej. Cobranza"
          required
        />
        <Button className="primary" type="submit">
          {sending ? 'Guardando…' : 'Agregar movimiento'}
        </Button>
      </fieldset>
      {error !== null && <ErrorMessage error={error} />}
    </form>
  )
}
