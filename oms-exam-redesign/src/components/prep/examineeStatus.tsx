import React from 'react'
import { MessageSquareText } from 'lucide-react'
import { ROOMS, type ExamineeRow, type Stage } from '@/lib/data'
import { Badge, StatusDot, cn, type Tone } from '@/components/ui'
import { formatSeatNo } from './seatTypes'

export interface AttentionChip {
  key: string
  label: string
  tone: Tone
  title: string
}

export function roomNameOf(row: ExamineeRow): string {
  if (!row.roomId) return '未分配'
  return ROOMS.find(room => room.id === row.roomId)?.name ?? '未知考场'
}

export function seatLabelOf(row: ExamineeRow): string {
  if (!row.roomId || row.seat === null) return '未分配考场与座位'
  return `${roomNameOf(row)} ${formatSeatNo(row.seat)} 号位`
}

/** “离线”关注项：已登录、未结束、资格正常，但客户端掉线。 */
export function offlineAttention(row: ExamineeRow): boolean {
  return row.loginStatus === '已登录' && !row.online && !row.ended && row.eligibility === '正常'
}

/**
 * 关注项是名单页“需关注”筛选与标签的唯一口径：
 * 登录申请待审核、呼叫监考、报警、离线、禁用，以及提前交卷 / 缺考 / 标记缺考等异常结束。
 */
export function attentionChips(row: ExamineeRow): AttentionChip[] {
  const chips: AttentionChip[] = []
  if (row.warning) {
    chips.push({
      key: 'warning',
      label: '报警',
      tone: 'danger',
      title: `${row.warning.title}（${row.warning.at}）：${row.warning.description}`,
    })
  }
  if (row.pendingLogin) {
    chips.push({ key: 'login', label: '登录申请', tone: 'info', title: '考生提交登录申请，等待监考员审核' })
  }
  if (row.calling) {
    chips.push({ key: 'calling', label: '呼叫监考', tone: 'warning', title: '考生通过第二机位发起语音呼叫，等待处理' })
  }
  if (offlineAttention(row)) {
    chips.push({ key: 'offline', label: '离线', tone: 'warning', title: '考生已登录但客户端离线，考试尚未结束' })
  }
  if (row.eligibility === '已禁用') {
    chips.push({
      key: 'banned',
      label: '已禁用',
      tone: 'danger',
      title: row.endedReason ? `考试资格已禁用 · ${row.endedReason}` : '考试资格已禁用',
    })
  } else if (row.ended && row.endedReason && row.endedReason !== '正常交卷') {
    chips.push({ key: 'ended', label: row.endedReason, tone: 'neutral', title: `考试已结束 · ${row.endedReason}` })
  }
  return chips
}

export function needsAttention(row: ExamineeRow): boolean {
  return attentionChips(row).length > 0
}

/** 回放入口：已开考/已交卷，或已结束/已禁用（即使尚未开考也允许查看归档）。 */
export function canReplay(row: ExamineeRow): boolean {
  return row.answerState !== '未开考' || row.ended || row.eligibility === '已禁用'
}

export function AttentionChips({ row, className }: { row: ExamineeRow; className?: string }) {
  const chips = attentionChips(row)
  if (chips.length === 0) return <span className={cn('text-xs text-ink-3', className)}>—</span>
  return (
    <div className={cn('flex flex-wrap items-center gap-1', className)}>
      {chips.map(chip => (
        <span key={chip.key} title={chip.title}>
          <Badge tone={chip.tone}>{chip.label}</Badge>
        </span>
      ))}
    </div>
  )
}

export function ConnectionStatus({ row, stage }: { row: ExamineeRow; stage: Stage }) {
  if (row.loginStatus === '已登录') {
    return (
      <div>
        <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
          <StatusDot tone={row.online ? 'success' : 'neutral'} pulse={row.online && stage === 'live'} />
          <span>已登录</span>
        </div>
        <div className="mt-0.5 pl-[14px] text-[11px] text-ink-3">{row.online ? '在线' : '离线'}</div>
      </div>
    )
  }
  const pending = row.pendingLogin
  return (
    <div>
      <div className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
        <StatusDot tone={pending ? 'warning' : 'neutral'} pulse={pending} />
        <span>{row.loginStatus === '已登出' ? '已登出' : '未登录'}</span>
      </div>
      <div className="mt-0.5 pl-[14px] text-[11px] text-ink-3">
        {pending ? '登录申请待审核' : stage === 'prep' ? '等待登录' : '尚未登录'}
      </div>
    </div>
  )
}

export function AnswerStatus({ row }: { row: ExamineeRow }) {
  if (row.answerState === '未开考') {
    return <Badge tone="neutral">未开考</Badge>
  }
  const submitted = row.answerState === '已交卷'
  return (
    <div>
      <Badge tone={submitted ? 'success' : 'info'}>{row.answerState}</Badge>
      <div className="mt-1 text-[11px] leading-none text-ink-2">
        <span className="num font-semibold text-ink">{row.score} 分</span>
        {!submitted ? <span className="ml-1 text-ink-3">当前得分</span> : null}
      </div>
    </div>
  )
}

export function NoteTag({
  row,
  onOpen,
  compact = false,
}: {
  row: ExamineeRow
  onOpen: () => void
  compact?: boolean
}) {
  if (!row.note) return <span className="text-xs text-ink-3">—</span>
  return (
    <button
      type="button"
      onClick={onOpen}
      title={`查看备注与考生详情：${row.note}`}
      className={cn(
        'inline-flex items-center gap-1 rounded-lg border border-amber-border bg-amber-soft px-2 py-1 text-left text-[11px] font-medium leading-snug text-amber-ink transition-colors hover:brightness-[0.98]',
        compact ? 'max-w-[140px]' : 'max-w-full',
      )}
    >
      <MessageSquareText size={12} className="flex-none" aria-hidden />
      <span className="truncate">{row.note}</span>
    </button>
  )
}
