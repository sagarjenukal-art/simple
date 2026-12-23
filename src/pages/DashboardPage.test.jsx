import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { DashboardPage } from './DashboardPage'
import * as childrenService from '../services/childrenService'

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    workerProfile: {
      id: 'worker-1',
      full_name: 'Sunita Sharma',
      center_name: 'Center #04',
    },
  }),
}))

vi.mock('../services/childrenService', () => ({
  fetchDashboardSummary: vi.fn(),
  fetchChildDistributions: vi.fn(),
  recordChildDistribution: vi.fn(),
}))

describe('DashboardPage', () => {
  it('displays summary metrics, upcoming distribution dates, and recently updated children', async () => {
    childrenService.fetchDashboardSummary.mockResolvedValue({
      totalChildren: 12,
      totalDistributions: 28,
      upcomingCount: 5,
      overdueCount: 1,
      nextScheduledDate: '2026-12-26',
      upcomingChildren: [
        {
          id: 1,
          full_name: 'Kabir Mehta',
          date_of_birth: '2024-01-10',
          last_distribution_date: '2026-11-26',
          next_distribution_date: '2026-12-26',
        },
      ],
      overdueChildren: [],
      recentlyUpdated: [
        {
          id: 1,
          full_name: 'Kabir Mehta',
          date_of_birth: '2024-01-10',
          next_distribution_date: '2026-12-26',
          updated_at: '2026-12-23T08:00:00Z',
        },
      ],
    })

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    )

    expect(await screen.findByText('12')).toBeInTheDocument()
    expect(screen.getByText('28')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.getAllByText('Kabir Mehta').length).toBeGreaterThanOrEqual(2)
  })
})
