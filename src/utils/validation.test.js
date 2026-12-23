import { describe, expect, it } from 'vitest'
import {
  formatDatabaseError,
  validateChildInput,
  validateLoginInput,
  validateRegistrationInput,
} from './validation'

describe('validation utilities', () => {
  it('validates login inputs', () => {
    expect(validateLoginInput({ email: '', password: '' })).toEqual({
      email: 'Email address is required.',
      password: 'Password is required.',
    })
    expect(validateLoginInput({ email: 'bad', password: 'secret' })).toEqual({
      email: 'Please enter a valid email address.',
    })
    expect(
      validateLoginInput({ email: 'worker@anganwadi.org', password: 'Password123!' })
    ).toEqual({})
  })

  it('validates worker registration inputs', () => {
    const errors = validateRegistrationInput({
      fullName: 'A',
      centerName: '',
      email: 'worker@anganwadi.org',
      password: 'short',
      confirmPassword: 'different',
    })
    expect(errors.fullName).toBeDefined()
    expect(errors.password).toBeDefined()
    expect(errors.confirmPassword).toBeDefined()

    expect(
      validateRegistrationInput({
        fullName: 'Sunita Devi',
        centerName: 'Center 04',
        email: 'sunita@anganwadi.org',
        password: 'StrongPassword123!',
        confirmPassword: 'StrongPassword123!',
      })
    ).toEqual({})
  })

  it('validates child registration and date ordering rules', () => {
    const errors = validateChildInput({
      fullName: 'Riya',
      dateOfBirth: '2025-05-01',
      lastDistributionDate: '2025-04-01',
      nextDistributionDate: '2025-03-01',
      guardianName: '',
      rationType: 'Supplementary Nutrition',
      notes: '',
    })

    expect(errors.lastDistributionDate).toContain('earlier than date of birth')
    expect(errors.nextDistributionDate).toContain('on or after')

    const validErrors = validateChildInput({
      fullName: 'Riya Patel',
      dateOfBirth: '2024-05-01',
      lastDistributionDate: '2026-12-01',
      nextDistributionDate: '2026-12-31',
      guardianName: 'Meena Patel',
      rationType: 'Supplementary Nutrition',
      notes: 'Healthy weight',
    })
    expect(validErrors).toEqual({})
  })

  it('maps database constraint and permission errors cleanly', () => {
    expect(formatDatabaseError({ code: '42501', message: 'RLS denied' })).toContain(
      'do not have permission'
    )
    expect(
      formatDatabaseError({
        code: '23514',
        message: 'violates check constraint "children_next_dist_after_last"',
      })
    ).toContain('Next food distribution date')
    expect(
      formatDatabaseError({
        code: 'email_address_not_authorized',
        message: 'Email address not authorized',
      })
    ).toContain('Confirm Email')
  })
})
