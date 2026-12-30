import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { LucideIcon } from 'lucide-react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Copy,
  Info,
  X,
} from 'lucide-react'

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-soft' | 'amber-soft'
type ButtonSize = 'md' | 'sm' | 'xs'

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  children,
  className,
  type = 'button',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: LucideIcon
  iconRight?: LucideIcon
}) {
  const variantClass: Record<ButtonVariant, string> = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
    'danger-soft': 'btn-danger-soft',
    'amber-soft': 'btn-amber-soft',
  }
  const sizeClass = size === 'sm' ? 'btn-sm' : size === 'xs' ? 'btn-xs' : ''
  const iconSize = size === 'xs' ? 13 : 15
  return (
    <button type={type} className={cn('btn', variantClass[variant], sizeClass, className)} {...rest}>
      {Icon ? <Icon size={iconSize} strokeWidth={2} className="flex-none" /> : null}
      {children ? <span className="inline-flex items-center">{children}</span> : null}
      {IconRight ? <IconRight size={iconSize} strokeWidth={2} className="flex-none" /> : null}
    </button>
  )
}

export function IconButton({
  icon: Icon,
  label,
  className,
  size = 'md',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon
  label: string
  size?: 'md' | 'sm'
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('icon-btn', size === 'sm' && 'h-7 w-7', className)}
      {...rest}
    >
      <Icon size={size === 'sm' ? 15 : 17} strokeWidth={1.9} />
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Badge / dots / avatars                                              */
/* ------------------------------------------------------------------ */
export type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info'

const badgeToneClass: Record<Tone, string> = {
  neutral: 'badge-neutral',
  brand: 'badge-brand',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  info: 'badge-info',
}

export function Badge({
  tone = 'neutral',
  dot = false,
  icon: Icon,
  children,
  className,
}: {
  tone?: Tone
  dot?: boolean
  icon?: LucideIcon
  children: React.ReactNode
  className?: string
}) {
  return (
    <span className={cn('badge', badgeToneClass[tone], className)}>
      {dot ? <span className="badge-dot" /> : null}
      {Icon ? <Icon size={12} strokeWidth={2.2} /> : null}
      {children}
    </span>
  )
}

export function StatusDot({ tone = 'neutral', pulse = false }: { tone?: Tone; pulse?: boolean }) {
  const color =
    tone === 'success' || tone === 'brand'
      ? 'bg-[var(--success)]'
      : tone === 'warning'
        ? 'bg-[var(--amber)]'
        : tone === 'danger'
          ? 'bg-[var(--danger)]'
          : tone === 'info'
            ? 'bg-[var(--info)]'
            : 'bg-ink-3'
  return <span className={cn('inline-block h-2 w-2 rounded-full', color, pulse && 'animate-pulse')} />
}

const AVATAR_TONES = [
  'bg-brand-soft text-brand-ink',
  'bg-amber-soft text-amber-ink',
  'bg-info-soft text-info',
  'bg-surface-3 text-ink-2',
  'bg-success-soft text-success',
]

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const char = (name || '?').trim().slice(0, 1)
  let hash = 0
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) % 997
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length]
  const dims = size === 'sm' ? 'h-7 w-7 text-[11px]' : size === 'lg' ? 'h-11 w-11 text-base' : 'h-8 w-8 text-xs'
  return (
    <span className={cn('inline-flex flex-none items-center justify-center rounded-full font-semibold', dims, tone, className)}>
      {char}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Page header                                                         */
/* ------------------------------------------------------------------ */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
}: {
  eyebrow?: string
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  meta?: React.ReactNode
}) {
  return (
    <div className="mb-5 flex flex-col gap-4 md:mb-6 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow ? <div className="eyebrow">{eyebrow}</div> : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="page-title">{title}</h1>
          {meta}
        </div>
        {description ? <p className="page-desc">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-none flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Banners                                                             */
/* ------------------------------------------------------------------ */
const bannerTone: Record<Tone, { wrap: string; icon: LucideIcon }> = {
  neutral: { wrap: 'border-line bg-surface-2 text-ink-2', icon: Info },
  brand: { wrap: 'border-brand/20 bg-brand-soft text-brand-ink', icon: Info },
  info: { wrap: 'border-info-border bg-info-soft text-info', icon: Info },
  success: { wrap: 'border-success-border bg-success-soft text-success', icon: CheckCircle2 },
  warning: { wrap: 'border-amber-border bg-amber-soft text-amber-ink', icon: AlertTriangle },
  danger: { wrap: 'border-danger-border bg-danger-soft text-danger', icon: CircleAlert },
}

export function Banner({
  tone = 'info',
  icon,
  title,
  children,
  action,
  className,
}: {
  tone?: Tone
  icon?: LucideIcon
  title?: React.ReactNode
  children?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  const meta = bannerTone[tone]
  const Icon = icon || meta.icon
  return (
    <div className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-[13px]', meta.wrap, className)} role={tone === 'danger' || tone === 'warning' ? 'status' : undefined}>
      <Icon size={17} strokeWidth={2} className="mt-0.5 flex-none" />
      <div className="min-w-0 flex-1">
        {title ? <div className="font-semibold">{title}</div> : null}
        {children ? <div className={cn('leading-relaxed', title && 'mt-0.5 opacity-90')}>{children}</div> : null}
      </div>
      {action ? <div className="flex-none">{action}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tabs                                                                */
/* ------------------------------------------------------------------ */
export interface TabItem<T extends string = string> {
  value: T
  label: React.ReactNode
  icon?: LucideIcon
  count?: number | string
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  className,
  size = 'md',
}: {
  items: TabItem<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
  size?: 'md' | 'sm'
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const handleKey = (event: React.KeyboardEvent, index: number) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const dir = event.key === 'ArrowRight' ? 1 : -1
    const next = (index + dir + items.length) % items.length
    onChange(items[next].value)
    refs.current[next]?.focus()
  }
  return (
    <div role="tablist" aria-label="页面分区" className={cn('flex items-center gap-1', className)}>
      {items.map((item, index) => {
        const active = item.value === value
        const Icon = item.icon
        return (
          <button
            key={item.value}
            ref={el => { refs.current[index] = el }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={event => handleKey(event, index)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[9px] font-medium transition-all',
              size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3.5 text-[13px]',
              active
                ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(13,38,35,0.08)]'
                : 'text-ink-2 hover:bg-surface-2 hover:text-ink',
            )}
          >
            {Icon ? <Icon size={15} strokeWidth={1.9} /> : null}
            {item.label}
            {item.count !== undefined ? (
              <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-semibold', active ? 'bg-brand-soft text-brand-ink' : 'bg-surface-3 text-ink-2')}>
                {item.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Form controls                                                       */
/* ------------------------------------------------------------------ */
export function Field({
  label,
  hint,
  required,
  children,
  className,
  htmlFor,
}: {
  label?: React.ReactNode
  hint?: React.ReactNode
  required?: boolean
  children: React.ReactNode
  className?: string
  htmlFor?: string
}) {
  return (
    <div className={className}>
      {label ? (
        <label className="label" htmlFor={htmlFor}>
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </label>
      ) : null}
      {children}
      {hint ? <div className="field-hint">{hint}</div> : null}
    </div>
  )
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
  id,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label?: React.ReactNode
  description?: React.ReactNode
  disabled?: boolean
  id?: string
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      {label ? (
        <label htmlFor={id} className="min-w-0 cursor-pointer">
          <span className="block text-[13px] font-medium text-ink">{label}</span>
          {description ? <span className="mt-0.5 block text-xs leading-relaxed text-ink-2">{description}</span> : null}
        </label>
      ) : null}
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={typeof label === 'string' ? label : '开关'}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 inline-flex h-5 w-9 flex-none items-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'border-brand bg-brand' : 'border-line-strong bg-surface-3',
        )}
      >
        <span
          className={cn(
            'block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform',
            checked ? 'translate-x-[17px]' : 'translate-x-[2px]',
          )}
        />
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('empty-state', className)}>
      {Icon ? (
        <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface-3 text-ink-2">
          <Icon size={20} strokeWidth={1.8} />
        </span>
      ) : null}
      <div className="text-sm font-semibold text-ink">{title}</div>
      {description ? <div className="mt-1 max-w-md text-xs leading-relaxed text-ink-2">{description}</div> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Copy button                                                         */
/* ------------------------------------------------------------------ */
export function CopyButton({ value, label = '复制', className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const handle = async () => {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      // prototype: clipboard may be unavailable in non-secure contexts
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }
  return (
    <button type="button" onClick={handle} className={cn('icon-btn h-7 w-7', className)} aria-label={copied ? '已复制' : label} title={copied ? '已复制' : label}>
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Dialog behaviour (focus trap, ESC, restore focus)                   */
/* ------------------------------------------------------------------ */
function useDialog(open: boolean, onClose: () => void, panelRef: React.RefObject<HTMLDivElement>) {
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const timer = window.setTimeout(() => {
      const panel = panelRef.current
      if (!panel) return
      const explicit = panel.querySelector<HTMLElement>('[data-autofocus]')
      const bodyTarget = panel.querySelector<HTMLElement>('[data-modal-body] input, [data-modal-body] textarea, [data-modal-body] select, [data-modal-body] button, [data-modal-body] a[href]')
      const fallback = panel.querySelector<HTMLElement>('button:not([data-modal-close]), a[href], input, select, textarea')
      ;(explicit || bodyTarget || fallback)?.focus()
    }, 30)
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const nodes = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter(node => node.getClientRects().length > 0)
      if (nodes.length === 0) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open, panelRef])
}

const MODAL_WIDTH = { sm: 'max-w-[420px]', md: 'max-w-[540px]', lg: 'max-w-[720px]', xl: 'max-w-[920px]' }

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  hideClose = false,
  bodyClassName,
}: {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  footer?: React.ReactNode
  size?: keyof typeof MODAL_WIDTH
  hideClose?: boolean
  bodyClassName?: string
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  useDialog(open, onClose, panelRef)
  const titleId = useId()
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[rgba(5,19,17,0.5)] p-4 backdrop-blur-[2px]" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn('fade-in my-auto w-full overflow-hidden rounded-[16px] border border-line bg-surface shadow-[var(--shadow-pop)]', MODAL_WIDTH[size])}
      >
        <div className="flex items-start justify-between gap-4 px-5 pb-3 pt-5">
          <div className="min-w-0">
            {title ? <h2 id={titleId} className="text-base font-semibold tracking-[-0.01em] text-ink">{title}</h2> : null}
            {description ? <p className="mt-1 text-xs leading-relaxed text-ink-2">{description}</p> : null}
          </div>
          {!hideClose ? (
            <button type="button" data-modal-close aria-label="关闭" className="icon-btn -mr-1 -mt-1" onClick={onClose}>
              <X size={17} />
            </button>
          ) : null}
        </div>
        {children ? <div data-modal-body className={cn('max-h-[65vh] overflow-y-auto px-5 pb-5', bodyClassName)}>{children}</div> : null}
        {footer ? <div className="flex items-center justify-end gap-2 border-t border-line bg-surface-2 px-5 py-3.5">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  widthClass = 'w-full max-w-[420px]',
}: {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
  footer?: React.ReactNode
  widthClass?: string
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  useDialog(open, onClose, panelRef)
  const titleId = useId()
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[100] flex justify-end bg-[rgba(5,19,17,0.46)] backdrop-blur-[2px]" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn('slide-in-right flex h-full flex-col border-l border-line bg-surface shadow-[var(--shadow-pop)]', widthClass)}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            {title ? <h2 id={titleId} className="text-base font-semibold text-ink">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-xs text-ink-2">{description}</p> : null}
          </div>
          <button type="button" data-modal-close aria-label="关闭" className="icon-btn -mr-1 -mt-1" onClick={onClose}>
            <X size={17} />
          </button>
        </div>
        <div data-modal-body className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? <div className="flex items-center justify-end gap-2 border-t border-line bg-surface-2 px-5 py-3.5">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------------ */
/* Misc visual helpers                                                 */
/* ------------------------------------------------------------------ */
export function ProgressBar({ value, max = 100, tone = 'brand' }: { value: number; max?: number; tone?: 'brand' | 'warning' | 'danger' }) {
  const pct = Math.max(0, Math.min(100, Math.round((value / Math.max(max, 1)) * 100)))
  const bg = tone === 'warning' ? 'bg-[var(--amber)]' : tone === 'danger' ? 'bg-[var(--danger)]' : 'bg-brand'
  return (
    <div className="progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span className={bg} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function QrPlaceholder({ size = 176, label = '考试码二维码（原型占位）' }: { size?: number; label?: string }) {
  const cells = useMemo(() => {
    const grid: boolean[][] = []
    let seed = 20261229
    for (let y = 0; y < 29; y += 1) {
      const row: boolean[] = []
      for (let x = 0; x < 29; x += 1) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff
        row.push(((seed >> 16) & 1) === 1)
      }
      grid.push(row)
    }
    const finder = (ox: number, oy: number) => {
      for (let y = 0; y < 7; y += 1) {
        for (let x = 0; x < 7; x += 1) {
          const border = x === 0 || y === 0 || x === 6 || y === 6
          const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4
          grid[oy + y][ox + x] = border || inner
        }
      }
    }
    finder(0, 0)
    finder(22, 0)
    finder(0, 22)
    return grid
  }, [])
  return (
    <svg width={size} height={size} viewBox="0 0 29 29" role="img" aria-label={label} className="rounded-[10px] bg-white p-2 shadow-sm ring-1 ring-black/5">
      {cells.map((row, y) => row.map((on, x) => on ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#0c2623" /> : null))}
    </svg>
  )
}

export function VideoPlaceholder({
  label,
  sublabel,
  icon: Icon,
  tone = 'default',
  className,
  children,
}: {
  label?: React.ReactNode
  sublabel?: React.ReactNode
  icon?: LucideIcon
  tone?: 'default' | 'offline' | 'warning'
  className?: string
  children?: React.ReactNode
}) {
  const toneRing = tone === 'warning' ? 'ring-1 ring-amber-400/40' : tone === 'offline' ? 'opacity-70' : ''
  return (
    <div className={cn('video-placeholder video-grid-overlay flex flex-col items-center justify-center gap-2 text-center', toneRing, className)}>
      {Icon ? <Icon size={24} strokeWidth={1.5} className="text-[#9ccdc5]" /> : null}
      {label ? <div className="text-[13px] font-semibold text-[#e4f4f0]">{label}</div> : null}
      {sublabel ? <div className="text-[11px] text-[#91b0a9]">{sublabel}</div> : null}
      {children}
    </div>
  )
}

export function KV({ label, children, className }: { label: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="kv-label">{label}</div>
      <div className="kv-value">{children}</div>
    </div>
  )
}

export function IconText({ icon: Icon, children, className }: { icon: LucideIcon; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <Icon size={14} strokeWidth={1.9} className="flex-none opacity-75" />
      {children}
    </span>
  )
}

export function BackLink({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-ink-2 transition-colors hover:text-ink">
      <ChevronLeft size={14} />
      {label}
    </button>
  )
}

export function Pager({
  page,
  pageCount,
  onChange,
}: {
  page: number
  pageCount: number
  onChange: (page: number) => void
}) {
  if (pageCount <= 1) return null
  return (
    <div className="flex items-center gap-1.5">
      <button type="button" aria-label="上一页" disabled={page <= 0} onClick={() => onChange(page - 1)} className="icon-btn h-8 w-8 disabled:opacity-35">
        <ChevronLeft size={15} />
      </button>
      <span className="num px-1 text-xs text-ink-2">
        {page + 1} / {pageCount}
      </span>
      <button type="button" aria-label="下一页" disabled={page >= pageCount - 1} onClick={() => onChange(page + 1)} className="icon-btn h-8 w-8 disabled:opacity-35">
        <ChevronRight size={15} />
      </button>
    </div>
  )
}
