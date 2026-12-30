import React from 'react'
import { ArrowLeftRight, Check, MapPin, MoveRight, UserPlus, UserRoundCheck } from 'lucide-react'
import { Badge, ProgressBar, cn } from '@/components/ui'
import { formatSeatNo, type DraftExaminee, type PrepRoom, type SeatSelection } from './seatTypes'

export interface SeatBoardProps {
  rooms: PrepRoom[]
  draft: DraftExaminee[]
  selection: SeatSelection
  locked: boolean
  pendingIds: Set<string>
  onSeatClick: (roomId: string, seat: number) => void
}

/** 考场座位网格：点击已排座 / 空座位由 ManagePage 统一处理移动、交换与分配。 */
export function SeatBoard({ rooms, draft, selection, locked, pendingIds, onSeatClick }: SeatBoardProps) {
  return (
    <div className="space-y-4">
      {rooms.map(room => {
        const occupants = new Map<number, DraftExaminee>()
        draft.forEach(row => {
          if (row.roomId === room.id && row.seat !== null) occupants.set(row.seat, row)
        })
        return (
          <RoomSeatCard
            key={room.id}
            room={room}
            occupants={occupants}
            selection={selection}
            locked={locked}
            pendingIds={pendingIds}
            onSeatClick={onSeatClick}
          />
        )
      })}
    </div>
  )
}

function RoomSeatCard({
  room,
  occupants,
  selection,
  locked,
  pendingIds,
  onSeatClick,
}: {
  room: PrepRoom
  occupants: Map<number, DraftExaminee>
  selection: SeatSelection
  locked: boolean
  pendingIds: Set<string>
  onSeatClick: (roomId: string, seat: number) => void
}) {
  const assigned = occupants.size
  const emptyCount = Math.max(0, room.capacity - assigned)
  const full = room.capacity > 0 && assigned >= room.capacity
  const overflow = assigned > room.capacity
  const seats = Array.from({ length: room.capacity }, (_, index) => index + 1)
  const selectedSeat = selection?.kind === 'seat' && selection.roomId === room.id ? selection.seat : null
  const assignMode = selection?.kind === 'examinee'
  const moveMode = selection?.kind === 'seat'

  return (
    <section id={`seat-room-${room.id}`} className="card scroll-mt-[78px] overflow-hidden" aria-label={`${room.name}座位安排`}>
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3.5 md:flex-row md:items-start md:justify-between md:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{room.name}</h2>
            <Badge tone={room.mode === '线上' ? 'info' : 'neutral'}>{room.mode}</Badge>
            <Badge tone="neutral" icon={MapPin}>{room.shortLocation}考点</Badge>
            {room.isNew ? <Badge tone="brand">本地新增</Badge> : null}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-3">
            <span className="inline-flex items-center gap-1">
              <UserRoundCheck size={12} />
              主监考 <span className="text-ink-2">{room.mainSupervisor}</span>
            </span>
            {room.supervisors.length > 0 ? (
              <span>监考员 <span className="text-ink-2">{room.supervisors.join('、')}</span></span>
            ) : (
              <span>未指派其他监考员</span>
            )}
            <span>容量 {room.capacity} 座</span>
          </div>
        </div>
        <div className="flex flex-none flex-col gap-1.5 md:items-end">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-2">
            <span>
              已分配 <span className="num text-[13px] font-semibold text-ink">{assigned}</span> / {room.capacity}
            </span>
            {emptyCount > 0 ? <span className="text-ink-3">空座位 {emptyCount}</span> : null}
            {full && !overflow ? <Badge tone="success">已满</Badge> : null}
            {overflow ? <Badge tone="warning">超出容量</Badge> : null}
          </div>
          <div className="w-32 md:w-40">
            <ProgressBar value={Math.min(assigned, room.capacity)} max={Math.max(room.capacity, 1)} />
          </div>
        </div>
      </div>

      <div className="p-3.5 md:p-5">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8">
          {seats.map(seat => {
            const occupant = occupants.get(seat)
            const selected = selectedSeat === seat
            const pending = occupant ? pendingIds.has(occupant.id) : false
            const emptyTarget = !locked && !occupant && (assignMode || moveMode)

            let toneClass = ''
            if (occupant) {
              if (selected) {
                toneClass = 'border-[var(--seat-selected)] bg-brand-soft text-brand-ink ring-2 ring-[var(--seat-selected)]'
              } else if (locked) {
                toneClass = 'cursor-default border-[var(--seat-normal-border)] bg-[var(--seat-normal-bg)] text-[var(--seat-normal-ink)]'
              } else {
                toneClass =
                  'border-[var(--seat-normal-border)] bg-[var(--seat-normal-bg)] text-[var(--seat-normal-ink)] hover:-translate-y-px hover:border-[var(--seat-selected)] hover:shadow-card'
              }
            } else if (locked) {
              toneClass = 'cursor-default border-dashed border-line bg-surface-2 text-ink-3'
            } else if (emptyTarget) {
              toneClass = 'border-dashed border-brand bg-brand-soft text-brand-ink hover:-translate-y-px hover:shadow-card'
            } else {
              toneClass =
                'border-dashed border-line-strong bg-surface-2 text-ink-3 hover:border-brand hover:bg-brand-soft hover:text-brand-ink'
            }

            const emptyLabel = assignMode ? '分配至此' : moveMode ? '移动至此' : '空座位'
            const ariaLabel = occupant
              ? `${room.name} ${formatSeatNo(seat)} 号位，${occupant.name}${selected ? '，已选中' : pending ? '，有未保存变更' : ''}${!locked && moveMode && !selected ? '，点击与当前选中考生交换' : ''}`
              : `${room.name} ${formatSeatNo(seat)} 号位，空座位${emptyTarget ? (assignMode ? '，点击分配给已选考生' : '，点击移动已选考生至此') : ''}`
            const tooltip = occupant
              ? `${occupant.name} · ${occupant.username} · ${room.name} ${formatSeatNo(seat)} 号位${pending ? '（未保存）' : ''}`
              : `${room.name} ${formatSeatNo(seat)} 号位（空）`

            return (
              <button
                key={seat}
                type="button"
                disabled={locked}
                onClick={() => onSeatClick(room.id, seat)}
                aria-pressed={selected}
                aria-label={ariaLabel}
                title={tooltip}
                className={cn(
                  'group relative flex h-[66px] w-full flex-col justify-between rounded-[11px] border px-2.5 py-2 text-left transition-all duration-150',
                  toneClass,
                )}
              >
                <span className="flex items-center justify-between gap-1">
                  <span className="mono text-[10px] font-semibold leading-none opacity-70">{formatSeatNo(seat)}</span>
                  <span className="flex items-center gap-1">
                    {pending ? <span className="h-1.5 w-1.5 rounded-full bg-[var(--amber)]" aria-hidden /> : null}
                    {selected ? <Check size={12} strokeWidth={2.8} aria-hidden /> : null}
                    {!selected && occupant && moveMode && !locked ? (
                      <ArrowLeftRight size={11} strokeWidth={2} className="opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                    ) : null}
                  </span>
                </span>
                {occupant ? (
                  <span className="truncate text-[13px] font-semibold leading-tight">{occupant.name}</span>
                ) : (
                  <span className="flex items-center gap-1 truncate text-[11px] font-medium leading-tight">
                    {emptyTarget ? (
                      assignMode ? (
                        <UserPlus size={12} className="flex-none" aria-hidden />
                      ) : (
                        <MoveRight size={12} className="flex-none" aria-hidden />
                      )
                    ) : null}
                    <span className="truncate">{emptyLabel}</span>
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
          座位号按从左到右、从上到下排列；共 {room.capacity} 个座位，空余 {emptyCount} 个。
        </p>
      </div>
    </section>
  )
}
