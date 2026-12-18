import { ApiError, errorMessage } from './accountDay'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export function ErrorMessage({ error }: { error: unknown }) {
  return (
    <div className="error">
      <p role="alert">{errorMessage(error)}</p>
      {error instanceof ApiError && (
        <>
          <small>
            HTTP {error.status} · {error.code}
            {error.source === 'client' && ' (diagnóstico del cliente)'}
          </small>
          {error.details.length > 0 && (
            <ul>
              {error.details.map((detail, index) => (
                <li key={index}>{detail}</li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

export function ApiErrors({
  errors,
  clear,
}: {
  errors: readonly ApiError[]
  clear: () => void
}) {
  return (
    <Card className="card">
      <div className="section-heading">
        <h2>Errores de la API</h2>
        <Button
          variant="outline"
          className="secondary"
          onClick={clear}
          disabled={!errors.length}
        >
          Limpiar historial
        </Button>
      </div>
      {!errors.length && (
        <p className="empty">Todavía no se han recibido errores de la API.</p>
      )}
      <div className="error-history">
        {errors.map((error, index) => (
          <article key={index} className="api-error-entry">
            <div className="endpoint">
              <strong>{error.method}</strong> {error.path}
            </div>
            <ErrorMessage error={error} />
          </article>
        ))}
      </div>
    </Card>
  )
}
