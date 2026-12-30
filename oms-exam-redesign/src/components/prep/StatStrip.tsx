import React from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/components/ui'

export type StatTone = 'default' | 'brand' | 'success' | 'warning' | 'danger' | 'info'

export interface StatItem {
  key: string
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  icon?: LucideIcon
  tone?: StatTone
}

const TONE_TEXT: Record<StatTone, string> = {
  default: 'text-ink',
  brand: 'text-brand',
  success: 'text-success',
  warning: 'text-amber-ink',
  danger: 'text-danger',
  info: 'text-info',
}

const TONE_ICON: Record<StatTone, string> = {
  default: 'bg-surface-3 text-ink-2',
  brand: 'bg-brand-soft text-brand-ink',
  success: 'bg-success-soft text-success',
  warning: 'bg-amber-soft text-amber-ink',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
}

/** 摘要数据条：考场与座位 / 考生名单两页共用。5 列时在窄屏自动折成 2 列或 3 列。 */
export function StatStrip({
  items,
  columns = 4,
  className,
}: {
  items: StatItem[]
  columns?: 4 | 5
  className?: string
}) {
  const gridClass = columns === 5 ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-5' : 'grid-cols-2 sm:grid-cols-4'
  return (
    <div className={cn('grid gap-2.5', gridClass, className)} role="group" aria-label="摘要数据">
      {items.map((item, index) => {
        const Icon = item.icon
        const tone = item.tone ?? 'default'
        // 5 项时让末项在窄屏占满一整行，避免第二行留下半个空位；≥xl 恢复单列。
        const spanLast = columns === 5 && index === items.length - 1 ? 'col-span-2 xl:col-span-1' : ''
        return (
          <div
            key={item.key}
            className={cn('rounded-xl border border-line bg-surface px-3.5 py-3 shadow-[var(--shadow-card)]', spanLast)}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-ink-3">{item.label}</span>
              {Icon ? (
                <span className={cn('inline-flex h-6 w-6 flex-none items-center justify-center rounded-lg', TONE_ICON[tone])}>
                  <Icon size={13} strokeWidth={2} />
                </span>
              ) : null}
            </div>
            <div className={cn('num mt-1.5 text-[22px] font-semibold leading-none tracking-[-0.02em]', TONE_TEXT[tone])}>
              {item.value}
            </div>
            {item.hint ? <div className="mt-1.5 text-[11px] leading-relaxed text-ink-3">{item.hint}</div> : null}
          </div>
        )
      })}
    </div>
  )
}
