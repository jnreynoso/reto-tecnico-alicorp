import { AccountDayError } from '@domain/errors/index.js';
import { Movement } from '@domain/entities/index.js';
import type { Money } from '@domain/value-objects/index.js';

export type AccountDayStatus = 'OPEN' | 'CLOSED';

export interface AccountDayInput {
  accountNumber: string;
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** The balance the day starts with, in the currency of the account. */
  openingBalance: Money;
  movements?: readonly Movement[];
  status?: AccountDayStatus;
}

/**
 * A day of a bank account: it starts with a balance, collects the movements of the day and, when the bank reports its
 * closing balance, is closed. While it is open it changes only through its methods.
 */
export class AccountDay {
  readonly accountNumber: string;
  readonly date: string;
  readonly openingBalance: Money;
  private readonly _movements: Movement[];
  private _status: AccountDayStatus;

  private constructor(input: AccountDayInput) {
    if (!/^\d{6,20}$/.test(input.accountNumber) || !AccountDay.isValidDate(input.date)) {
      throw new AccountDayError('INVALID_ACCOUNT_DAY', ['Revisa el número de cuenta y la fecha.']);
    }
    this.accountNumber = input.accountNumber;
    this.date = input.date;
    this.openingBalance = input.openingBalance;
    this._movements = (input.movements ?? []).map(
      (movement) => new Movement(movement.kind, movement.amount, movement.description),
    );
    if (!['OPEN', 'CLOSED'].includes(input.status ?? 'OPEN')) {
      throw new AccountDayError('INVALID_ACCOUNT_DAY', ['El estado del día no es válido.']);
    }
    this._status = input.status ?? 'OPEN';
    // Reject inconsistent snapshots as soon as they are rehydrated.
    void this.calculatedClosing;
  }

  /** A day that starts now: open and without movements. */
  static open(
    input: Pick<AccountDayInput, 'accountNumber' | 'date' | 'openingBalance'>,
  ): AccountDay {
    return new AccountDay({
      accountNumber: input.accountNumber,
      date: input.date,
      openingBalance: input.openingBalance,
    });
  }

  /** A day as its repository read it. */
  static read(input: AccountDayInput): AccountDay {
    return new AccountDay(input);
  }

  get movements(): readonly Movement[] {
    return Object.freeze([...this._movements]);
  }

  get status(): AccountDayStatus {
    return this._status;
  }

  /** The opening balance plus the credits minus the debits. */
  get calculatedClosing(): Money {
    return this._movements.reduce(
      (balance, movement) => this.applyMovement(balance, movement),
      this.openingBalance,
    );
  }

  /**
   * Adds a movement of the day.
   * @throws AccountDayError with DAY_CLOSED or CURRENCY_MISMATCH.
   */
  addMovement(movement: Movement): void {
    this.assertOpen();
    const accepted = new Movement(movement.kind, movement.amount, movement.description);
    this.applyMovement(this.calculatedClosing, accepted);
    this._movements.push(accepted);
  }

  private applyMovement(balance: Money, movement: Movement): Money {
    if (movement.amount.currency !== this.openingBalance.currency) {
      throw new AccountDayError('CURRENCY_MISMATCH', [
        `La cuenta está en ${this.openingBalance.currency} y el movimiento en ${movement.amount.currency}.`,
      ]);
    }
    return movement.kind === 'CREDIT'
      ? balance.plus(movement.amount)
      : balance.minus(movement.amount);
  }

  /** Closes the day only when the reported balance matches the calculated balance. */
  close(reportedBalance: Money): void {
    this.assertOpen();
    const difference = reportedBalance.differenceInCents(this.calculatedClosing);
    if (difference !== 0n) {
      const direction = difference < 0n ? 'Faltante' : 'Excedente';
      const absolute = difference < 0n ? -difference : difference;
      throw new AccountDayError('CLOSING_BALANCE_MISMATCH', [
        `${direction}: ${absolute} centavos ${reportedBalance.currency}.`,
      ]);
    }
    this._status = 'CLOSED';
  }

  /** A real calendar day with the textual representation used by the API. */
  static isValidDate(date: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')) return false;
    const parsed = new Date(`${date}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
  }

  private assertOpen(): void {
    if (this._status === 'CLOSED') {
      throw new AccountDayError('DAY_CLOSED', [
        `El día ${this.date} de la cuenta ${this.accountNumber}.`,
      ]);
    }
  }
}
