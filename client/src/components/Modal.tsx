import React, { useEffect, useId, useRef } from 'react'
import { useI18n } from '../context/I18nContext'

type ModalProps = {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  title?: string
}

export default function Modal({ open, onClose, children, title }: ModalProps) {
  const labelId = useId()
  const descId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const previouslyFocused = useRef<Element | null>(null)
  const { t } = useI18n()

  useEffect(() => {
    if (!open) return
    previouslyFocused.current = document.activeElement
    const el = containerRef.current
    // Intentar enfocar el primer elemento interactivo, si no, el contenedor
    if (el) {
      const focusables = el.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      const first = focusables[0]
      if (first) first.focus()
      else el.focus()
    }
    // Bloquear scroll del fondo
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
      // Restaurar foco
      const prev = previouslyFocused.current as HTMLElement | null
      if (prev) {
        try { prev.focus() } catch { /* noop */ }
      }
    }
  }, [open])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby={title ? labelId : undefined} aria-describedby={descId} data-testid="modal">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div
          ref={containerRef}
          className="card p-3 max-w-4xl w-full relative"
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              onClose()
              return
            }
            if (e.key === 'Tab') {
              const el = containerRef.current
              if (!el) return
              const focusables = Array.from(
                el.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea, input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')
              ).filter((node) => node.offsetParent !== null)
              if (focusables.length === 0) return
              const first = focusables[0]
              const last = focusables[focusables.length - 1]
              if (!e.shiftKey && document.activeElement === last) {
                first.focus()
                e.preventDefault()
              }
              if (e.shiftKey && document.activeElement === first) {
                last.focus()
                e.preventDefault()
              }
            }
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <div id={labelId} className="font-semibold">{title}</div>
            <button
              type="button"
              className="px-2 py-1 rounded border"
              onClick={onClose}
              aria-label={t('close')}
            >
              {t('close')}
            </button>
          </div>
          <div id={descId}>{children}</div>
        </div>
      </div>
    </div>
  )
}