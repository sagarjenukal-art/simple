import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ children }) {
  const { user, loading, configError } = useAuth()
  const location = useLocation()

  if (configError) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-rose-200 rounded-2xl shadow-sm p-6">
          <h1 className="text-lg font-semibold text-rose-800">
            Supabase Configuration Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">{configError}</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 rounded-full border-4 border-emerald-200 border-t-emerald-700 animate-spin" />
        <p className="text-sm font-medium text-emerald-900">
          Verifying worker session...
        </p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children
}
