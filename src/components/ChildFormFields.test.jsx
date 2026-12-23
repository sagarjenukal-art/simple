import { render, screen, fireEvent } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { ChildFormFields } from './ChildFormFields'

function Harness() {
  const [values, setValues] = useState({
    fullName: '',
    dateOfBirth: '',
    lastDistributionDate: '2026-12-23',
    nextDistributionDate: '2027-01-22',
    guardianName: '',
    rationType: 'Supplementary Nutrition',
    notes: '',
  })

  return (
    <ChildFormFields
      values={values}
      errors={{}}
      onChange={(field, val) => setValues((prev) => ({ ...prev, [field]: val }))}
      includeRationType
      idPrefix="test-child"
    />
  )
}

describe('ChildFormFields', () => {
  it('automatically calculates child age when date of birth is entered', () => {
    render(<Harness />)

    expect(screen.getByTestId('test-child-calculated-age')).toHaveTextContent(
      'Select date of birth'
    )

    const dobInput = screen.getByLabelText(/Date of Birth/i)
    fireEvent.change(dobInput, { target: { value: '2024-06-23' } })

    expect(screen.getByTestId('test-child-calculated-age').textContent).toMatch(
      /yr|mo|day/
    )
  })
})
