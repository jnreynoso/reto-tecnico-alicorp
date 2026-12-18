import type { AccountDayRepository } from '@application/repository/index.js';
import { AccountDay } from '@domain/aggregates/index.js';
import { AccountDayError } from '@domain/errors/index.js';

/**
 * Keeps the days in memory: the small project has no database. It keeps a copy of each day it starts with and gives a
 * new copy when a day is read, as a database does: a change to a day that was not stored is not kept.
 */
export class InMemoryAccountDayRepository implements AccountDayRepository {
  private readonly _days = new Map<string, AccountDay>();
  private readonly _snapshots = new WeakMap<AccountDay, AccountDay>();

  constructor(days: readonly AccountDay[] = []) {
    for (const day of days) {
      this._days.set(this.keyOf(day.accountNumber, day.date), this.copyOf(day));
    }
  }

  find(accountNumber: string, date: string): Promise<AccountDay | undefined> {
    const stored = this._days.get(this.keyOf(accountNumber, date));
    if (stored === undefined) return Promise.resolve(undefined);
    const snapshot = this.copyOf(stored);
    this._snapshots.set(snapshot, stored);
    return Promise.resolve(snapshot);
  }

  save(day: AccountDay): Promise<void> {
    const key = this.keyOf(day.accountNumber, day.date);
    const stored = this._days.get(key);
    const expected = this._snapshots.get(day);
    // The compare and replacement are synchronous within one process.
    if (stored !== expected) {
      const code = expected === undefined ? 'DAY_ALREADY_EXISTS' : 'DAY_MODIFIED';
      return Promise.reject(
        new AccountDayError(code, [`La cuenta ${day.accountNumber}, día ${day.date}.`]),
      );
    }
    const snapshot = this.copyOf(day);
    this._days.set(key, snapshot);
    this._snapshots.set(day, snapshot);
    return Promise.resolve();
  }

  private keyOf(accountNumber: string, date: string): string {
    return `${accountNumber}|${date}`;
  }

  private copyOf(day: AccountDay): AccountDay {
    return AccountDay.read({
      accountNumber: day.accountNumber,
      date: day.date,
      openingBalance: day.openingBalance,
      movements: day.movements,
      status: day.status,
    });
  }
}
