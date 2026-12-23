import { Sprout } from 'lucide-react'

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-green-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="mx-auto h-13 w-13 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shadow-md shadow-emerald-900/10">
          <Sprout className="h-7 w-7" />
        </div>
        <p className="mt-3 text-xs font-bold uppercase tracking-widest text-emerald-700">
          Anganwadi Care Portal
        </p>
        <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-7 px-6 sm:px-8 shadow-sm rounded-2xl border border-emerald-100">
          {children}
        </div>
      </div>
    </div>
  )
}
