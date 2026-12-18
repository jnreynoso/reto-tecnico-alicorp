import { formatMoney, type AccountDay, type Movement } from './accountDay'

function MovementRow({
  movement,
  currency,
}: {
  movement: Movement
  currency: string
}) {
  const credit = movement.kind === 'CREDIT'
  return (
    <tr>
      <td>{movement.description}</td>
      <td>
        <span className={`kind ${credit ? 'credit' : 'debit'}`}>
          {credit ? 'Abono' : 'Cargo'}
        </span>
      </td>
      <td className={`amount ${credit ? 'credit-text' : ''}`}>
        {credit ? '+' : '−'}
        {formatMoney(movement.amountInCents, currency)}
      </td>
    </tr>
  )
}
export function MovementList({ day }: { day: AccountDay }) {
  return (
    <>
      <div className="balances">
        <div>
          <span>Saldo inicial</span>
          <strong>
            {formatMoney(day.openingBalanceInCents, day.currency)}
          </strong>
        </div>
        <div>
          <span>Saldo calculado</span>
          <strong>
            {formatMoney(day.calculatedClosingInCents, day.currency)}
          </strong>
        </div>
        <div>
          <span>Estado del día</span>
          <strong className="status">
            {day.status === 'OPEN' ? 'Abierto' : 'Cerrado'}
          </strong>
        </div>
      </div>
      {day.movements.length === 0 ? (
        <p className="empty">Aún no hay movimientos registrados.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Descripción</th>
                <th>Tipo</th>
                <th className="amount">Monto</th>
              </tr>
            </thead>
            <tbody>
              {day.movements.map((movement, index) => (
                <MovementRow
                  key={index}
                  movement={movement}
                  currency={day.currency}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
