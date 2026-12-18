import { AccountDay } from '@domain/aggregates/index.js';
import { Movement } from '@domain/entities/index.js';
import { Money } from '@domain/value-objects/index.js';

const openDay = (cents = 100_000) =>
  AccountDay.open({
    accountNumber: '104020010',
    date: '2026-11-16',
    openingBalance: Money.of(cents, 'PEN'),
  });

describe('Closing an account day', () => {
  it('rejects discrepancies without mutation and allows a subsequent exact close', () => {
    const day = openDay();
    day.addMovement(new Movement('CREDIT', Money.of(25_000, 'PEN'), 'Cobranza'));
    day.addMovement(new Movement('DEBIT', Money.of(10_000, 'PEN'), 'Cargo'));
    expect(day.calculatedClosing.cents).toBe(115_000);
    for (const [reported, detail] of [
      [114_000, 'Faltante: 1000 centavos PEN.'],
      [116_000, 'Excedente: 1000 centavos PEN.'],
    ] as const) {
      expect(() => day.close(Money.of(reported, 'PEN'))).toThrow(
        expect.objectContaining({
          code: 'CLOSING_BALANCE_MISMATCH',
          details: [detail],
        }) as Error,
      );
      expect(day.status).toBe('OPEN');
      expect(day.movements).toHaveLength(2);
      expect(day.calculatedClosing.cents).toBe(115_000);
    }
    day.close(Money.of(115_000, 'PEN'));
    expect(day.status).toBe('CLOSED');
    expect(() => day.close(Money.of(115_000, 'PEN'))).toThrow(
      expect.objectContaining({ code: 'DAY_CLOSED' }) as Error,
    );
    expect(() => day.addMovement(new Movement('DEBIT', Money.of(1, 'PEN'), 'Cargo'))).toThrow(
      expect.objectContaining({ code: 'DAY_CLOSED' }) as Error,
    );
    expect(day.movements).toHaveLength(2);
    expect(day.calculatedClosing.cents).toBe(115_000);
  });

  it.each([0, -100, 100])('closes an empty day with balance %i', (cents) => {
    const day = openDay(cents);
    day.close(Money.of(cents, 'PEN'));
    expect(day.status).toBe('CLOSED');
  });

  it('rejects other currencies', () => {
    const day = openDay();
    expect(() => day.close(Money.of(100_000, 'USD'))).toThrow(
      expect.objectContaining({ code: 'CURRENCY_MISMATCH' }) as Error,
    );
    expect(day.status).toBe('OPEN');
  });
});
