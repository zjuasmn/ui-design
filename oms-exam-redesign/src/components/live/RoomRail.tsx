import React from 'react'
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  PhoneCall,
  ShieldAlert,
  UserRoundCheck,
  WifiOff,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import type { ExamineeRow, QueueItem, RecordItem, Room } from '@/lib/data'
import { Badge, EmptyState, cn } from '@/components/ui'

export function RoomRail({
  room,
  rows,
  queue,
  records,
  onSelect,
}: {
  room: Room
  rows: ExamineeRow[]
  queue: QueueItem[]
  records: RecordItem[]
  onSelect: (examineeId: string) => void
}) {
  const { navigate, stage } = useApp()
  const roomQueue = queue.filter(item => item.roomId === room.id)
  const roomRecords = records.filter(record => record.roomId === room.id || (!record.roomId && record.kind === 'system')).slice(0, 5)
  const offline = rows.filter(row => row.loginStatus === '已登录' && !row.online && !row.ended && row.eligibility === '正常').length

  return (
    <div className="space-y-4">
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <div className="flex items-center gap-2">
            <h2 className="section-heading">待处理事项</h2>
            <span className={cn('num inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold', roomQueue.length > 0 ? 'bg-amber-soft text-amber-ink' : 'bg-surface-3 text-ink-3')}>{roomQueue.length}</span>
          </div>
          <span className="text-[10px] text-ink-3">{room.name}</span>
        </div>
        {roomQueue.length === 0 ? (
          <div className="px-4 pb-4 pt-1">
            <div className={cn('flex items-start gap-2 rounded-xl border px-3 py-3 text-[11px] leading-relaxed', offline > 0 ? 'border-amber-border bg-amber-soft text-amber-ink' : 'border-success-border bg-success-soft text-success')}>
              {offline > 0 ? <WifiOff size={14} className="mt-0.5 flex-none" /> : <CheckCircle2 size={14} className="mt-0.5 flex-none" />}
              <span>
                {offline > 0
                  ? `当前没有待审核登录、呼叫或报警；有 ${offline} 名考生客户端离线，建议点选座位确认。`
                  : '当前没有待审核登录、呼叫或报警，考情平稳。'}
              </span>
            </div>
          </div>
        ) : (
          <div className="px-2 pb-2">
            {roomQueue.map(item => {
              const Icon = item.kind === 'login' ? UserRoundCheck : item.kind === 'call' ? PhoneCall : ShieldAlert
              const tone = item.kind === 'login' ? 'bg-info-soft text-info' : item.kind === 'call' ? 'bg-amber-soft text-amber-ink' : 'bg-danger-soft text-danger'
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.examineeId)}
                  className="group flex w-full items-start gap-2.5 rounded-[10px] px-2.5 py-2.5 text-left transition-colors hover:bg-surface-2"
                >
                  <span className={cn('mt-0.5 inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg', tone)}><Icon size={14} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-ink">{item.title}</span>
                      <span className="num flex-none text-[10px] text-ink-3">{item.time}</span>
                    </span>
                    <span className="mt-0.5 block line-clamp-2 text-[11px] leading-relaxed text-ink-2">{item.description}</span>
                    <span className="mt-1.5 flex items-center gap-1 text-[10px] text-ink-3">
                      座位 #{item.seat}
                      <span className="ml-auto inline-flex items-center gap-0.5 font-medium text-brand opacity-0 transition-opacity group-hover:opacity-100">查看 <ArrowRight size={11} /></span>
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
        <div className="border-t border-line px-4 py-2.5 text-[10px] leading-relaxed text-ink-3">
          登录申请需逐个通过或拒绝；报警可标记已处理；离线考生可在筛选后查看。
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <h2 className="section-heading">考场动态</h2>
          <button type="button" onClick={() => navigate('/records')} className="link text-[11px]">全部 <ArrowRight size={11} /></button>
        </div>
        {roomRecords.length === 0 ? (
          <div className="px-4 pb-4 pt-1">
            <EmptyState icon={CircleAlert} title="暂无动态" description="本考场的登录、报警与处置记录会显示在这里。" className="!py-7" />
          </div>
        ) : (
          <div className="px-2 pb-2">
            {roomRecords.map(record => {
              const clickable = !!record.examineeId
              const content = (
                <>
                  <span className="num mt-0.5 w-9 flex-none text-[10px] text-ink-3">{record.time}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[11px] font-medium text-ink">{record.title}</span>
                      {!record.handled && record.kind !== 'login' ? <span className="h-1.5 w-1.5 flex-none rounded-full bg-[#f2a44a]" /> : null}
                    </span>
                    <span className="mt-0.5 line-clamp-1 text-[10px] text-ink-3">{record.description}</span>
                  </span>
                  <Badge tone={record.handled ? 'neutral' : record.kind === 'alert' ? 'danger' : 'warning'} className="!px-1.5 !py-0.5 !text-[9px]">
                    {record.handled ? '已处理' : '待处理'}
                  </Badge>
                </>
              )
              return clickable ? (
                <button key={record.id} type="button" onClick={() => onSelect(record.examineeId!)} className="flex w-full items-start gap-2 rounded-[10px] px-2.5 py-2 text-left transition-colors hover:bg-surface-2">
                  {content}
                </button>
              ) : (
                <div key={record.id} className="flex w-full items-start gap-2 px-2.5 py-2">{content}</div>
              )
            })}
          </div>
        )}
      </section>

      {stage === 'live' && (
        <div className="rounded-xl border border-line bg-surface-2/70 px-3.5 py-3 text-[11px] leading-relaxed text-ink-2">
          <span className="font-medium text-ink">操作提示：</span>先处理待审核登录与报警，再按“离线”“未登录”筛选巡检。点击座位可查看考生详情，再次点击“返回考场动态”回到全考场视图。
        </div>
      )}
    </div>
  )
}
