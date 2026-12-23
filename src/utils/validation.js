import { getTodayISODate, parseLocalISODate } from './dateAndAge'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_DOB_DATE = '1990-01-01'

export function validateLoginInput({ email, password }) {
  const errors = {}
  const trimmedEmail = (email || '').trim()

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_RE.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  }

  return errors
}

export function validateRegistrationInput({
  fullName,
  centerName,
  email,
  password,
  confirmPassword,
}) {
  const errors = validateLoginInput({ email, password })
  const trimmedName = (fullName || '').trim()
  const trimmedCenter = (centerName || '').trim()

  if (!trimmedName) {
    errors.fullName = 'Worker full name is required.'
  } else if (trimmedName.length < 2 || trimmedName.length > 120) {
    errors.fullName = 'Full name must be between 2 and 120 characters.'
  }

  if (trimmedCenter && trimmedCenter.length > 120) {
    errors.centerName = 'Anganwadi center name must be 120 characters or fewer.'
  }

  if (password && password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.'
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

export function validatePasswordResetInput({ password, confirmPassword }) {
  const errors = {}
  if (!password) {
    errors.password = 'New password is required.'
  } else if (password.length < 8) {
    errors.password = 'New password must be at least 8 characters long.'
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your new password.'
  } else if (password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

export function validateChildInput({
  fullName,
  dateOfBirth,
  lastDistributionDate,
  nextDistributionDate,
  guardianName,
  rationType,
  notes,
}) {
  const errors = {}
  const today = getTodayISODate()
  const trimmedName = (fullName || '').trim()
  const trimmedGuardian = (guardianName || '').trim()
  const trimmedRation = (rationType || '').trim()
  const trimmedNotes = (notes || '').trim()

  if (!trimmedName) {
    errors.fullName = "Child's full name is required."
  } else if (trimmedName.length < 2 || trimmedName.length > 120) {
    errors.fullName = "Child's full name must be between 2 and 120 characters."
  }

  const dobDate = parseLocalISODate(dateOfBirth)
  const minDob = parseLocalISODate(MIN_DOB_DATE)
  const todayDate = parseLocalISODate(today)

  if (!dateOfBirth) {
    errors.dateOfBirth = 'Date of birth is required.'
  } else if (!dobDate) {
    errors.dateOfBirth = 'Enter a valid date of birth.'
  } else if (dobDate > todayDate) {
    errors.dateOfBirth = 'Date of birth cannot be in the future.'
  } else if (dobDate < minDob) {
    errors.dateOfBirth = 'Date of birth must be on or after 1990-01-01.'
  }

  const lastDistDate = parseLocalISODate(lastDistributionDate)
  if (!lastDistributionDate) {
    errors.lastDistributionDate = 'Food distribution date is required.'
  } else if (!lastDistDate) {
    errors.lastDistributionDate = 'Enter a valid food distribution date.'
  } else if (dobDate && lastDistDate < dobDate) {
    errors.lastDistributionDate =
      'Food distribution date cannot be earlier than date of birth.'
  }

  const nextDistDate = parseLocalISODate(nextDistributionDate)
  if (!nextDistributionDate) {
    errors.nextDistributionDate = 'Next food distribution date is required.'
  } else if (!nextDistDate) {
    errors.nextDistributionDate = 'Enter a valid next food distribution date.'
  } else if (lastDistDate && nextDistDate < lastDistDate) {
    errors.nextDistributionDate =
      'Next distribution date must be on or after the food distribution date.'
  }

  if (trimmedGuardian && trimmedGuardian.length > 120) {
    errors.guardianName = 'Guardian name must be 120 characters or fewer.'
  }

  if (trimmedRation && (trimmedRation.length < 2 || trimmedRation.length > 80)) {
    errors.rationType = 'Ration type must be between 2 and 80 characters.'
  }

  if (trimmedNotes && trimmedNotes.length > 500) {
    errors.notes = 'Notes must be 500 characters or fewer.'
  }

  return errors
}

export function validateDistributionInput({
  distributionDate,
  nextDistributionDate,
  rationType,
  notes,
}) {
  const errors = {}
  const distDate = parseLocalISODate(distributionDate)
  const nextDate = parseLocalISODate(nextDistributionDate)
  const trimmedRation = (rationType || '').trim()
  const trimmedNotes = (notes || '').trim()

  if (!distributionDate) {
    errors.distributionDate = 'Food distribution date is required.'
  } else if (!distDate) {
    errors.distributionDate = 'Enter a valid food distribution date.'
  }

  if (!nextDistributionDate) {
    errors.nextDistributionDate = 'Next food distribution date is required.'
  } else if (!nextDate) {
    errors.nextDistributionDate = 'Enter a valid next food distribution date.'
  } else if (distDate && nextDate < distDate) {
    errors.nextDistributionDate =
      'Next distribution date must be on or after the food distribution date.'
  }

  if (!trimmedRation) {
    errors.rationType = 'Ration / meal type is required.'
  } else if (trimmedRation.length < 2 || trimmedRation.length > 80) {
    errors.rationType = 'Ration type must be between 2 and 80 characters.'
  }

  if (trimmedNotes && trimmedNotes.length > 500) {
    errors.notes = 'Notes must be 500 characters or fewer.'
  }

  return errors
}

export function formatDatabaseError(error, fallback = 'An unexpected error occurred.') {
  if (!error) return fallback

  const code = error.code || ''
  const message = (error.message || '').toLowerCase()

  if (message.includes('invalid login credentials')) {
    return 'Invalid email or password. Please check your credentials and try again.'
  }
  if (message.includes('email not confirmed')) {
    return 'Your email address is not confirmed yet. Please check your inbox or resend the verification email.'
  }
  if (
    code === 'email_address_not_authorized' ||
    message.includes('not authorized')
  ) {
    return 'This Supabase project uses the built-in email service, which only delivers verification emails to project team members. Configure Custom SMTP or turn off Confirm Email in Supabase Auth Providers to allow any worker email.'
  }
  if (message.includes('user already registered')) {
    return 'An account with this email already exists. Please sign in instead.'
  }
  if (
    code === 'over_email_send_rate_limit' ||
    message.includes('rate limit') ||
    error.status === 429
  ) {
    return 'Email or API rate limit reached. Please wait a bit before requesting another email (or configure Custom SMTP in Supabase Auth).'
  }
  if (code === '42501') {
    return 'You do not have permission to access or modify this record.'
  }
  if (code === '23514') {
    if (message.includes('children_dob_range')) {
      return 'Date of birth must be between 1990-01-01 and today.'
    }
    if (message.includes('children_last_dist_after_dob')) {
      return 'Food distribution date cannot be before the child’s date of birth.'
    }
    if (message.includes('children_next_dist_after_last') || message.includes('next_after_dist')) {
      return 'Next food distribution date must be on or after the food distribution date.'
    }
    return 'Submitted values failed validation checks. Please review the form fields.'
  }
  if (code === '23505') {
    return 'A duplicate record already exists.'
  }
  if (code === 'PGRST116') {
    return 'Record not found or access denied.'
  }

  return error.message || fallback
}
