import { toAccountDayItem, type AccountDayItem } from '@application/models/index.js';
import type { AccountDayRepository } from '@application/repository/index.js';
import { AccountDayError } from '@domain/errors/index.js';
import { Money } from '@domain/value-objects/index.js';

export interface CloseAccountDayDependencies {
  accountDayRepository: AccountDayRepository;
}

export class CloseAccountDay {
  constructor(private readonly _dependencies: CloseAccountDayDependencies) {}

  async execute(command: {
    accountNumber: string;
    date: string;
    closingBalanceInCents: number;
    currency: string;
  }): Promise<AccountDayItem> {
    const { accountDayRepository } = this._dependencies;
    const day = await accountDayRepository.find(command.accountNumber, command.date);
    if (day === undefined) {
      throw new AccountDayError('DAY_NOT_FOUND', [
        `La cuenta ${command.accountNumber} no tiene el día ${command.date}.`,
      ]);
    }
    day.close(Money.of(command.closingBalanceInCents, command.currency));
    await accountDayRepository.save(day);
    return toAccountDayItem(day);
  }
}
