type ChipProps = {
  label: string
  selected?: boolean
  onClick?: () => void
  onRemove?: () => void
  disabled?: boolean
  size?: 'sm' | 'md'
  variant?: 'filter' | 'tag'
  className?: string
}

export default function Chip({
  label,
  selected = false,
  onClick,
  onRemove,
  disabled = false,
  size = 'sm',
  variant = 'filter',
  className = '',
}: ChipProps) {
  const { t } = useI18n()
  const base = 'inline-flex items-center gap-1 rounded-full border'
  const sizeCls = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
  const neutral = 'bg-secondary-100 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700'
  const selectedCls = 'bg-primary-100 text-primary-700 border-primary-200'
  const interactive = onClick || onRemove
  const disabledCls = disabled ? 'opacity-50 cursor-not-allowed' : interactive ? 'cursor-pointer' : ''
  const cls = [
    base,
    sizeCls,
    variant === 'tag' ? neutral : selected ? selectedCls : neutral,
    disabledCls,
    className,
  ].join(' ')

  const handleClick = () => {
    if (disabled) return
    if (onClick) onClick()
  }

  return (
    <span className={cls} onClick={handleClick} role={interactive ? 'button' : undefined}>
      <span>{label}</span>
      {onRemove && !disabled && (
        <button
          type="button"
          className="ml-1 px-1 rounded hover:bg-secondary-200 dark:hover:bg-neutral-700"
          onClick={(e) => { e.stopPropagation(); onRemove() }}
          aria-label={t('remove')}
        >
          ✕
        </button>
      )}
    </span>
  )
}
import { useI18n } from '../context/I18nContext'