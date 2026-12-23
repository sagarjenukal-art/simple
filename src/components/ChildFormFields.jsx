import { Calendar, Sparkles } from 'lucide-react'
import { formatAge, getTodayISODate } from '../utils/dateAndAge'

export const RATION_OPTIONS = [
  'Supplementary Nutrition',
  'Take-Home Ration (THR)',
  'Hot Cooked Meal',
  'Morning Snack & Milk',
  'Iron & Vitamin Supplement',
]

export function ChildFormFields({
  values,
  errors,
  onChange,
  includeRationType = false,
  idPrefix = 'child',
}) {
  const today = getTodayISODate()
  const calculatedAge = values.dateOfBirth
    ? formatAge(values.dateOfBirth)
    : 'Select date of birth'

  return (
    <div className="space-y-5">
      {/* Child Full Name */}
      <div>
        <label
          htmlFor={`${idPrefix}-fullName`}
          className="block text-sm font-semibold text-slate-800"
        >
          Child&apos;s Full Name <span className="text-rose-600">*</span>
        </label>
        <input
          id={`${idPrefix}-fullName`}
          name="fullName"
          type="text"
          value={values.fullName}
          onChange={(e) => onChange('fullName', e.target.value)}
          placeholder="e.g., Aarav Kumar"
          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs ${
            errors.fullName ? 'border-rose-400' : 'border-slate-200 focus:border-emerald-600'
          }`}
        />
        {errors.fullName && (
          <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.fullName}</p>
        )}
      </div>

      {/* Date of Birth & Automatically Calculated Age */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <div>
          <label
            htmlFor={`${idPrefix}-dob`}
            className="block text-sm font-semibold text-slate-800"
          >
            Date of Birth <span className="text-rose-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <input
              id={`${idPrefix}-dob`}
              name="dateOfBirth"
              type="date"
              min="1990-01-01"
              max={today}
              value={values.dateOfBirth}
              onChange={(e) => onChange('dateOfBirth', e.target.value)}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs ${
                errors.dateOfBirth
                  ? 'border-rose-400'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
          </div>
          {errors.dateOfBirth && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.dateOfBirth}
            </p>
          )}
        </div>

        <div>
          <span className="block text-sm font-semibold text-slate-800">
            Automatically Calculated Age
          </span>
          <div
            data-testid={`${idPrefix}-calculated-age`}
            className="mt-1.5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-sm"
          >
            <span className="font-semibold text-emerald-900">{calculatedAge}</span>
            <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Updates automatically from date of birth
          </p>
        </div>
      </div>

      {/* Distribution Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`${idPrefix}-lastDist`}
            className="block text-sm font-semibold text-slate-800"
          >
            Food Distribution Date <span className="text-rose-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <input
              id={`${idPrefix}-lastDist`}
              name="lastDistributionDate"
              type="date"
              min={values.dateOfBirth || '1990-01-01'}
              value={values.lastDistributionDate}
              onChange={(e) => onChange('lastDistributionDate', e.target.value)}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs ${
                errors.lastDistributionDate
                  ? 'border-rose-400'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
          </div>
          {errors.lastDistributionDate && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.lastDistributionDate}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-nextDist`}
            className="block text-sm font-semibold text-slate-800"
          >
            Next Food Distribution Date <span className="text-rose-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <input
              id={`${idPrefix}-nextDist`}
              name="nextDistributionDate"
              type="date"
              min={values.lastDistributionDate || values.dateOfBirth || '1990-01-01'}
              value={values.nextDistributionDate}
              onChange={(e) => onChange('nextDistributionDate', e.target.value)}
              className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs ${
                errors.nextDistributionDate
                  ? 'border-rose-400'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
          </div>
          {errors.nextDistributionDate ? (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.nextDistributionDate}
            </p>
          ) : (
            <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
              <Calendar className="h-3 w-3 text-emerald-600" />
              Scheduled follow-up ration date
            </p>
          )}
        </div>
      </div>

      {/* Optional context fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-100">
        <div>
          <label
            htmlFor={`${idPrefix}-guardian`}
            className="block text-sm font-medium text-slate-700"
          >
            Parent / Guardian Name <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <input
            id={`${idPrefix}-guardian`}
            name="guardianName"
            type="text"
            value={values.guardianName}
            onChange={(e) => onChange('guardianName', e.target.value)}
            placeholder="e.g., Lakshmi Devi"
            className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs ${
              errors.guardianName
                ? 'border-rose-400'
                : 'border-slate-200 focus:border-emerald-600'
            }`}
          />
          {errors.guardianName && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.guardianName}
            </p>
          )}
        </div>

        {includeRationType && (
          <div>
            <label
              htmlFor={`${idPrefix}-rationType`}
              className="block text-sm font-medium text-slate-700"
            >
              Ration / Meal Type <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <select
              id={`${idPrefix}-rationType`}
              name="rationType"
              value={values.rationType}
              onChange={(e) => onChange('rationType', e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-emerald-600"
            >
              {RATION_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.rationType && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">
                {errors.rationType}
              </p>
            )}
          </div>
        )}
      </div>

      <div>
        <label
          htmlFor={`${idPrefix}-notes`}
          className="block text-sm font-medium text-slate-700"
        >
          Nutrition / Distribution Notes{' '}
          <span className="text-slate-400 font-normal">(Optional)</span>
        </label>
        <textarea
          id={`${idPrefix}-notes`}
          name="notes"
          rows={2}
          maxLength={500}
          value={values.notes}
          onChange={(e) => onChange('notes', e.target.value)}
          placeholder="Optional observations, ration quantity, or dietary notes..."
          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs ${
            errors.notes ? 'border-rose-400' : 'border-slate-200 focus:border-emerald-600'
          }`}
        />
        {errors.notes && (
          <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.notes}</p>
        )}
      </div>
    </div>
  )
}
