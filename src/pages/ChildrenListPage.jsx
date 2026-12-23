import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Calendar,
  Edit3,
  Filter,
  PackageCheck,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import {
  deleteChildRecord,
  fetchChildren,
} from '../services/childrenService'
import {
  formatAge,
  formatDisplayDate,
  formatDisplayDateTime,
  getDistributionStatus,
} from '../utils/dateAndAge'
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal'
import { EditChildModal } from '../components/EditChildModal'
import { RecordDistributionModal } from '../components/RecordDistributionModal'

const FILTER_OPTIONS = [
  { id: 'all', label: 'All Records' },
  { id: 'upcoming', label: 'All Upcoming' },
  { id: 'today', label: 'Due Today' },
  { id: 'next_7_days', label: 'Next 7 Days' },
  { id: 'next_30_days', label: 'Next 30 Days' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'custom_date', label: 'Specific Date' },
]

export function ChildrenListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialFilter = searchParams.get('filter') || 'all'

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterPreset, setFilterPreset] = useState(
    FILTER_OPTIONS.some((o) => o.id === initialFilter) ? initialFilter : 'all'
  )
  const [customDate, setCustomDate] = useState('')

  const [children, setChildren] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const [editingChild, setEditingChild] = useState(null)
  const [distributingChild, setDistributingChild] = useState(null)
  const [deletingChild, setDeletingChild] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadChildren = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const rows = await fetchChildren({
        search: debouncedSearch,
        filterPreset,
        customDate,
      })
      setChildren(rows)
    } catch (err) {
      setError(err.message || 'Unable to load child records.')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, filterPreset, customDate])

  useEffect(() => {
    loadChildren()
  }, [loadChildren])

  const handleFilterChange = (nextFilter) => {
    setFilterPreset(nextFilter)
    if (nextFilter !== 'custom_date') {
      setCustomDate('')
    }
    if (nextFilter === 'all') {
      searchParams.delete('filter')
    } else {
      searchParams.set('filter', nextFilter)
    }
    setSearchParams(searchParams, { replace: true })
  }

  const handleConfirmDelete = async () => {
    if (!deletingChild) return
    try {
      setDeleting(true)
      setDeleteError('')
      await deleteChildRecord(deletingChild.id)
      const deletedName = deletingChild.full_name
      setDeletingChild(null)
      setToast(`Deleted record for ${deletedName}.`)
      await loadChildren()
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Child Records
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search registered children, filter upcoming distribution dates, update
            details, or log new food distributions.
          </p>
        </div>

        <Link
          to="/children/new"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 shadow-xs self-start sm:self-auto"
        >
          <UserPlus className="h-4 w-4" />
          <span>Register Child</span>
        </Link>
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center justify-between"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast('')}
            className="text-emerald-700 hover:text-emerald-900 p-1"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search and Filter Controls */}
      <div className="rounded-2xl bg-white border border-emerald-100 p-4 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search by name */}
          <div className="md:col-span-6 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search child by full name..."
              aria-label="Search children by name"
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 py-2.5 text-sm focus:border-emerald-600"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filter dropdown */}
          <div className="md:col-span-3 flex items-center gap-2">
            <Filter className="h-4 w-4 text-emerald-700 shrink-0" />
            <select
              value={filterPreset}
              onChange={(e) => handleFilterChange(e.target.value)}
              aria-label="Filter by upcoming food distribution date"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-emerald-600"
            >
              {FILTER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Specific Date Picker when custom_date selected */}
          <div className="md:col-span-3">
            {filterPreset === 'custom_date' ? (
              <div className="relative">
                <Calendar className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  aria-label="Filter by specific next distribution date"
                  className="w-full rounded-xl border border-emerald-300 bg-emerald-50/40 pl-9 pr-3 py-2.5 text-sm focus:border-emerald-600"
                />
              </div>
            ) : (
              <p className="text-xs font-medium text-slate-500 md:text-right">
                {loading
                  ? 'Loading records...'
                  : `${children.length} ${children.length === 1 ? 'child' : 'children'} shown`}
              </p>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Records List */}
      {loading ? (
        <div className="rounded-2xl bg-white border border-emerald-100 p-10 text-center text-sm text-slate-500">
          Loading child records from database...
        </div>
      ) : children.length === 0 ? (
        <div className="rounded-2xl bg-white border border-emerald-100 p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-800">
            No matching child records found
          </p>
          <p className="text-sm text-slate-500">
            {debouncedSearch || filterPreset !== 'all'
              ? 'Try clearing your search or changing the distribution date filter.'
              : 'Get started by registering your first child record.'}
          </p>
          {debouncedSearch || filterPreset !== 'all' ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput('')
                setDebouncedSearch('')
                handleFilterChange('all')
              }}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
            >
              Reset Filters
            </button>
          ) : (
            <Link
              to="/children/new"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <UserPlus className="h-4 w-4" />
              <span>Register Child</span>
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-2xl bg-white border border-emerald-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-emerald-100 text-left">
                <thead className="bg-emerald-50/70">
                  <tr>
                    <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-emerald-900">
                      Child Name
                    </th>
                    <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-emerald-900">
                      DOB &amp; Age
                    </th>
                    <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-emerald-900">
                      Food Distribution Date
                    </th>
                    <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-emerald-900">
                      Next Distribution Date
                    </th>
                    <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-emerald-900 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {children.map((child) => {
                    const status = getDistributionStatus(child.next_distribution_date)
                    return (
                      <tr key={child.id} className="hover:bg-emerald-50/25 transition-colors">
                        <td className="px-5 py-4 align-top">
                          <p className="font-semibold text-slate-900">{child.full_name}</p>
                          {child.guardian_name && (
                            <p className="text-xs text-slate-500 mt-0.5">
                              Guardian: {child.guardian_name}
                            </p>
                          )}
                          {child.notes && (
                            <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                              {child.notes}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-4 align-top">
                          <p className="font-semibold text-emerald-800">
                            {formatAge(child.date_of_birth)}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            DOB: {formatDisplayDate(child.date_of_birth)}
                          </p>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <p className="font-medium text-slate-800">
                            {formatDisplayDate(child.last_distribution_date)}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Updated {formatDisplayDateTime(child.updated_at)}
                          </p>
                        </td>
                        <td className="px-5 py-4 align-top">
                          <p className="font-semibold text-slate-900">
                            {formatDisplayDate(child.next_distribution_date)}
                          </p>
                          <span
                            className={`inline-block mt-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
                          >
                            {status.label}
                          </span>
                        </td>
                        <td className="px-5 py-4 align-top text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDistributingChild(child)}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                              title="Record Food Distribution"
                            >
                              <PackageCheck className="h-3.5 w-3.5" />
                              <span>Distribute</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingChild(child)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                              aria-label={`Edit ${child.full_name}`}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('')
                                setDeletingChild(child)
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                              aria-label={`Delete ${child.full_name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden space-y-3">
            {children.map((child) => {
              const status = getDistributionStatus(child.next_distribution_date)
              return (
                <article
                  key={child.id}
                  className="rounded-2xl bg-white border border-emerald-100 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {child.full_name}
                      </h3>
                      <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                        Age: {formatAge(child.date_of_birth)} (DOB:{' '}
                        {formatDisplayDate(child.date_of_birth)})
                      </p>
                      {child.guardian_name && (
                        <p className="text-xs text-slate-500 mt-0.5">
                          Guardian: {child.guardian_name}
                        </p>
                      )}
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${status.badgeClass}`}
                    >
                      {status.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-emerald-50/40 rounded-xl p-3 border border-emerald-100">
                    <div>
                      <p className="text-slate-500">Distribution Date</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {formatDisplayDate(child.last_distribution_date)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Next Distribution</p>
                      <p className="font-semibold text-emerald-900 mt-0.5">
                        {formatDisplayDate(child.next_distribution_date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDistributingChild(child)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      <span>Distribute</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingChild(child)}
                      className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setDeletingChild(child)
                      }}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}

      <EditChildModal
        child={editingChild}
        onClose={() => setEditingChild(null)}
        onSaved={(updated) => {
          setEditingChild(null)
          setToast(`Updated record for ${updated.full_name}.`)
          loadChildren()
        }}
      />

      <RecordDistributionModal
        child={distributingChild}
        onClose={() => setDistributingChild(null)}
        onRecorded={() => {
          const name = distributingChild?.full_name
          setDistributingChild(null)
          setToast(`Recorded food distribution for ${name}.`)
          loadChildren()
        }}
      />

      <ConfirmDeleteModal
        child={deletingChild}
        isDeleting={deleting}
        error={deleteError}
        onCancel={() => setDeletingChild(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
