import { AddMovement, OpenAccountDay } from '@application/usecases/index.js';
import { InMemoryAccountDayRepository } from '@infrastructure/repository/inMemoryAccountDay.repository.js';

describe('Account day persistence', () => {
  it('stores movements only for the selected account and date', async () => {
    const accountDayRepository = new InMemoryAccountDayRepository();
    const open = new OpenAccountDay({ accountDayRepository });
    const add = new AddMovement({ accountDayRepository });
    const command = {
      accountNumber: '104020010',
      date: '2026-11-16',
      currency: 'PEN',
      openingBalanceInCents: 100_000,
    };
    await open.execute(command);
    await open.execute({ ...command, accountNumber: '104020011' });
    await open.execute({ ...command, date: '2026-11-17' });
    const movement = {
      accountNumber: command.accountNumber,
      date: command.date,
      kind: 'CREDIT' as const,
      amountInCents: 25_000,
      currency: 'PEN',
      description: 'Cobranza',
    };
    const save = jest.spyOn(accountDayRepository, 'save');
    await add.execute(movement);
    expect(save).toHaveBeenCalledTimes(1);
    await expect(add.execute({ ...movement, currency: 'USD' })).rejects.toMatchObject({
      code: 'CURRENCY_MISMATCH',
    });
    await expect(open.execute(command)).rejects.toMatchObject({ code: 'DAY_ALREADY_EXISTS' });
    expect(save).toHaveBeenCalledTimes(1);
    expect(
      (await accountDayRepository.find(command.accountNumber, command.date))?.calculatedClosing
        .cents,
    ).toBe(125_000);
    expect(
      (await accountDayRepository.find('104020011', command.date))?.calculatedClosing.cents,
    ).toBe(100_000);
    expect(
      (await accountDayRepository.find(command.accountNumber, '2026-11-17'))?.calculatedClosing
        .cents,
    ).toBe(100_000);
  });
});
