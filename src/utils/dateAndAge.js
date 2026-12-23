const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export function getTodayISODate(now = new Date()) {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseLocalISODate(iso) {
  if (!iso || typeof iso !== 'string' || !ISO_DATE_RE.test(iso.trim())) {
    return null
  }
  const [yearStr, monthStr, dayStr] = iso.trim().split('-')
  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)
  const date = new Date(year, month - 1, day)
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }
  return date
}

export function addDaysToISODate(iso, days) {
  const date = parseLocalISODate(iso)
  if (!date) return ''
  date.setDate(date.getDate() + days)
  return getTodayISODate(date)
}

export function calculateAgeParts(dobIso, refIso = getTodayISODate()) {
  const dob = parseLocalISODate(dobIso)
  const ref = parseLocalISODate(refIso)
  if (!dob || !ref || dob > ref) {
    return null
  }

  let years = ref.getFullYear() - dob.getFullYear()
  let months = ref.getMonth() - dob.getMonth()
  let days = ref.getDate() - dob.getDate()

  if (days < 0) {
    const prevMonthLastDay = new Date(ref.getFullYear(), ref.getMonth(), 0).getDate()
    days += prevMonthLastDay
    months -= 1
  }

  if (months < 0) {
    months += 12
    years -= 1
  }

  return {
    years,
    months,
    days,
    totalMonths: years * 12 + months,
  }
}

export function formatAge(dobIso, refIso = getTodayISODate()) {
  const parts = calculateAgeParts(dobIso, refIso)
  if (!parts) return 'Invalid date of birth'

  const { years, months, days } = parts
  if (years === 0 && months === 0) {
    if (days === 0) return 'Newborn (0 days)'
    return `${days} ${days === 1 ? 'day' : 'days'}`
  }

  if (years === 0) {
    if (days === 0) {
      return `${months} ${months === 1 ? 'mo' : 'mos'}`
    }
    return `${months} ${months === 1 ? 'mo' : 'mos'} ${days} ${days === 1 ? 'day' : 'days'}`
  }

  if (months === 0) {
    return `${years} ${years === 1 ? 'yr' : 'yrs'}`
  }

  return `${years} ${years === 1 ? 'yr' : 'yrs'} ${months} ${months === 1 ? 'mo' : 'mos'}`
}

export function formatDisplayDate(iso) {
  const date = parseLocalISODate(iso)
  if (!date) return iso || '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDisplayDateTime(isoTimestamp) {
  if (!isoTimestamp) return '—'
  const date = new Date(isoTimestamp)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function getDifferenceInDays(targetIso, refIso = getTodayISODate()) {
  const target = parseLocalISODate(targetIso)
  const ref = parseLocalISODate(refIso)
  if (!target || !ref) return null
  const msPerDay = 24 * 60 * 60 * 1000
  const targetUtc = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate())
  const refUtc = Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate())
  return Math.round((targetUtc - refUtc) / msPerDay)
}

export function getDistributionStatus(nextDateIso, refIso = getTodayISODate()) {
  const daysDiff = getDifferenceInDays(nextDateIso, refIso)
  if (daysDiff === null) {
    return {
      code: 'unknown',
      label: 'Unscheduled',
      daysDiff: null,
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  }

  if (daysDiff < 0) {
    const overdueDays = Math.abs(daysDiff)
    return {
      code: 'overdue',
      label: `Overdue by ${overdueDays}d`,
      daysDiff,
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    }
  }

  if (daysDiff === 0) {
    return {
      code: 'due_today',
      label: 'Due Today',
      daysDiff,
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    }
  }

  if (daysDiff <= 7) {
    return {
      code: 'due_soon',
      label: `In ${daysDiff}d`,
      daysDiff,
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    }
  }

  return {
    code: 'scheduled',
    label: `In ${daysDiff}d`,
    daysDiff,
    badgeClass: 'bg-green-50 text-green-700 border-green-200',
  }
}
