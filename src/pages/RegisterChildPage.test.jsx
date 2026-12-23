import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RegisterChildPage } from './RegisterChildPage'
import * as childrenService from '../services/childrenService'

vi.mock('../services/childrenService', () => ({
  createChildRecord: vi.fn(),
}))

describe('RegisterChildPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    childrenService.createChildRecord.mockResolvedValue({
      id: 201,
      full_name: 'Meera Joshi',
    })
  })

  it('auto-calculates age and submits child registration to service', async () => {
    render(
      <MemoryRouter>
        <RegisterChildPage />
      </MemoryRouter>
    )

    fireEvent.change(screen.getByLabelText(/child's full name/i), {
      target: { value: 'Meera Joshi' },
    })
    fireEvent.change(screen.getByLabelText(/date of birth/i), {
      target: { value: '2024-01-15' },
    })

    expect(
      screen.getByTestId('register-child-calculated-age').textContent
    ).toMatch(/yr|mo|day/)

    fireEvent.click(screen.getByRole('button', { name: /register child/i }))

    await waitFor(() => {
      expect(childrenService.createChildRecord).toHaveBeenCalledTimes(1)
    })

    expect(
      await screen.findByText(/meera joshi registered successfully/i)
    ).toBeInTheDocument()
  })
})
