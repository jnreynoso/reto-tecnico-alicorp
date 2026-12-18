import type { AccountDay } from '@domain/aggregates/index.js';

/** Loads and stores the day of an account. */
export interface AccountDayRepository {
  /** The day as it stands; `undefined` when it does not exist. */
  find(accountNumber: string, date: string): Promise<AccountDay | undefined>;
  /** Creates a new day or saves a previously read snapshot, rejecting duplicate or stale writes. */
  save(day: AccountDay): Promise<void>;
}
