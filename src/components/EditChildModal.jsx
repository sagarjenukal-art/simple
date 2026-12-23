import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { ChildFormFields } from './ChildFormFields'
import { validateChildInput } from '../utils/validation'
import { updateChildRecord } from '../services/childrenService'

export function EditChildModal({ child, onClose, onSaved }) {
  const [values, setValues] = useState({
    fullName: '',
    dateOfBirth: '',
    lastDistributionDate: '',
    nextDistributionDate: '',
    guardianName: '',
    notes: '',
  })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (child) {
      setValues({
        fullName: child.full_name || '',
        dateOfBirth: child.date_of_birth || '',
        lastDistributionDate: child.last_distribution_date || '',
        nextDistributionDate: child.next_distribution_date || '',
        guardianName: child.guardian_name || '',
        notes: child.notes || '',
      })
      setErrors({})
      setSubmitError('')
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
    const validationErrors = validateChildInput(values)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    try {
      setSaving(true)
      setSubmitError('')
      const updated = await updateChildRecord(child.id, values)
      onSaved(updated)
    } catch (err) {
      setSubmitError(err.message || 'Unable to update child record.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-child-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-emerald-100 shadow-xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-emerald-100 bg-emerald-50/40">
          <div>
            <h2 id="edit-child-modal-title" className="text-lg font-bold text-slate-900">
              Update Child Record
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Changes save directly to your PostgreSQL database.
            </p>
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

        <form onSubmit={handleSubmit}>
          <div className="p-6 max-h-[70vh] overflow-y-auto">
            {submitError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                {submitError}
              </div>
            )}

            <ChildFormFields
              values={values}
              errors={errors}
              onChange={handleChange}
              idPrefix="edit-child"
            />
          </div>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer shadow-xs"
            >
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
