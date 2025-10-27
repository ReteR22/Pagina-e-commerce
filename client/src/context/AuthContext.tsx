import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { useI18n } from './I18nContext'
import type { User } from '../types'

type AuthContextValue = {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const { t } = useI18n()

  async function login(email: string, password: string) {
    try {
      const { data } = await api.post('/api/auth/login', { email, password })
      setToken(data.token)
      setUser(data.user)
      localStorage.setItem('token', data.token)
      toast.success(t('auth_welcome'))
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? t('auth_login_error'))
      throw err
    }
  }

  // Restore session on mount
  useEffect(() => {
    const existingToken = localStorage.getItem('token')
    if (!existingToken) return
    setToken(existingToken)
    api.get('/api/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => {
        // If token invalid, clear it
        localStorage.removeItem('token')
        setToken(null)
        setUser(null)
      })
  }, [])

  async function register(name: string, email: string, password: string) {
    try {
      await api.post('/api/auth/register', { name, email, password })
      toast.success(t('auth_register_success'))
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? t('auth_register_error'))
      throw err
    }
  }

  function logout() {
    setUser(null)
    setToken(null)
    localStorage.removeItem('token')
  }

  const value = useMemo(() => ({ user, token, login, register, logout }), [user, token])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuthContext() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider')
  return ctx
}