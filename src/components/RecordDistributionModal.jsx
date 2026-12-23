import { useEffect, useState } from 'react'
import { CalendarPlus, History, PackageCheck, X } from 'lucide-react'
import { RATION_OPTIONS } from './ChildFormFields'
import {
  addDaysToISODate,
  formatAge,
  formatDisplayDate,
  getTodayISODate,
} from '../utils/dateAndAge'
import { validateDistributionInput } from '../utils/validation'
import {
  fetchChildDistributions,
  recordChildDistribution,
} from '../services/childrenService'

export function RecordDistributionModal({ child, onClose, onRecorded }) {
  const today = getTodayISODate()
  const [values, setValues] = useState({
    distributionDate: today,
    nextDistributionDate: addDaysToISODate(today, 30),
    rationType: RATION_OPTIONS[0],
    notes: '',
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)
  const [history, setHistory] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  useEffect(() => {
    if (!child) return
    const currentToday = getTodayISODate()
    setValues({
      distributionDate: currentToday,
      nextDistributionDate: addDaysToISODate(currentToday, 30),
      rationType: RATION_OPTIONS[0],
      notes: '',
    })
    setErrors({})
    setSubmitError('')

    let active = true
    setLoadingHistory(true)
    fetchChildDistributions(child.id)
      .then((rows) => {
        if (active) setHistory(rows)
      })
      .catch(() => {
        if (active) setHistory([])
      })
      .finally(() => {
        if (active) setLoadingHistory(false)
      })

    return () => {
      active = false
    }
  }, [child])

  if (!child) return null

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setSubmitError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErrors = validateDistributionInput(values)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    try {
      setSaving(true)
      setSubmitError('')
      await recordChildDistribution(child.id, values)
      onRecorded()
    } catch (err) {
      setSubmitError(err.message || 'Failed to record distribution.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dist-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-emerald-100 shadow-xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-emerald-100 bg-emerald-50/50">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 id="dist-modal-title" className="text-base font-bold text-slate-900">
                Food Distribution &amp; History — {child.full_name}
              </h2>
              <p className="text-xs text-slate-600">
                Age: {formatAge(child.date_of_birth)} • Current next date:{' '}
                {formatDisplayDate(child.next_distribution_date)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-2 rounded-lg text-slate-500 hover:bg-emerald-100/70 hover:text-emerald-900"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <CalendarPlus className="h-4 w-4 text-emerald-700" />
              <span>Record New Food Distribution</span>
            </div>

            {submitError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
                {submitError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="dist-date"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Distribution Date <span className="text-rose-600">*</span>
                </label>
                <input
                  id="dist-date"
                  type="date"
                  min={child.date_of_birth}
                  value={values.distributionDate}
                  onChange={(e) => handleChange('distributionDate', e.target.value)}
                  className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm ${
                    errors.distributionDate ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors.distributionDate && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {errors.distributionDate}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="next-dist-date"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Next Distribution Date <span className="text-rose-600">*</span>
                </label>
                <input
                  id="next-dist-date"
                  type="date"
                  min={values.distributionDate || child.date_of_birth}
                  value={values.nextDistributionDate}
                  onChange={(e) => handleChange('nextDistributionDate', e.target.value)}
                  className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm ${
                    errors.nextDistributionDate ? 'border-rose-400' : 'border-slate-200'
                  }`}
                />
                {errors.nextDistributionDate && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {errors.nextDistributionDate}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="ration-type"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Ration Type <span className="text-rose-600">*</span>
                </label>
                <select
                  id="ration-type"
                  value={values.rationType}
                  onChange={(e) => handleChange('rationType', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                >
                  {RATION_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                {errors.rationType && (
                  <p className="mt-1 text-xs font-medium text-rose-600">
                    {errors.rationType}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="dist-notes"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Notes <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  id="dist-notes"
                  type="text"
                  maxLength={500}
                  value={values.notes}
                  onChange={(e) => handleChange('notes', e.target.value)}
                  placeholder="e.g., 1kg nutrition packet provided"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Recording...' : 'Record Distribution'}
              </button>
            </div>
          </form>

          {/* Past distribution log */}
          <div className="border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-3">
              <History className="h-4 w-4 text-emerald-700" />
              <span>Distribution History ({history.length})</span>
            </div>

            {loadingHistory ? (
              <p className="text-xs text-slate-500 py-3">Loading history...</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                No distribution entries recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/50">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.ration_type}
                      </p>
                      <p className="text-xs text-slate-600">
                        Given on{' '}
                        <span className="font-medium text-slate-800">
                          {formatDisplayDate(item.distribution_date)}
                        </span>{' '}
                        • Next due{' '}
                        <span className="font-medium text-emerald-800">
                          {formatDisplayDate(item.next_distribution_date)}
                        </span>
                      </p>
                      {item.notes && (
                        <p className="text-xs text-slate-500 mt-0.5">{item.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
