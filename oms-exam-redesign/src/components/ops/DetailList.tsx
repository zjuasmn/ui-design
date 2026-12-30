import React from 'react'
import { cn } from '@/components/ui'

export interface DetailItem {
  label: React.ReactNode
  value: React.ReactNode
  hint?: React.ReactNode
  full?: boolean
}

export function DetailList({
  items,
  columns = 2,
  className,
}: {
  items: DetailItem[]
  columns?: 1 | 2
  className?: string
}) {
  return (
    <dl className={cn('grid gap-x-6 gap-y-4', columns === 2 && 'sm:grid-cols-2', className)}>
      {items.map((item, index) => (
        <div key={index} className={cn('min-w-0', item.full && 'sm:col-span-2')}>
          <dt className="kv-label">{item.label}</dt>
          <dd className="kv-value min-w-0 break-words">{item.value}</dd>
          {item.hint ? <dd className="mt-0.5 text-[11px] font-normal leading-relaxed text-ink-3">{item.hint}</dd> : null}
        </div>
      ))}
    </dl>
  )
}
