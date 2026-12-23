import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Lock } from 'lucide-react'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { formatDatabaseError, validatePasswordResetInput } from '../utils/validation'

export function ResetPasswordPage() {
  const { user, loading: authLoading, isPasswordRecovery, clearRecoveryFlag } = useAuth()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [verifyingToken, setVerifyingToken] = useState(false)

  useEffect(() => {
    const code = searchParams.get('code')
    const tokenHash = searchParams.get('token_hash')
    const type = searchParams.get('type')

    if (!supabase) return

    if (code) {
      setVerifyingToken(true)
      supabase.auth
        .exchangeCodeForSession(code)
        .then(({ error }) => {
          if (error) {
            setSubmitError(
              formatDatabaseError(
                error,
                'Your password reset link is invalid or expired. Please request a new one.'
              )
            )
          }
        })
        .finally(() => setVerifyingToken(false))
    } else if (tokenHash && type === 'recovery') {
      setVerifyingToken(true)
      supabase.auth
        .verifyOtp({ token_hash: tokenHash, type: 'recovery' })
        .then(({ error }) => {
          if (error) {
            setSubmitError(
              formatDatabaseError(
                error,
                'Your password reset link is invalid or expired. Please request a new one.'
              )
            )
          }
        })
        .finally(() => setVerifyingToken(false))
    }
  }, [searchParams])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErrors = validatePasswordResetInput({ password, confirmPassword })
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }
    if (!supabase) {
      setSubmitError('Supabase is not configured.')
      return
    }

    try {
      setSubmitting(true)
      setSubmitError('')
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setSubmitError(formatDatabaseError(error, 'Could not update password.'))
        return
      }

      clearRecoveryFlag()
      await supabase.auth.signOut()
      navigate('/login', { replace: true, state: { resetSuccess: true } })
    } finally {
      setSubmitting(false)
    }
  }

  const readyToReset = Boolean(user || isPasswordRecovery)

  return (
    <AuthLayout
      title="Set New Password"
      subtitle="Choose a strong password for your Anganwadi worker account"
    >
      {authLoading || verifyingToken ? (
        <div className="py-6 text-center space-y-3">
          <div className="mx-auto h-8 w-8 rounded-full border-4 border-emerald-200 border-t-emerald-700 animate-spin" />
          <p className="text-sm text-slate-600">Verifying password reset link...</p>
        </div>
      ) : !readyToReset ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-slate-700">
            {submitError ||
              'This password reset link is missing, invalid, or has expired.'}
          </p>
          <Link
            to="/forgot-password"
            className="inline-flex justify-center w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Request a New Reset Link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {submitError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {submitError}
            </div>
          )}

          <div>
            <label htmlFor="reset-password" className="block text-sm font-semibold text-slate-800">
              New Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reset-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setErrors((prev) => ({ ...prev, password: undefined }))
                  setSubmitError('')
                }}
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
              htmlFor="reset-confirm-password"
              className="block text-sm font-semibold text-slate-800"
            >
              Confirm New Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="reset-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  setErrors((prev) => ({ ...prev, confirmPassword: undefined }))
                  setSubmitError('')
                }}
                placeholder="Re-enter new password"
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
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
