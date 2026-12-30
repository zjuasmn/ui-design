import React from 'react'
import { MapPin, ScanEye } from 'lucide-react'
import { ROOMS, STAGE_META, type RoomId, type Stage } from '@/lib/data'
import { cn } from '@/components/ui'

/**
 * Fullscreen dark stage for MonitorPage / ExamineeVideoPage.
 * It forces the dark token set on its own subtree with `data-theme="dark"`,
 * so these immersive pages stay dark regardless of the prototype theme.
 */
export function FullscreenStage({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div data-theme="dark" className={cn('relative min-h-screen overflow-x-hidden bg-[#07110f] text-ink', className)}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(900px_420px_at_88%_-12%,rgba(62,190,172,0.17),transparent_62%),radial-gradient(720px_380px_at_6%_108%,rgba(34,120,108,0.15),transparent_60%)]" />
        <div className="video-grid-overlay absolute inset-0 opacity-[0.28]" />
      </div>
      <div className="relative z-10 flex min-h-screen flex-col">{children}</div>
    </div>
  )
}

export function LiveBrandMark({ size = 36 }: { size?: number }) {
  return (
    <span
      className="relative inline-flex flex-none items-center justify-center overflow-hidden rounded-[11px] bg-[linear-gradient(145deg,#23b5a5,#0c6e63)] text-white shadow-[0_8px_18px_-10px_rgba(26,173,158,0.9)]"
      style={{ width: size, height: size }}
    >
      <ScanEye size={Math.round(size * 0.56)} strokeWidth={2.1} />
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.35),transparent_55%)]" />
    </span>
  )
}

export function StagePill({ stage, className }: { stage: Stage; className?: string }) {
  if (stage === 'live') {
    return (
      <span className={cn('inline-flex items-center gap-2 rounded-full border border-success-border bg-success-soft px-2.5 py-1 text-[11px] font-semibold leading-none text-success', className)}>
        <span className="live-dot" />
        {STAGE_META[stage].label}
      </span>
    )
  }
  if (stage === 'prep') {
    return (
      <span className={cn('inline-flex items-center gap-2 rounded-full border border-amber-border bg-amber-soft px-2.5 py-1 text-[11px] font-semibold leading-none text-amber-ink', className)}>
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--amber)]" />
        {STAGE_META[stage].label}
      </span>
    )
  }
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-semibold leading-none text-ink-2', className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-ink-3" />
      {STAGE_META[stage].label}
    </span>
  )
}

/** Room switcher shown in the fullscreen top bar; scope of the wall follows it. */
export function RoomTabs({
  value,
  onChange,
  label = '当前考场',
}: {
  value: RoomId
  onChange: (roomId: RoomId) => void
  label?: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="切换当前考场">
      <span className="hidden items-center gap-1 text-[11px] text-ink-3 sm:inline-flex">
        <MapPin size={12} />
        {label}
      </span>
      <div className="inline-flex rounded-[10px] border border-line bg-surface-2 p-0.5">
        {ROOMS.map(room => {
          const active = room.id === value
          return (
            <button
              key={room.id}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(room.id)}
              className={cn(
                'inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-medium transition-colors',
                active ? 'bg-brand-soft text-brand-ink' : 'text-ink-2 hover:text-ink',
              )}
            >
              {active ? <span className="h-1.5 w-1.5 rounded-full bg-brand" /> : null}
              {room.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
