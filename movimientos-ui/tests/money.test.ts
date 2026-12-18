import { expect, test } from 'vitest'
import {
  formatMoney,
  toBalanceCents,
  toCents,
  validateDayKey,
} from '../src/features/movements/accountDay.ts'

test('converts soles exactly to integer cents', () => {
  for (const [input, expected] of [
    ['0,01', 1],
    ['1.2', 120],
    ['10.10', 1010],
    ['250', 25000],
  ] as const) {
    expect(toCents(input)).toBe(expected)
  }
})

test('formats every safe cent exactly, including negative subunit balances', () => {
  expect(formatMoney(Number.MAX_SAFE_INTEGER)).toMatch(/409\.91$/)
  expect(formatMoney(-1)).toMatch(/0\.01$/)
  expect(formatMoney(-1)).toMatch(/-/)
  expect(toBalanceCents('-1,25')).toBe(-125)
  expect(toBalanceCents('0')).toBe(0)
})

test('validates calendar dates outside React', () => {
  expect(() => validateDayKey('104020010', '2026-99-99')).toThrow()
  expect(() => validateDayKey('104020010', '2026-02-29')).toThrow()
  expect(validateDayKey('104020010', '2024-02-29')).toEqual({
    accountNumber: '104020010',
    date: '2024-02-29',
  })
})

test('rejects invalid, unsafe and nonpositive amounts', () => {
  for (const input of [
    '1.005',
    '1e2',
    '',
    '1,000.00',
    '-1',
    '0',
    '90071992547409.92',
  ]) {
    expect(() => toCents(input)).toThrow()
  }
})
