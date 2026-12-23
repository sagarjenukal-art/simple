import { describe, expect, it } from 'vitest'
import {
  addDaysToISODate,
  calculateAgeParts,
  formatAge,
  getDistributionStatus,
  parseLocalISODate,
} from './dateAndAge'

describe('dateAndAge utilities', () => {
  it('parses valid YYYY-MM-DD local dates and rejects invalid calendar dates', () => {
    expect(parseLocalISODate('2024-02-29')).not.toBeNull()
    expect(parseLocalISODate('2025-02-29')).toBeNull()
    expect(parseLocalISODate('not-a-date')).toBeNull()
    expect(parseLocalISODate('')).toBeNull()
  })

  it('calculates exact calendar age parts', () => {
    expect(calculateAgeParts('2023-05-10', '2026-12-23')).toEqual({
      years: 3,
      months: 7,
      days: 13,
      totalMonths: 43,
    })

    expect(calculateAgeParts('2026-12-01', '2026-12-23')).toEqual({
      years: 0,
      months: 0,
      days: 22,
      totalMonths: 0,
    })

    expect(calculateAgeParts('2027-01-01', '2026-12-23')).toBeNull()
  })

  it('formats age cleanly across newborns, infants, and toddlers', () => {
    expect(formatAge('2026-12-23', '2026-12-23')).toBe('Newborn (0 days)')
    expect(formatAge('2026-12-10', '2026-12-23')).toBe('13 days')
    expect(formatAge('2026-08-23', '2026-12-23')).toBe('4 mos')
    expect(formatAge('2026-08-10', '2026-12-23')).toBe('4 mos 13 days')
    expect(formatAge('2024-06-23', '2026-12-23')).toBe('2 yrs 6 mos')
  })

  it('adds days reliably across month boundaries', () => {
    expect(addDaysToISODate('2026-12-23', 10)).toBe('2027-01-02')
  })

  it('computes food distribution statuses accurately', () => {
    expect(getDistributionStatus('2026-12-20', '2026-12-23').code).toBe('overdue')
    expect(getDistributionStatus('2026-12-23', '2026-12-23').code).toBe('due_today')
    expect(getDistributionStatus('2026-12-28', '2026-12-23').code).toBe('due_soon')
    expect(getDistributionStatus('2027-01-20', '2026-12-23').code).toBe('scheduled')
  })
})
