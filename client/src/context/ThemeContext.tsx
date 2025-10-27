import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useSettingsContext } from './SettingsContext'

type Theme = 'light' | 'dark'

type ThemeContextValue = {
  theme: Theme
  setTheme: (t: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>('light')
  const initializedRef = useRef(false)
  const { settings } = useSettingsContext()

  // Load from localStorage
  useEffect(() => {
    if (initializedRef.current) return
    const stored = localStorage.getItem('theme') as Theme | null
    if (stored) {
      setTheme(stored)
      initializedRef.current = true
      return
    }
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const defaultDark = settings?.darkModeDefault ?? false
    const initial: Theme = defaultDark ? 'dark' : prefersDark ? 'dark' : 'light'
    setTheme(initial)
    initializedRef.current = true
  }, [settings?.darkModeDefault])

  // Apply to document and persist
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') root.classList.add('dark')
    else root.classList.remove('dark')
    localStorage.setItem('theme', theme)
  }, [theme])

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }),
    [theme]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useThemeContext() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useThemeContext must be used within ThemeProvider')
  return ctx
}