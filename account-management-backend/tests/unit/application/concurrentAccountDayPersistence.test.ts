import { AddMovement, CloseAccountDay, OpenAccountDay } from '@application/usecases/index.js';
import { InMemoryAccountDayRepository } from '@infrastructure/repository/inMemoryAccountDay.repository.js';

const DAY = { accountNumber: '104020010', date: '2026-11-16', currency: 'PEN' };
const MOVEMENT = { ...DAY, kind: 'CREDIT' as const, amountInCents: 10, description: 'Abono' };

describe('Concurrent writes to the same account day', () => {
  it('permits only one opening and preserves the winning balance', async () => {
    const accountDayRepository = new InMemoryAccountDayRepository();
    const open = new OpenAccountDay({ accountDayRepository });
    const results = await Promise.allSettled([
      open.execute({ ...DAY, openingBalanceInCents: 100 }),
      open.execute({ ...DAY, openingBalanceInCents: 200 }),
    ]);
    expect(results[0]).toMatchObject({ status: 'fulfilled' });
    expect(results[1]).toMatchObject({
      status: 'rejected',
      reason: { code: 'DAY_ALREADY_EXISTS' },
    });
    expect(
      (await accountDayRepository.find(DAY.accountNumber, DAY.date))?.openingBalance.cents,
    ).toBe(100);
  });

  it('rejects stale movements and permits retry without losing a successful write', async () => {
    const accountDayRepository = new InMemoryAccountDayRepository();
    await new OpenAccountDay({ accountDayRepository }).execute({
      ...DAY,
      openingBalanceInCents: 100,
    });
    const add = new AddMovement({ accountDayRepository });
    const second = { ...MOVEMENT, amountInCents: 20 };
    const results = await Promise.allSettled([add.execute(MOVEMENT), add.execute(second)]);
    expect(results[0]).toMatchObject({ status: 'fulfilled' });
    expect(results[1]).toMatchObject({ status: 'rejected', reason: { code: 'DAY_MODIFIED' } });
    await add.execute(second);
    expect(
      (await accountDayRepository.find(DAY.accountNumber, DAY.date))?.calculatedClosing.cents,
    ).toBe(130);
  });

  it('cannot undo a close with a stale movement', async () => {
    const accountDayRepository = new InMemoryAccountDayRepository();
    await new OpenAccountDay({ accountDayRepository }).execute({
      ...DAY,
      openingBalanceInCents: 100,
    });
    const close = new CloseAccountDay({ accountDayRepository });
    const add = new AddMovement({ accountDayRepository });
    const results = await Promise.allSettled([
      close.execute({ ...DAY, closingBalanceInCents: 100 }),
      add.execute(MOVEMENT),
    ]);
    expect(results[0]).toMatchObject({ status: 'fulfilled' });
    expect(results[1]).toMatchObject({ status: 'rejected', reason: { code: 'DAY_MODIFIED' } });
    const day = await accountDayRepository.find(DAY.accountNumber, DAY.date);
    expect(day?.status).toBe('CLOSED');
    expect(day?.movements).toHaveLength(0);
  });
});
