import React from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn, VideoPlaceholder } from '@/components/ui'

/**
 * Designed dark empty / standby panel built on the shared VideoPlaceholder.
 * Used by fullscreen views when there is no live picture to show.
 */
export function VideoEmptyPanel({
  icon: Icon,
  eyebrow,
  title,
  description,
  tone = 'default',
  className,
  contentClassName,
  children,
}: {
  icon: LucideIcon
  eyebrow?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  tone?: 'default' | 'offline' | 'warning'
  className?: string
  contentClassName?: string
  children?: React.ReactNode
}) {
  return (
    <VideoPlaceholder tone={tone} className={cn('w-full !rounded-2xl !p-5 md:!p-8', className)}>
      <div className={cn('flex w-full flex-col items-center text-center', contentClassName || 'max-w-xl')}>
        <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.055] text-[#9ccdc5] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
          <Icon size={26} strokeWidth={1.7} />
        </span>
        {eyebrow ? (
          <div className="mb-1.5 inline-flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.14em] text-[#84a8a0]">{eyebrow}</div>
        ) : null}
        <div className="text-balance text-[19px] font-semibold leading-snug tracking-[-0.015em] text-[#edf8f5] md:text-[22px]">{title}</div>
        {description ? (
          <div className="mt-2 max-w-lg text-balance text-[12px] leading-relaxed text-[#9ab7b0] md:text-[12.5px]">{description}</div>
        ) : null}
        {children ? <div className="mt-5 flex w-full flex-col items-center">{children}</div> : null}
      </div>
    </VideoPlaceholder>
  )
}
