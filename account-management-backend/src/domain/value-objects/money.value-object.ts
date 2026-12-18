import { AccountDayError } from '@domain/errors/index.js';

/** An amount of money in whole cents of one currency. It never changes: every operation answers a new one. */
export class Money {
  private constructor(
    readonly cents: number,
    readonly currency: string,
  ) {
    Object.freeze(this);
  }

  /** @throws AccountDayError with INVALID_AMOUNT when the cents are not a whole number. */
  static of(cents: number, currency: string): Money {
    if (!Number.isSafeInteger(cents)) {
      throw new AccountDayError('INVALID_AMOUNT', [`${cents} no son centavos enteros seguros.`]);
    }
    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new AccountDayError('INVALID_CURRENCY', [currency]);
    }
    return new Money(cents, currency);
  }

  static zero(currency: string): Money {
    return Money.of(0, currency);
  }

  /** @throws AccountDayError with CURRENCY_MISMATCH when the other one is in another currency. */
  plus(other: Money): Money {
    this.assertSameCurrency(other);
    return Money.of(this.cents + other.cents, this.currency);
  }

  /** @throws AccountDayError with CURRENCY_MISMATCH when the other one is in another currency. */
  minus(other: Money): Money {
    this.assertSameCurrency(other);
    return Money.of(this.cents - other.cents, this.currency);
  }

  /** Exact difference, even if two valid balances are at opposite ends of the safe integer range. */
  differenceInCents(other: Money): bigint {
    this.assertSameCurrency(other);
    return BigInt(this.cents) - BigInt(other.cents);
  }

  isZero(): boolean {
    return this.cents === 0;
  }

  private assertSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new AccountDayError('CURRENCY_MISMATCH', [`${this.currency} y ${other.currency}.`]);
    }
  }
}
