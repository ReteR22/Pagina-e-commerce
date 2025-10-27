import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../lib/api'
import toast from 'react-hot-toast'
import { useI18n } from './I18nContext'
import type { AdminSettings } from '../types'

type SettingsContextValue = {
  settings: AdminSettings | null
  refresh: () => Promise<void>
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

function normalizeEnabled(val: any): Record<string, boolean> {
  if (!val) return { home: true, products: true, contact: true }
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) {
        const obj: Record<string, boolean> = {}
        parsed.forEach((k) => (obj[k] = true))
        return obj
      }
      if (typeof parsed === 'object' && parsed) return parsed as Record<string, boolean>
    } catch {}
  }
  if (typeof val === 'object') return val as Record<string, boolean>
  return { home: true, products: true, contact: true }
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AdminSettings | null>(null)
  const { t } = useI18n()

  async function load() {
    try {
      const { data } = await api.get('/api/admin/settings')
      if (!data) {
        setSettings({
          id: 0,
          primaryColor: '#F7BFC7',
          secondaryColor: '#EAE6DA',
          logoUrl: null,
          darkModeDefault: false,
          enabledSections: { home: true, products: true, contact: true },
        })
      } else {
        setSettings({
          id: data.id ?? 0,
          primaryColor: data.primaryColor || '#F7BFC7',
          secondaryColor: data.secondaryColor || '#EAE6DA',
          logoUrl: data.logoUrl || null,
          darkModeDefault: !!data.darkModeDefault,
          enabledSections: normalizeEnabled(data.enabledSections),
        })
      }
    } catch (err) {
      console.error(err)
      toast.error(t('settings_error_load'))
      setSettings({
        id: 0,
        primaryColor: '#F7BFC7',
        secondaryColor: '#EAE6DA',
        logoUrl: null,
        darkModeDefault: false,
        enabledSections: { home: true, products: true, contact: true },
      })
    }
  }

  useEffect(() => {
    load()
  }, [])

  // Apply brand color CSS variable for dynamic accents
  useEffect(() => {
    if (!settings) return
    const root = document.documentElement
    root.style.setProperty('--brand-color', settings.primaryColor)
    root.style.setProperty('--brand-secondary', settings.secondaryColor)
  }, [settings])

  const value = useMemo(() => ({ settings, refresh: load }), [settings])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettingsContext() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettingsContext must be used within SettingsProvider')
  return ctx
}