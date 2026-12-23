import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Building2, CheckCircle2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { formatDatabaseError, validateRegistrationInput } from '../utils/validation'

export function RegisterPage() {
  const { user, loading: authLoading, configError } = useAuth()
  const navigate = useNavigate()

  const [values, setValues] = useState({
    fullName: '',
    centerName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [verificationEmail, setVerificationEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendNote, setResendNote] = useState('')

  if (!authLoading && user) {
    return <Navigate to="/dashboard" replace />
  }

  const handleChange = (field, val) => {
    setValues((prev) => ({ ...prev, [field]: val }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setSubmitError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErrors = validateRegistrationInput(values)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }
    if (!supabase) {
      setSubmitError(configError || 'Supabase is not configured.')
      return
    }

    try {
      setSubmitting(true)
      setSubmitError('')
      const cleanEmail = values.email.trim()
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: values.password,
        options: {
          data: {
            full_name: values.fullName.trim(),
            center_name: values.centerName.trim() || null,
          },
          emailRedirectTo: `${window.location.origin}/login`,
        },
      })

      if (error) {
        setSubmitError(formatDatabaseError(error, 'Registration failed.'))
        return
      }

      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setSubmitError(
          'An account with this email address already exists. Please sign in or reset your password.'
        )
        return
      }

      if (data?.session) {
        navigate('/dashboard', { replace: true })
      } else {
        setVerificationEmail(cleanEmail)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleResend = async () => {
    if (!supabase || !verificationEmail) return
    try {
      setResending(true)
      setResendNote('')
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: verificationEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
        },
      })
      if (error) {
        setResendNote(formatDatabaseError(error, 'Failed to resend email.'))
      } else {
        setResendNote('Confirmation link re-sent to your email address.')
      }
    } finally {
      setResending(false)
    }
  }

  if (verificationEmail) {
    return (
      <AuthLayout
        title="Verify Your Email"
        subtitle="One step left before signing in to your worker dashboard"
      >
        <div className="text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-slate-700">
            We sent a verification link to{' '}
            <span className="font-semibold text-slate-900">{verificationEmail}</span>.
            Open the link in your email to activate your worker account.
          </p>

          {resendNote && (
            <p className="text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              {resendNote}
            </p>
          )}

          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              to="/login"
              className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Go to Sign In
            </Link>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="w-full rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60 cursor-pointer"
            >
              {resending ? 'Sending...' : 'Resend confirmation email'}
            </button>
          </div>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Worker Registration"
      subtitle="Create a secure account for your Anganwadi center"
    >
      {submitError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          {submitError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-name" className="block text-sm font-semibold text-slate-800">
            Worker Full Name <span className="text-rose-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              value={values.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              placeholder="e.g., Sunita Sharma"
              className={`w-full rounded-xl border bg-white pl-10 pr-3.5 py-2.5 text-sm ${
                errors.fullName ? 'border-rose-400' : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
          </div>
          {errors.fullName && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.fullName}</p>
          )}
        </div>

        <div>
          <label htmlFor="reg-center" className="block text-sm font-semibold text-slate-800">
            Anganwadi Center Name <span className="text-slate-400 font-normal">(Optional)</span>
          </label>
          <div className="relative mt-1.5">
            <Building2 className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="reg-center"
              type="text"
              value={values.centerName}
              onChange={(e) => handleChange('centerName', e.target.value)}
              placeholder="e.g., Center #12 — Jayanagar"
              className={`w-full rounded-xl border bg-white pl-10 pr-3.5 py-2.5 text-sm ${
                errors.centerName ? 'border-rose-400' : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
          </div>
          {errors.centerName && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.centerName}</p>
          )}
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-sm font-semibold text-slate-800">
            Email Address <span className="text-rose-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="worker@anganwadi.org"
              className={`w-full rounded-xl border bg-white pl-10 pr-3.5 py-2.5 text-sm ${
                errors.email ? 'border-rose-400' : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.email}</p>
          )}
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-sm font-semibold text-slate-800">
            Password <span className="text-rose-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={values.password}
              onChange={(e) => handleChange('password', e.target.value)}
              placeholder="Minimum 8 characters"
              className={`w-full rounded-xl border bg-white pl-10 pr-10 py-2.5 text-sm ${
                errors.password ? 'border-rose-400' : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.password}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="reg-confirm-password"
            className="block text-sm font-semibold text-slate-800"
          >
            Confirm Password <span className="text-rose-600">*</span>
          </label>
          <div className="relative mt-1.5">
            <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="reg-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={values.confirmPassword}
              onChange={(e) => handleChange('confirmPassword', e.target.value)}
              placeholder="Re-enter password"
              className={`w-full rounded-xl border bg-white pl-10 pr-3.5 py-2.5 text-sm ${
                errors.confirmPassword
                  ? 'border-rose-400'
                  : 'border-slate-200 focus:border-emerald-600'
              }`}
            />
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-xs font-medium text-rose-600">
              {errors.confirmPassword}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || Boolean(configError)}
          className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 shadow-xs transition-colors cursor-pointer"
        >
          {submitting ? 'Creating Account...' : 'Create Worker Account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-emerald-700 hover:text-emerald-800">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
