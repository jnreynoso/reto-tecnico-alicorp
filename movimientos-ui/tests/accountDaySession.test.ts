import { afterEach, expect, test, vi } from 'vitest'
import { AccountDaySession } from '../src/features/movements/accountDaySession'
import { DEFAULT_DAY } from '../src/features/movements/accountDay'

const day = {
  ...DEFAULT_DAY,
  currency: 'PEN',
  status: 'OPEN',
  openingBalanceInCents: 100,
  calculatedClosingInCents: 100,
  movements: [],
}
const response = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200 })
afterEach(() => {
  vi.unstubAllGlobals()
})

test('rejects another command while a movement is in flight, independently of UI mounts', async () => {
  let finish!: (response: Response) => void
  const post = new Promise<Response>((resolve) => {
    finish = resolve
  })
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(response(day))
    .mockReturnValueOnce(post)
    .mockResolvedValueOnce(response(day))
  vi.stubGlobal('fetch', fetchMock)
  const session = new AccountDaySession()
  await session.start()
  const sending = session.add('CREDIT', '0,01', 'Abono')
  expect(session.getSnapshot().pending).toBe('movement')
  await expect(session.close('1.00', 'PEN')).rejects.toThrow(
    'Hay una operación en curso.',
  )
  await expect(session.add('CREDIT', '0,01', 'Abono')).rejects.toThrow(
    'Hay una operación en curso.',
  )
  expect(fetchMock).toHaveBeenCalledTimes(2)
  finish(new Response(null, { status: 201 }))
  await sending
  expect(session.getSnapshot().pending).toBeNull()
})

test('ignores an obsolete read and does not trust a response with another account', async () => {
  let finish!: (response: Response) => void
  const oldRead = new Promise<Response>((resolve) => {
    finish = resolve
  })
  const newDay = { ...day, accountNumber: '104020011', currency: 'USD' }
  const fetchMock = vi
    .fn()
    .mockReturnValueOnce(oldRead)
    .mockResolvedValueOnce(response(newDay))
    .mockResolvedValueOnce(response(day))
  vi.stubGlobal('fetch', fetchMock)
  const session = new AccountDaySession()
  const initial = session.start()
  await session.read(newDay.accountNumber, newDay.date)
  finish(response(day))
  await initial
  expect(session.getSnapshot().list).toEqual({ kind: 'ready', day: newDay })
  await session.refresh()
  expect(session.getSnapshot().list.kind).toBe('error')
  expect(session.getSnapshot().errors[0]).toMatchObject({
    code: 'INVALID_RESPONSE',
    source: 'client',
  })
  expect(session.getSnapshot().currency).toBe('USD')
})
