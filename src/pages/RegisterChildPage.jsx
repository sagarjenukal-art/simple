import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, ClipboardList, UserPlus } from 'lucide-react'
import { ChildFormFields, RATION_OPTIONS } from '../components/ChildFormFields'
import { addDaysToISODate, getTodayISODate } from '../utils/dateAndAge'
import { validateChildInput } from '../utils/validation'
import { createChildRecord } from '../services/childrenService'

function buildInitialValues() {
  const today = getTodayISODate()
  return {
    fullName: '',
    dateOfBirth: '',
    lastDistributionDate: today,
    nextDistributionDate: addDaysToISODate(today, 30),
    guardianName: '',
    rationType: RATION_OPTIONS[0],
    notes: '',
  }
}

export function RegisterChildPage() {
  const [values, setValues] = useState(buildInitialValues)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [createdChild, setCreatedChild] = useState(null)

  const handleChange = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setSubmitError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErrors = validateChildInput(values)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    try {
      setSubmitting(true)
      setSubmitError('')
      const saved = await createChildRecord(values)
      setCreatedChild(saved)
      setValues(buildInitialValues())
      setErrors({})
    } catch (err) {
      setSubmitError(err.message || 'Unable to register child record.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Child Registration
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Register a child and record their initial Anganwadi food distribution
            schedule.
          </p>
        </div>

        <Link
          to="/children"
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 self-start sm:self-auto"
        >
          <ClipboardList className="h-4 w-4" />
          <span>View All Records</span>
        </Link>
      </div>

      {createdChild && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-emerald-900">
                {createdChild.full_name} registered successfully
              </p>
              <p className="text-xs text-emerald-800 mt-0.5">
                Record saved permanently with initial food distribution entry.
              </p>
            </div>
          </div>
          <Link
            to="/children"
            className="text-xs font-bold text-emerald-800 underline hover:text-emerald-900 shrink-0"
          >
            Go to Child Records &rarr;
          </Link>
        </div>
      )}

      <div className="rounded-2xl bg-white border border-emerald-100 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-emerald-100 bg-emerald-50/40 flex items-center gap-2.5">
          <UserPlus className="h-5 w-5 text-emerald-700" />
          <h2 className="text-base font-bold text-slate-900">
            New Child &amp; Food Distribution Details
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6" noValidate>
          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {submitError}
            </div>
          )}

          <ChildFormFields
            values={values}
            errors={errors}
            onChange={handleChange}
            includeRationType
            idPrefix="register-child"
          />

          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setValues(buildInitialValues())
                setErrors({})
                setSubmitError('')
              }}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Reset Form
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 shadow-xs cursor-pointer"
            >
              {submitting ? 'Saving Record...' : 'Register Child'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
