import { useEffect, useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { dayUrl } from './accountDay'
import { AccountDaySession } from './accountDaySession'
import { MovementForm } from './MovementForm'
import { MovementList } from './MovementList'
import { ApiErrors, ErrorMessage } from './ApiErrors'
import { DayManagement } from './DayManagement'

export function MovementsPage({
  manualMode = false,
}: {
  manualMode?: boolean
}) {
  const [session] = useState(() => new AccountDaySession())
  const { active, list, currency, notice, errors, pending } =
    useSyncExternalStore(session.subscribe, session.getSnapshot)
  const [tab, setTab] = useState<'movements' | 'day' | 'errors'>('movements')
  const locked = pending !== null

  useEffect(() => {
    void session.start()
    return session.stop
  }, [session])

  return (
    <main>
      <header>
        <p className="eyebrow">Cuenta bancaria</p>
        <h1>Movimientos del día</h1>
        <p className="subtitle">
          Cuenta {active.accountNumber} ·{' '}
          {active.date.split('-').reverse().join('/')}
        </p>
      </header>
      {manualMode && (
        <nav className="tabs" aria-label="Operaciones de cuenta">
          <Button
            variant="ghost"
            type="button"
            disabled={locked}
            aria-pressed={tab === 'movements'}
            onClick={() => setTab('movements')}
          >
            Movimientos
          </Button>
          <Button
            variant="ghost"
            type="button"
            disabled={locked}
            aria-pressed={tab === 'day'}
            onClick={() => setTab('day')}
          >
            Gestión del día
          </Button>
          <Button
            variant="ghost"
            type="button"
            disabled={locked}
            aria-pressed={tab === 'errors'}
            onClick={() => setTab('errors')}
          >
            Errores API {errors.length > 0 && `(${errors.length})`}
          </Button>
        </nav>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {tab === 'movements' && (
        <div className="layout">
          <Card className="card">
            <div className="section-heading">
              <h2>Movimientos</h2>
              <Button
                variant="outline"
                className="secondary"
                onClick={() => void session.refresh()}
                disabled={locked || list.kind === 'loading'}
              >
                Actualizar
              </Button>
            </div>
            {list.kind === 'loading' && (
              <p className="empty" role="status">
                Cargando movimientos…
              </p>
            )}
            {list.kind === 'error' && <ErrorMessage error={list.error} />}
            {list.kind === 'ready' && <MovementList day={list.day} />}
          </Card>
          <Card className="card">
            <h2>Nuevo movimiento</h2>
            <MovementForm
              key={dayUrl(active)}
              currency={currency}
              disabled={locked || list.kind !== 'ready'}
              sending={pending === 'movement'}
              onSubmit={session.add}
            />
          </Card>
        </div>
      )}
      {manualMode && tab === 'day' && (
        <>
          {list.kind === 'error' && <ErrorMessage error={list.error} />}
          {list.kind === 'loading' && (
            <p role="status" className="empty">
              Consultando día…
            </p>
          )}
          <DayManagement
            active={active}
            day={list.kind === 'ready' ? list.day : undefined}
            pending={pending}
            onOpen={session.open}
            onRead={session.read}
            onClose={session.close}
          />
        </>
      )}
      {manualMode && tab === 'errors' && (
        <ApiErrors errors={errors} clear={session.clearErrors} />
      )}
    </main>
  )
}
