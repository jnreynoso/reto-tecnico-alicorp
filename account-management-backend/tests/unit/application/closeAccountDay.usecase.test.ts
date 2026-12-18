import { CloseAccountDay, OpenAccountDay } from '@application/usecases/index.js';
import { InMemoryAccountDayRepository } from '@infrastructure/repository/inMemoryAccountDay.repository.js';

const COMMAND = {
  accountNumber: '104020010',
  date: '2026-11-16',
  currency: 'PEN',
  closingBalanceInCents: 100_000,
};

describe('CloseAccountDay', () => {
  it('writes only a successful close', async () => {
    const accountDayRepository = new InMemoryAccountDayRepository();
    const close = new CloseAccountDay({ accountDayRepository });
    await expect(close.execute(COMMAND)).rejects.toMatchObject({ code: 'DAY_NOT_FOUND' });
    await new OpenAccountDay({ accountDayRepository }).execute({
      ...COMMAND,
      openingBalanceInCents: 100_000,
    });
    const save = jest.spyOn(accountDayRepository, 'save');
    await expect(
      close.execute({ ...COMMAND, closingBalanceInCents: 99_000 }),
    ).rejects.toMatchObject({ code: 'CLOSING_BALANCE_MISMATCH' });
    await expect(close.execute({ ...COMMAND, currency: 'USD' })).rejects.toMatchObject({
      code: 'CURRENCY_MISMATCH',
    });
    expect(save).not.toHaveBeenCalled();
    expect((await accountDayRepository.find(COMMAND.accountNumber, COMMAND.date))?.status).toBe(
      'OPEN',
    );
    await expect(close.execute(COMMAND)).resolves.toMatchObject({ status: 'CLOSED' });
    expect(save).toHaveBeenCalledTimes(1);
    expect((await accountDayRepository.find(COMMAND.accountNumber, COMMAND.date))?.status).toBe(
      'CLOSED',
    );
    await expect(close.execute(COMMAND)).rejects.toMatchObject({ code: 'DAY_CLOSED' });
    expect(save).toHaveBeenCalledTimes(1);
  });
});
