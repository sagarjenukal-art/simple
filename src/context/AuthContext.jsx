import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigError,
} from '../lib/supabase'
import { fetchWorkerProfile } from '../services/childrenService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [workerProfile, setWorkerProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)

  const loadProfile = useCallback(async (currentUser) => {
    if (!currentUser || !supabase) {
      setWorkerProfile(null)
      return
    }
    try {
      const profile = await fetchWorkerProfile(currentUser.id)
      if (profile) {
        setWorkerProfile(profile)
      } else {
        setWorkerProfile({
          id: currentUser.id,
          email: currentUser.email || '',
          full_name:
            currentUser.user_metadata?.full_name ||
            currentUser.email?.split('@')[0] ||
            'Anganwadi Worker',
          center_name: currentUser.user_metadata?.center_name || null,
        })
      }
    } catch {
      setWorkerProfile({
        id: currentUser.id,
        email: currentUser.email || '',
        full_name:
          currentUser.user_metadata?.full_name ||
          currentUser.email?.split('@')[0] ||
          'Anganwadi Worker',
        center_name: currentUser.user_metadata?.center_name || null,
      })
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    let isMounted = true

    const initSession = async () => {
      try {
        const {
          data: { session: activeSession },
        } = await supabase.auth.getSession()

        if (!isMounted) return
        setSession(activeSession)
        setUser(activeSession?.user ?? null)
        if (activeSession?.user) {
          await loadProfile(activeSession.user)
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    initSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!isMounted) return
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true)
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false)
      }

      setSession(nextSession)
      setUser(nextSession?.user ?? null)

      if (nextSession?.user) {
        await loadProfile(nextSession.user)
      } else {
        setWorkerProfile(null)
      }
      setLoading(false)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [loadProfile])

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadProfile(user)
    }
  }, [user, loadProfile])

  const clearRecoveryFlag = useCallback(() => {
    setIsPasswordRecovery(false)
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) {
      throw error
    }
    setSession(null)
    setUser(null)
    setWorkerProfile(null)
    setIsPasswordRecovery(false)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        workerProfile,
        loading,
        isPasswordRecovery,
        clearRecoveryFlag,
        refreshProfile,
        signOut,
        configError: supabaseConfigError,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
