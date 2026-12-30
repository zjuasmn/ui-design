import React, { useEffect, useMemo, useState } from 'react'
import {
  Camera,
  Check,
  CircleAlert,
  Laptop,
  Monitor,
  PhoneCall,
  Smartphone,
  VideoOff,
  WifiOff,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import type { ExamineeRow, Room, Stage } from '@/lib/data'
import { Badge, Button, EmptyState, Pager, cn } from '@/components/ui'

type FeedKey = 'desktop' | 'camera' | 'phone'

const FEEDS: { key: FeedKey; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { key: 'desktop', label: '电脑桌面', icon: Monitor },
  { key: 'camera', label: '电脑摄像头', icon: Camera },
  { key: 'phone', label: '手机摄像头', icon: Smartphone },
]

export function VideoWall({
  room,
  rows,
  stage,
  selectedId,
  onSelect,
}: {
  room: Room
  rows: ExamineeRow[]
  stage: Stage
  selectedId?: string
  onSelect: (id: string) => void
}) {
  const { navigate } = useApp()
  const [feeds, setFeeds] = useState<Record<FeedKey, boolean>>({ desktop: true, camera: true, phone: true })
  const [perScreen, setPerScreen] = useState(6)
  const [page, setPage] = useState(0)

  const eligible = useMemo(() => rows.filter(row => row.loginStatus === '已登录' && row.eligibility === '正常' && !row.ended).sort((a, b) => (a.seat ?? 0) - (b.seat ?? 0)), [rows])
  const notLogged = rows.filter(row => row.loginStatus === '未登录').length
  const ended = rows.filter(row => row.ended && row.eligibility !== '已禁用').length
  const banned = rows.filter(row => row.eligibility === '已禁用').length
  const pageCount = Math.max(1, Math.ceil(eligible.length / perScreen))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = eligible.slice(safePage * perScreen, (safePage + 1) * perScreen)
  const activeFeeds = FEEDS.filter(feed => feeds[feed.key])
  const noneSelected = activeFeeds.length === 0

  useEffect(() => {
    setPage(0)
  }, [room.id, perScreen, stage])

  if (stage === 'prep') {
    return (
      <div className="card p-6">
        <EmptyState
          icon={VideoOff}
          title="考试尚未开始，暂无视频流"
          description={`${room.locationName} 的考生将在开考并登录后出现在视频墙中。当前可先通过“考场与座位”确认客户端绑定情况。`}
          action={<Button variant="secondary" onClick={() => navigate('/overview')}>查看考试总览</Button>}
        />
      </div>
    )
  }

  if (stage === 'ended') {
    return (
      <div className="card p-6">
        <EmptyState
          icon={VideoOff}
          title="考试已结束，现场画面已归档"
          description="录像回放保留在“录像回放”中；可以按考生查看三路画面的时间轴。"
          action={<Button variant="primary" onClick={() => navigate('/replay/e01')}>查看录像回放</Button>}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <section className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium text-ink-2">显示画面</span>
            <div className="flex flex-wrap gap-1.5">
              {FEEDS.map(feed => {
                const Icon = feed.icon
                const active = feeds[feed.key]
                return (
                  <button
                    key={feed.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFeeds(prev => ({ ...prev, [feed.key]: !prev[feed.key] }))}
                    className={cn('chip', active && 'chip-active')}
                  >
                    {active ? <Check size={12} strokeWidth={2.6} /> : <Icon size={13} />}
                    {feed.label}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <label htmlFor="per-screen" className="text-xs text-ink-2">每屏人数</label>
            <select id="per-screen" className="select !h-8 !w-[72px] !text-xs" value={perScreen} onChange={event => setPerScreen(Number(event.target.value))}>
              <option value={6}>6 人</option>
              <option value={9}>9 人</option>
              <option value={12}>12 人</option>
            </select>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-2">
            <span>本考场已展示 <strong className="num font-semibold text-ink">{eligible.length}</strong> / 应展示 <strong className="num font-semibold text-ink">{eligible.length}</strong></span>
            <span className="text-line-strong">·</span>
            <span>未展示：未登录 {notLogged}、已结束 {ended}、已禁用 {banned}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-ink-3">第 {safePage + 1} / {pageCount} 屏</span>
            <Pager page={safePage} pageCount={pageCount} onChange={setPage} />
          </div>
        </div>
      </section>

      {eligible.length === 0 ? (
        <div className="card p-6">
          <EmptyState icon={VideoOff} title="暂无已登录考生" description={`${room.name} 目前没有可展示视频流的考生。请先审核登录申请或排查未登录原因。`} />
        </div>
      ) : (
        <div className={cn('grid gap-3', perScreen >= 12 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2 lg:grid-cols-3')}>
          {pageRows.map(row => {
            const warning = !!row.warning
            const offline = !row.online
            const calling = row.calling && row.miniProgramConnected
            const selected = selectedId === row.id
            return (
              <button
                key={row.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(row.id)}
                className={cn(
                  'group relative overflow-hidden rounded-[14px] text-left transition-all',
                  selected ? 'ring-2 ring-brand ring-offset-2 ring-offset-canvas' : 'hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-18px_rgba(7,36,32,0.7)]',
                )}
              >
                <div className="video-placeholder video-grid-overlay aspect-[16/10] w-full">
                  <div className="absolute inset-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2 p-2.5">
                      <div className="flex items-center gap-1.5">
                        <span className="num inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-black/40 px-1.5 font-mono text-[10px] font-semibold text-white/90">#{row.seat}</span>
                        {warning ? <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[#f2a44a] px-1.5 text-[9px] font-bold text-[#2e1b04]"><CircleAlert size={10} /> 报警</span> : null}
                        {calling ? <span className="inline-flex h-5 items-center gap-1 rounded-full bg-[#7fe0d0] px-1.5 text-[9px] font-bold text-[#06221e]"><PhoneCall size={10} /> 呼叫</span> : null}
                      </div>
                      <span className={cn('inline-flex h-5 items-center gap-1 rounded-full px-1.5 text-[9px] font-medium', offline ? 'bg-black/45 text-[#ffd7a0]' : 'bg-black/35 text-[#b9e9df]')}>
                        <span className={cn('h-1.5 w-1.5 rounded-full', offline ? 'bg-[#f2b45b]' : 'bg-[#6fe0cf]')} />
                        {offline ? '离线' : '在线'}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col items-center justify-center gap-1.5 px-3 text-center">
                      {offline ? (
                        <>
                          <WifiOff size={22} className="text-[#e9b16b]" />
                          <span className="text-[11px] font-medium text-[#ffd7a0]">客户端离线</span>
                          <span className="text-[10px] text-[#b99c78]">最后心跳 20:04 · 等待重连</span>
                        </>
                      ) : noneSelected ? (
                        <>
                          <VideoOff size={22} className="text-[#8eb0a9]" />
                          <span className="text-[11px] text-[#c9ded9]">未选择显示画面</span>
                        </>
                      ) : (
                        <>
                          <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.07] text-[#bfe6df] ring-1 ring-white/10">
                            <Camera size={20} strokeWidth={1.6} />
                          </span>
                          <span className="text-[10px] text-[#93b6af]">实时画面占位</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-end justify-between gap-2 bg-gradient-to-t from-black/65 to-transparent px-2.5 pb-2.5 pt-4">
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-semibold text-white">{row.name}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1">
                          {activeFeeds.map(feed => (
                            <span key={feed.key} className="rounded bg-black/35 px-1 py-0.5 text-[8px] text-[#d4ebe6]">{feed.label}</span>
                          ))}
                        </div>
                      </div>
                      {row.answerState !== '未开考' ? <span className="num rounded bg-black/35 px-1.5 py-0.5 text-[9px] font-medium text-[#d4ebe6]">{row.score} 分</span> : null}
                    </div>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
