import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { formatDatabaseError, validateLoginInput } from '../utils/validation'

export function LoginPage() {
  const { user, loading: authLoading, configError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [needsConfirmation, setNeedsConfirmation] = useState(false)
  const [resendMessage, setResendMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)

  if (!authLoading && user) {
    const redirectTo = location.state?.from?.pathname || '/dashboard'
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErrors = validateLoginInput({ email, password })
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
      setResendMessage('')
      setNeedsConfirmation(false)

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        if ((error.message || '').toLowerCase().includes('email not confirmed')) {
          setNeedsConfirmation(true)
        }
        setSubmitError(formatDatabaseError(error, 'Sign in failed.'))
        return
      }

      const redirectTo = location.state?.from?.pathname || '/dashboard'
      navigate(redirectTo, { replace: true })
    } finally {
      setSubmitting(false)
    }
  }

  const handleResendConfirmation = async () => {
    if (!supabase || !email.trim()) return
    try {
      setResending(true)
      setResendMessage('')
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
        },
      })
      if (error) {
        setSubmitError(formatDatabaseError(error, 'Could not resend email.'))
      } else {
        setResendMessage(
          'A confirmation email has been sent. Please check your inbox and spam folder.'
        )
      }
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthLayout
      title="Worker Sign In"
      subtitle="Access your private Anganwadi child records and food distribution schedules"
    >
      {configError && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {configError}
        </div>
      )}

      {location.state?.resetSuccess && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          Password updated successfully. Please sign in with your new password.
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 space-y-2"
        >
          <p>{submitError}</p>
          {needsConfirmation && (
            <button
              type="button"
              onClick={handleResendConfirmation}
              disabled={resending}
              className="text-xs font-semibold text-emerald-800 underline hover:text-emerald-900 cursor-pointer"
            >
              {resending ? 'Sending verification email...' : 'Resend confirmation email'}
            </button>
          )}
        </div>
      )}

      {resendMessage && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {resendMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="block text-sm font-semibold text-slate-800">
            Email Address
          </label>
          <div className="relative mt-1.5">
            <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                setErrors((prev) => ({ ...prev, email: undefined }))
                setSubmitError('')
              }}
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
          <div className="flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-sm font-semibold text-slate-800"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setErrors((prev) => ({ ...prev, password: undefined }))
                setSubmitError('')
              }}
              placeholder="Enter your password"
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

        <button
          type="submit"
          disabled={submitting || Boolean(configError)}
          className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 shadow-xs transition-colors cursor-pointer"
        >
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        New Anganwadi worker?{' '}
        <Link
          to="/register"
          className="font-semibold text-emerald-700 hover:text-emerald-800"
        >
          Create worker account
        </Link>
      </p>
    </AuthLayout>
  )
}
