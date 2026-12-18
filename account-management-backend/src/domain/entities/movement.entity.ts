import type { Money } from '@domain/value-objects/index.js';
import { AccountDayError } from '@domain/errors/index.js';

/** A credit puts money into the account and a debit takes it out. */
export const MOVEMENT_KINDS = ['CREDIT', 'DEBIT'] as const;

export type MovementKind = (typeof MOVEMENT_KINDS)[number];

/** A movement of an account in a day, as the bank reported it. */
export class Movement {
  constructor(
    readonly kind: MovementKind,
    readonly amount: Money,
    readonly description: string,
  ) {
    if (!MOVEMENT_KINDS.includes(kind)) {
      throw new AccountDayError('INVALID_MOVEMENT', ['El tipo debe ser CREDIT o DEBIT.']);
    }
    if (amount.cents < 1) {
      throw new AccountDayError('INVALID_AMOUNT', ['El movimiento debe tener un monto positivo.']);
    }
    if (description.trim().length === 0 || description.length > 200) {
      throw new AccountDayError('INVALID_MOVEMENT', [
        'La descripción debe contener entre 1 y 200 caracteres.',
      ]);
    }
    Object.freeze(this);
  }
}
