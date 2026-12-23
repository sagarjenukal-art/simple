import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CalendarClock,
  Clock,
  PackageCheck,
  RefreshCw,
  UserPlus,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { fetchDashboardSummary } from '../services/childrenService'
import {
  formatAge,
  formatDisplayDate,
  formatDisplayDateTime,
  getDistributionStatus,
} from '../utils/dateAndAge'
import { RecordDistributionModal } from '../components/RecordDistributionModal'

export function DashboardPage() {
  const { workerProfile } = useAuth()
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [distributingChild, setDistributingChild] = useState(null)

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const data = await fetchDashboardSummary()
      setSummary(data)
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back,{' '}
            <span className="font-semibold text-emerald-800">
              {workerProfile?.full_name || 'Anganwadi Worker'}
            </span>
            {workerProfile?.center_name ? ` • ${workerProfile.center_name}` : ''}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/children/new"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 shadow-xs"
          >
            <UserPlus className="h-4 w-4" />
            <span>Register Child</span>
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 flex items-center gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Registered Children
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? '—' : summary?.totalChildren ?? 0}
          </p>
          <Link
            to="/children"
            className="mt-2 inline-block text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            View all records &rarr;
          </Link>
        </div>

        <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Food Distributions
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <PackageCheck className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? '—' : summary?.totalDistributions ?? 0}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Total distributions recorded
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Upcoming Scheduled
            </span>
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <CalendarClock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? '—' : summary?.upcomingCount ?? 0}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {summary?.nextScheduledDate
              ? `Next date: ${formatDisplayDate(summary.nextScheduledDate)}`
              : 'No upcoming dates yet'}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-emerald-100 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Overdue Follow-ups
            </span>
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                (summary?.overdueCount ?? 0) > 0
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {loading ? '—' : summary?.overdueCount ?? 0}
          </p>
          <Link
            to="/children?filter=overdue"
            className="mt-2 inline-block text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            Review overdue &rarr;
          </Link>
        </div>
      </div>

      {/* Main Dashboard Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming food distribution dates */}
        <section className="rounded-2xl bg-white border border-emerald-100 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-emerald-100 flex items-center justify-between bg-emerald-50/40">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Upcoming Food Distribution Dates
              </h2>
              <p className="text-xs text-slate-600">
                Sorted by nearest scheduled ration date
              </p>
            </div>
            <Link
              to="/children?filter=upcoming"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Filter all &rarr;
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 text-sm text-slate-500">
                Loading upcoming schedules...
              </div>
            ) : !summary?.upcomingChildren?.length ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No upcoming food distributions scheduled.
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Register a child to schedule their next food distribution date.
                </p>
              </div>
            ) : (
              summary.upcomingChildren.map((child) => {
                const status = getDistributionStatus(child.next_distribution_date)
                return (
                  <div
                    key={child.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-emerald-50/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {child.full_name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Age: {formatAge(child.date_of_birth)} • Last:{' '}
                        {formatDisplayDate(child.last_distribution_date)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right">
                        <p className="text-xs font-bold text-slate-800">
                          {formatDisplayDate(child.next_distribution_date)}
                        </p>
                        <span
                          className={`inline-block mt-0.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
                        >
                          {status.label}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDistributingChild(child)}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        Distribute
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>

        {/* Recently updated child records */}
        <section className="rounded-2xl bg-white border border-emerald-100 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-emerald-100 flex items-center justify-between bg-emerald-50/40">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recently Updated Child Records
              </h2>
              <p className="text-xs text-slate-600">
                Latest registrations and modifications
              </p>
            </div>
            <Link
              to="/children"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Manage all &rarr;
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 text-sm text-slate-500">
                Loading recent records...
              </div>
            ) : !summary?.recentlyUpdated?.length ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-slate-700">
                  No child records added yet.
                </p>
                <Link
                  to="/children/new"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Add First Child</span>
                </Link>
              </div>
            ) : (
              summary.recentlyUpdated.map((child) => (
                <div
                  key={child.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-emerald-50/30 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {child.full_name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      DOB: {formatDisplayDate(child.date_of_birth)} ({formatAge(child.date_of_birth)})
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-medium text-emerald-800">
                      Next: {formatDisplayDate(child.next_distribution_date)}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Updated {formatDisplayDateTime(child.updated_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <RecordDistributionModal
        child={distributingChild}
        onClose={() => setDistributingChild(null)}
        onRecorded={() => {
          setDistributingChild(null)
          loadDashboard()
        }}
      />
    </div>
  )
}
