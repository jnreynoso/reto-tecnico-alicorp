// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MovementsPage } from '../src/features/movements/MovementsPage'

const emptyDay = {
  accountNumber: '104020010',
  date: '2026-11-16',
  currency: 'PEN',
  status: 'OPEN',
  openingBalanceInCents: 100000,
  calculatedClosingInCents: 100000,
  movements: [],
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })
const deferred = () => {
  let resolve!: (response: Response) => void
  const promise = new Promise<Response>((done) => {
    resolve = done
  })
  return { promise, resolve }
}
async function fill(amount: string, description: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Monto en soles (S/)'), amount)
  await user.type(screen.getByLabelText('Descripción'), description)
  return user
}
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('shows loading, API error, then the empty day after refreshing', async () => {
  const initial = deferred()
  const fetchMock = vi
    .fn()
    .mockReturnValueOnce(initial.promise)
    .mockResolvedValueOnce(json(emptyDay))
  vi.stubGlobal('fetch', fetchMock)
  render(<MovementsPage />)
  expect(screen.queryByRole('button', { name: 'Gestión del día' })).toBeNull()
  expect(screen.getByText('Cargando movimientos…')).toBeTruthy()
  initial.resolve(
    json({ error: { message: 'El día de la cuenta no existe.' } }, 400),
  )
  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    'El día de la cuenta no existe.',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }))
  expect(
    await screen.findByText('Aún no hay movimientos registrados.'),
  ).toBeTruthy()
})

test('sends integer cents once, disables the form while sending and refreshes the list', async () => {
  const post = deferred()
  const movement = {
    kind: 'CREDIT',
    amountInCents: 25000,
    description: 'Cobranza',
  }
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(json(emptyDay))
    .mockReturnValueOnce(post.promise)
    .mockResolvedValueOnce(
      json({
        ...emptyDay,
        calculatedClosingInCents: 125000,
        movements: [movement],
      }),
    )
  vi.stubGlobal('fetch', fetchMock)
  render(<MovementsPage />)
  await screen.findByText('Aún no hay movimientos registrados.')
  const user = await fill('250.00', 'Cobranza')
  await user.dblClick(
    screen.getByRole('button', { name: 'Agregar movimiento' }),
  )
  expect(
    screen.getByRole('button', { name: 'Guardando…' }).closest('fieldset')
      ?.disabled,
  ).toBe(true)
  expect(fetchMock).toHaveBeenCalledTimes(2)
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
    ...movement,
    currency: 'PEN',
  })
  post.resolve(new Response(null, { status: 201 }))
  expect(await screen.findByText('Cobranza')).toBeTruthy()
  expect(screen.getByLabelText('Monto en soles (S/)')).toHaveProperty(
    'value',
    '',
  )
  expect(fetchMock).toHaveBeenCalledTimes(3)
})

test('keeps the typed values when the API rejects a movement', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(json({ ...emptyDay, status: 'CLOSED' }))
    .mockResolvedValueOnce(
      json(
        { error: { message: 'El día ya está cerrado: no admite cambios.' } },
        400,
      ),
    )
  vi.stubGlobal('fetch', fetchMock)
  render(<MovementsPage />)
  await screen.findByText('Cerrado')
  const user = await fill('0,01', 'Cargo')
  await user.click(screen.getByRole('button', { name: 'Agregar movimiento' }))
  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    'El día ya está cerrado: no admite cambios.',
  )
  expect(screen.getByLabelText('Monto en soles (S/)')).toHaveProperty(
    'value',
    '0,01',
  )
  expect(screen.getByLabelText('Descripción')).toHaveProperty('value', 'Cargo')
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).amountInCents).toBe(1)
})

test('a failed refresh after saving allows a GET retry without another POST', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(json(emptyDay))
    .mockResolvedValueOnce(new Response(null, { status: 201 }))
    .mockRejectedValueOnce(new TypeError('Network error'))
    .mockResolvedValueOnce(json(emptyDay))
  vi.stubGlobal('fetch', fetchMock)
  render(<MovementsPage />)
  await screen.findByText('Aún no hay movimientos registrados.')
  const user = await fill('1.2', 'Prueba')
  await user.click(screen.getByRole('button', { name: 'Agregar movimiento' }))
  expect(
    await screen.findByText(
      'El movimiento se guardó. No se pudo actualizar la lista.',
    ),
  ).toBeTruthy()
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).amountInCents).toBe(120)
  await user.click(screen.getByRole('button', { name: 'Actualizar' }))
  await waitFor(() =>
    expect(
      screen.getByText('Aún no hay movimientos registrados.'),
    ).toBeTruthy(),
  )
  expect(
    fetchMock.mock.calls.filter(([, options]) => options?.method === 'POST'),
  ).toHaveLength(1)
})

test('rejects a third decimal before calling the API', async () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(json(emptyDay))
  vi.stubGlobal('fetch', fetchMock)
  render(<MovementsPage />)
  await screen.findByText('Aún no hay movimientos registrados.')
  const user = await fill('1.005', 'Prueba')
  await user.click(screen.getByRole('button', { name: 'Agregar movimiento' }))
  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    'Ingresa un monto con hasta dos decimales.',
  )
  expect(fetchMock).toHaveBeenCalledTimes(1)
})

test('opens a configured day, reports closing discrepancies and makes the closed day visible', async () => {
  const selected = {
    ...emptyDay,
    accountNumber: '104020011',
    openingBalanceInCents: 100000,
    calculatedClosingInCents: 100000,
  }
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      json(
        {
          error: {
            code: 'DAY_NOT_FOUND',
            message: 'El día de la cuenta no existe.',
            details: [],
          },
        },
        400,
      ),
    )
    .mockResolvedValueOnce(new Response(null, { status: 201 }))
    .mockResolvedValueOnce(json(selected))
    .mockResolvedValueOnce(
      json(
        {
          error: {
            code: 'CLOSING_BALANCE_MISMATCH',
            message: 'El saldo informado no coincide con el saldo calculado.',
            details: ['Faltante: 1000 centavos PEN.'],
          },
        },
        400,
      ),
    )
    .mockResolvedValueOnce(json({ ...selected, status: 'CLOSED' }, 201))
  vi.stubGlobal('fetch', fetchMock)
  const user = userEvent.setup()
  render(<MovementsPage manualMode />)
  await screen.findByRole('alert')
  await user.click(screen.getByRole('button', { name: 'Gestión del día' }))
  await user.clear(screen.getByLabelText('Número de cuenta'))
  await user.type(screen.getByLabelText('Número de cuenta'), '104020011')
  await user.click(screen.getByRole('button', { name: 'Abrir día' }))
  expect(await screen.findByText('Día abierto correctamente.')).toBeTruthy()
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
    accountNumber: '104020011',
    date: '2026-11-16',
    openingBalanceInCents: 100000,
    currency: 'PEN',
  })
  expect(fetchMock.mock.calls[2][0]).toBe(
    '/v1/account-days/104020011/2026-11-16',
  )
  const balance = screen.getByLabelText('Saldo final informado por el banco')
  await user.type(balance, '990.00')
  await user.click(screen.getByRole('button', { name: 'Cerrar día' }))
  expect(await screen.findByText('Faltante: 1000 centavos PEN.')).toBeTruthy()
  expect(screen.getByText('Abierto')).toBeTruthy()
  await user.clear(balance)
  await user.type(balance, '1000.00')
  await user.click(screen.getByRole('button', { name: 'Cerrar día' }))
  expect(await screen.findByText('Día cerrado correctamente.')).toBeTruthy()
  expect(JSON.parse(fetchMock.mock.calls[4][1].body)).toEqual({
    closingBalanceInCents: 100000,
    currency: 'PEN',
  })
  await user.click(screen.getByRole('button', { name: /^Movimientos$/ }))
  expect(screen.getByText('Cerrado')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Errores API (2)' }))
  expect(screen.getByText('Faltante: 1000 centavos PEN.')).toBeTruthy()
})

test('keeps manual tabs and another mutation disabled until the pending operation finishes', async () => {
  const post = deferred()
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(json(emptyDay))
    .mockReturnValueOnce(post.promise)
    .mockResolvedValueOnce(json(emptyDay))
  vi.stubGlobal('fetch', fetchMock)
  render(<MovementsPage manualMode />)
  await screen.findByText('Aún no hay movimientos registrados.')
  const user = await fill('10.00', 'Abono')
  await user.click(screen.getByRole('button', { name: 'Agregar movimiento' }))
  const management = screen.getByRole('button', {
    name: 'Gestión del día',
  }) as HTMLButtonElement
  expect(management.disabled).toBe(true)
  await user.click(management)
  expect(screen.queryByText('Abrir o consultar un día')).toBeNull()
  expect(fetchMock).toHaveBeenCalledTimes(2)
  post.resolve(new Response(null, { status: 201 }))
  await screen.findByText('Movimiento guardado correctamente.')
  await waitFor(() => expect(management.disabled).toBe(false))
  await user.click(management)
  expect(screen.getByText('Abrir o consultar un día')).toBeTruthy()
})

test('preserves the loaded currency while refreshing and disables movement input until ready', async () => {
  const refresh = deferred()
  const usdDay = { ...emptyDay, currency: 'USD' }
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(json(usdDay))
    .mockReturnValueOnce(refresh.promise)
  vi.stubGlobal('fetch', fetchMock)
  render(<MovementsPage />)
  await screen.findByText('Aún no hay movimientos registrados.')
  await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }))
  expect(
    screen.getByLabelText('Monto (USD)').closest('fieldset')?.disabled,
  ).toBe(true)
  expect(screen.queryByLabelText('Monto en soles (S/)')).toBeNull()
  refresh.resolve(json(usdDay))
  await waitFor(() =>
    expect(
      screen.getByLabelText('Monto (USD)').closest('fieldset')?.disabled,
    ).toBe(false),
  )
})
