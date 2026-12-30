import React from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/components/ui'

export type OpsStatTone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger'

const TONE_STYLES: Record<OpsStatTone, { iconWrap: string; value: string }> = {
  neutral: { iconWrap: 'bg-surface-3 text-ink-2', value: 'text-ink' },
  brand: { iconWrap: 'bg-brand-soft text-brand-ink', value: 'text-ink' },
  info: { iconWrap: 'bg-info-soft text-info', value: 'text-ink' },
  success: { iconWrap: 'bg-success-soft text-success', value: 'text-ink' },
  warning: { iconWrap: 'bg-amber-soft text-amber-ink', value: 'text-amber-ink' },
  danger: { iconWrap: 'bg-danger-soft text-danger', value: 'text-danger' },
}

export function OpsStatCard({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  tone = 'neutral',
  className,
}: {
  label: React.ReactNode
  value: React.ReactNode
  unit?: React.ReactNode
  hint?: React.ReactNode
  icon?: LucideIcon
  tone?: OpsStatTone
  className?: string
}) {
  const style = TONE_STYLES[tone]
  return (
    <div className={cn('card flex min-w-0 flex-col p-4', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-ink-2">{label}</div>
          <div className="mt-1.5 flex items-baseline gap-1">
            <span className={cn('num text-[26px] font-semibold leading-none tracking-[-0.02em]', style.value)}>{value}</span>
            {unit ? <span className="text-xs font-medium text-ink-2">{unit}</span> : null}
          </div>
        </div>
        {Icon ? (
          <span className={cn('inline-flex h-9 w-9 flex-none items-center justify-center rounded-[10px]', style.iconWrap)}>
            <Icon size={17} strokeWidth={1.9} />
          </span>
        ) : null}
      </div>
      {hint ? <div className="mt-2.5 text-[11px] leading-relaxed text-ink-3">{hint}</div> : null}
    </div>
  )
}
