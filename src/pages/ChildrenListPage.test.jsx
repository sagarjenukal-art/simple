import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChildrenListPage } from './ChildrenListPage'
import * as childrenService from '../services/childrenService'

vi.mock('../services/childrenService', () => ({
  fetchChildren: vi.fn(),
  deleteChildRecord: vi.fn(),
  updateChildRecord: vi.fn(),
  fetchChildDistributions: vi.fn(),
  recordChildDistribution: vi.fn(),
}))

const SAMPLE_CHILDREN = [
  {
    id: 101,
    worker_id: 'worker-1',
    full_name: 'Ananya Verma',
    date_of_birth: '2023-05-12',
    guardian_name: 'Pooja Verma',
    last_distribution_date: '2026-12-10',
    next_distribution_date: '2026-12-30',
    notes: 'Regular THR',
    created_at: '2026-12-10T08:00:00Z',
    updated_at: '2026-12-10T08:00:00Z',
  },
]

describe('ChildrenListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    childrenService.fetchChildren.mockResolvedValue(SAMPLE_CHILDREN)
    childrenService.deleteChildRecord.mockResolvedValue(true)
  })

  it('renders child records and requires confirmation before deleting', async () => {
    render(
      <MemoryRouter>
        <ChildrenListPage />
      </MemoryRouter>
    )

    expect(await screen.findAllByText('Ananya Verma')).not.toHaveLength(0)

    const deleteButtons = screen.getAllByRole('button', {
      name: /delete/i,
    })
    fireEvent.click(deleteButtons[0])

    expect(
      screen.getByText(/confirm delete child record/i)
    ).toBeInTheDocument()

    const confirmBtn = screen.getByRole('button', { name: /delete record/i })
    fireEvent.click(confirmBtn)

    await waitFor(() => {
      expect(childrenService.deleteChildRecord).toHaveBeenCalledWith(101)
    })
  })
})
