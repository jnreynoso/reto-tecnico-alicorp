import { AccountDay, type AccountDayInput } from '@domain/aggregates/index.js';
import { Movement } from '@domain/entities/index.js';
import { Money } from '@domain/value-objects/index.js';

const INPUT = {
  accountNumber: '104020010',
  date: '2026-11-16',
  openingBalance: Money.of(100, 'PEN'),
};

describe('Account day invariants and exact amounts', () => {
  it('rejects an overflowing movement before changing a day', () => {
    const day = AccountDay.open({
      ...INPUT,
      openingBalance: Money.of(Number.MAX_SAFE_INTEGER, 'PEN'),
    });
    expect(() => day.addMovement(new Movement('CREDIT', Money.of(2, 'PEN'), 'Abono'))).toThrow(
      expect.objectContaining({ code: 'INVALID_AMOUNT' }) as Error,
    );
    expect(day.movements).toHaveLength(0);
    expect(day.calculatedClosing.cents).toBe(Number.MAX_SAFE_INTEGER);
    expect(() => day.close(Money.of(Number.MAX_SAFE_INTEGER - 1, 'PEN'))).toThrow(
      expect.objectContaining({ code: 'CLOSING_BALANCE_MISMATCH' }) as Error,
    );
    expect(day.status).toBe('OPEN');
    day.close(Money.of(Number.MAX_SAFE_INTEGER, 'PEN'));
    expect(day.status).toBe('CLOSED');
  });

  it('reports an exact difference even when it exceeds the safe integer range', () => {
    const day = AccountDay.open({
      ...INPUT,
      openingBalance: Money.of(Number.MAX_SAFE_INTEGER, 'PEN'),
    });
    expect(() => day.close(Money.of(-Number.MAX_SAFE_INTEGER, 'PEN'))).toThrow(
      expect.objectContaining({
        code: 'CLOSING_BALANCE_MISMATCH',
        details: ['Faltante: 18014398509481982 centavos PEN.'],
      }) as Error,
    );
    expect(day.status).toBe('OPEN');
  });

  it.each([-10, 0])('refuses a movement of %i cents', (cents) => {
    expect(() => new Movement('CREDIT', Money.of(cents, 'PEN'), 'Abono')).toThrow(
      expect.objectContaining({ code: 'INVALID_AMOUNT' }) as Error,
    );
  });

  it('opens an empty day regardless of structurally compatible extra fields', () => {
    const input: AccountDayInput = {
      ...INPUT,
      status: 'CLOSED',
      movements: [new Movement('DEBIT', Money.of(1, 'USD'), 'Cargo')],
    };
    const day = AccountDay.open(input);
    expect(day.status).toBe('OPEN');
    expect(day.movements).toHaveLength(0);
    expect(() => AccountDay.read(input)).toThrow(
      expect.objectContaining({ code: 'CURRENCY_MISMATCH' }) as Error,
    );
  });

  it('does not expose its mutable movement collection', () => {
    const day = AccountDay.open(INPUT);
    day.addMovement(new Movement('CREDIT', Money.of(1, 'PEN'), 'Abono'));
    const snapshot = day.movements;
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot[0])).toBe(true);
    expect(Object.isFrozen(snapshot[0]?.amount)).toBe(true);
    day.addMovement(new Movement('CREDIT', Money.of(2, 'PEN'), 'Otro abono'));
    expect(snapshot).toHaveLength(1);
    expect(day.movements).toHaveLength(2);
  });

  it.each(['2026-99-99', '2026-02-29', '0000-01-01'])(
    'rejects invalid calendar date %s',
    (date) => {
      expect(() => AccountDay.open({ ...INPUT, date })).toThrow(
        expect.objectContaining({ code: 'INVALID_ACCOUNT_DAY' }) as Error,
      );
    },
  );

  it('accepts a leap day and rejects invalid currency or description', () => {
    expect(AccountDay.open({ ...INPUT, date: '2024-02-29' }).date).toBe('2024-02-29');
    expect(() => Money.of(1, 'pen')).toThrow(
      expect.objectContaining({ code: 'INVALID_CURRENCY' }) as Error,
    );
    expect(() => new Movement('CREDIT', Money.of(1, 'PEN'), '   ')).toThrow(
      expect.objectContaining({ code: 'INVALID_MOVEMENT' }) as Error,
    );
  });
});
