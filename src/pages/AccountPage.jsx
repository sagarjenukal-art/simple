import { useEffect, useState } from 'react'
import { Building2, CheckCircle2, Lock, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { updateWorkerProfile } from '../services/childrenService'
import {
  formatDatabaseError,
  validatePasswordResetInput,
} from '../utils/validation'

export function AccountPage() {
  const { user, workerProfile, refreshProfile } = useAuth()

  const [fullName, setFullName] = useState('')
  const [centerName, setCenterName] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMsg, setProfileMsg] = useState('')
  const [profileError, setProfileError] = useState('')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwErrors, setPwErrors] = useState({})
  const [pwSaving, setPwSaving] = useState(false)
  const [pwMsg, setPwMsg] = useState('')
  const [pwError, setPwError] = useState('')

  useEffect(() => {
    setFullName(
      workerProfile?.full_name || user?.user_metadata?.full_name || ''
    )
    setCenterName(
      workerProfile?.center_name || user?.user_metadata?.center_name || ''
    )
  }, [workerProfile, user])

  const handleProfileSave = async (e) => {
    e.preventDefault()
    if (!fullName.trim() || fullName.trim().length < 2) {
      setProfileError('Worker full name must be at least 2 characters.')
      return
    }
    if (!user) return

    try {
      setProfileSaving(true)
      setProfileError('')
      setProfileMsg('')
      await updateWorkerProfile(user.id, { fullName, centerName })
      await refreshProfile()
      setProfileMsg('Worker profile updated successfully.')
    } catch (err) {
      setProfileError(err.message || 'Failed to update profile.')
    } finally {
      setProfileSaving(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    const errs = validatePasswordResetInput({ password, confirmPassword })
    if (Object.keys(errs).length > 0) {
      setPwErrors(errs)
      return
    }
    if (!supabase) return

    try {
      setPwSaving(true)
      setPwError('')
      setPwMsg('')
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setPwError(formatDatabaseError(error, 'Could not change password.'))
        return
      }
      setPassword('')
      setConfirmPassword('')
      setPwErrors({})
      setPwMsg('Password changed successfully.')
    } finally {
      setPwSaving(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Worker Profile &amp; Security
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your Anganwadi center details and account password.
        </p>
      </div>

      {/* Profile Card */}
      <section className="rounded-2xl bg-white border border-emerald-100 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-emerald-100 bg-emerald-50/40 flex items-center gap-2.5">
          <User className="h-5 w-5 text-emerald-700" />
          <h2 className="text-base font-bold text-slate-900">Worker Details</h2>
        </div>

        <form onSubmit={handleProfileSave} className="p-6 space-y-4">
          {profileMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>{profileMsg}</span>
            </div>
          )}
          {profileError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {profileError}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-800">
              Email Address
            </label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-fullName"
                className="block text-sm font-semibold text-slate-800"
              >
                Full Name
              </label>
              <input
                id="profile-fullName"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value)
                  setProfileError('')
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="profile-centerName"
                className="block text-sm font-semibold text-slate-800"
              >
                Anganwadi Center Name
              </label>
              <div className="relative mt-1.5">
                <Building2 className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="profile-centerName"
                  type="text"
                  value={centerName}
                  onChange={(e) => setCenterName(e.target.value)}
                  placeholder="e.g., Center #12"
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={profileSaving}
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {profileSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </section>

      {/* Change Password Card */}
      <section className="rounded-2xl bg-white border border-emerald-100 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-emerald-100 bg-emerald-50/40 flex items-center gap-2.5">
          <Lock className="h-5 w-5 text-emerald-700" />
          <h2 className="text-base font-bold text-slate-900">Change Password</h2>
        </div>

        <form onSubmit={handlePasswordChange} className="p-6 space-y-4">
          {pwMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              <span>{pwMsg}</span>
            </div>
          )}
          {pwError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {pwError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="account-new-pw"
                className="block text-sm font-semibold text-slate-800"
              >
                New Password
              </label>
              <input
                id="account-new-pw"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setPwErrors((prev) => ({ ...prev, password: undefined }))
                }}
                placeholder="Minimum 8 characters"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              />
              {pwErrors.password && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {pwErrors.password}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="account-confirm-pw"
                className="block text-sm font-semibold text-slate-800"
              >
                Confirm Password
              </label>
              <input
                id="account-confirm-pw"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value)
                  setPwErrors((prev) => ({ ...prev, confirmPassword: undefined }))
                }}
                placeholder="Re-enter new password"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
              />
              {pwErrors.confirmPassword && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {pwErrors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={pwSaving}
              className="rounded-xl border border-emerald-700 bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
