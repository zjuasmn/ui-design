import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Archive,
  ArrowLeft,
  Bell,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Eye,
  History,
  Laptop,
  Minimize2,
  Monitor,
  MonitorPlay,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Timer,
  Users,
  VideoOff,
  Webcam,
  WifiOff,
  X,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import { EXAM, type ExamineeRow, type MonitorConfig, type RoomId, type Stage } from '@/lib/data'
import { LIVE_SCENARIO_EXAMINEE } from '@/lib/navigation'
import { Avatar, Badge, Button, cn, IconButton, Switch, VideoPlaceholder } from '@/components/ui'
import { FullscreenStage, LiveBrandMark, RoomTabs, StagePill } from '@/components/live-views/FullscreenStage'
import { DesktopFeed, PhoneFeed, WebcamFeed } from '@/components/live-views/FeedMocks'
import { VideoEmptyPanel } from '@/components/live-views/StreamEmpty'
import { NotifyModal } from '@/components/live-views/NotifyModal'
import {
  getExamineeStatus,
  getLastHeartbeat,
  roomLocationOf,
  roomNameOf,
  useExamClock,
} from '@/components/live-views/helpers'

type FeedKey = 'desktop' | 'webcam' | 'phone'
type FilterKey = 'all' | 'attention' | 'offline'
type PerScreen = 6 | 9 | 12

const FEED_META: Array<{ key: FeedKey; label: string; icon: LucideIcon }> = [
  { key: 'desktop', label: '电脑桌面', icon: Monitor },
  { key: 'webcam', label: '电脑摄像头', icon: Webcam },
  { key: 'phone', label: '手机摄像头', icon: Smartphone },
]

const PER_SCREEN_OPTIONS: PerScreen[] = [6, 9, 12]

function resolveInitial(
  examinees: ExamineeRow[],
  stage: Stage,
  scenario: string,
  seatParam: string | undefined,
): { roomId: RoomId; selectedId: string | null } {
  const selectable = (row: ExamineeRow | undefined): row is ExamineeRow =>
    !!row && !!row.roomId && row.eligibility !== '已禁用' && !row.ended && row.loginStatus === '已登录'
  if (seatParam) {
    const row = examinees.find(item => item.id === seatParam)
    if (selectable(row)) return { roomId: row.roomId as RoomId, selectedId: row.id }
  }
  if (stage === 'live') {
    const mapped = LIVE_SCENARIO_EXAMINEE[scenario]
    const row = examinees.find(item => item.id === mapped)
    if (selectable(row)) return { roomId: row.roomId as RoomId, selectedId: row.id }
  }
  return { roomId: 'r1', selectedId: null }
}

function deliveryHintFor(row: ExamineeRow): string {
  if (row.ended || row.eligibility === '已禁用') return '考生已结束本场考试，通知可能无法送达；建议改用录像回放与监考记录。'
  if (row.loginStatus !== '已登录') {
    return row.pendingLogin ? '考生正在等待登录审核，通知将在登录完成后送达。' : '考生尚未登录，通知将在登录完成后送达。'
  }
  if (!row.online) return '考生客户端离线，通知将在重连后送达。'
  return '通知将以客户端弹窗展示给考生（原型模拟）。'
}

function MonitorTile({
  row,
  feed,
  selected,
  clockLabel,
  config,
  roomName,
  heartbeat,
  pendingAlert,
  pendingCall,
  onSelect,
}: {
  row: ExamineeRow
  feed: FeedKey
  selected: boolean
  clockLabel: string
  config: MonitorConfig | undefined
  roomName: string
  heartbeat: string | null
  pendingAlert: boolean
  pendingCall: boolean
  onSelect: () => void
}) {
  const status = getExamineeStatus(row, { alert: pendingAlert, call: pendingCall })
  const feedMeta = FEED_META.find(item => item.key === feed) || FEED_META[0]
  const FeedIcon = feedMeta.icon
  const offline = status.kind === 'offline'
  const cameraCount = config?.videoRoles.length ?? 0
  const cameraLabel = offline
    ? '摄像头离线'
    : cameraCount === 0
      ? '摄像头未开启'
      : cameraCount >= 2
        ? '双机位在线'
        : '单机位在线'

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${row.name}，${roomName} ${row.seat !== null ? `${row.seat} 号座位` : '未分配座位'}，${status.label}，${feedMeta.label}画面${selected ? '，已选中，按 Esc 取消选中' : '，点击查看可执行操作'}`}
      className={cn(
        'group relative block w-full rounded-[16px] text-left outline-none transition duration-200 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[#07110f]',
        selected
          ? 'ring-2 ring-brand ring-offset-2 ring-offset-[#07110f]'
          : 'hover:-translate-y-0.5 hover:ring-1 hover:ring-line-strong',
      )}
    >
      {offline ? (
        <VideoPlaceholder
          tone="offline"
          icon={WifiOff}
          label="画面中断"
          sublabel={`最后心跳 ${heartbeat || '—'} · 自动重连中`}
          className="aspect-[16/10] w-full !rounded-[14px]"
        >
          <TileOverlays
            row={row}
            status={status}
            feedLabel={feedMeta.label}
            FeedIcon={FeedIcon}
            cameraLabel={cameraLabel}
            selected={selected}
          />
        </VideoPlaceholder>
      ) : (
        <VideoPlaceholder
          tone={status.kind === 'warning' ? 'warning' : 'default'}
          className="aspect-[16/10] w-full !rounded-[14px]"
        >
          <div className="absolute inset-0">
            {feed === 'desktop' ? (
              <DesktopFeed variant="tile" clock={clockLabel} />
            ) : feed === 'webcam' ? (
              <WebcamFeed />
            ) : (
              <PhoneFeed />
            )}
          </div>
          <TileOverlays
            row={row}
            status={status}
            feedLabel={feedMeta.label}
            FeedIcon={FeedIcon}
            cameraLabel={cameraLabel}
            selected={selected}
          />
        </VideoPlaceholder>
      )}
    </button>
  )
}

function TileOverlays({
  row,
  status,
  feedLabel,
  FeedIcon,
  cameraLabel,
  selected,
}: {
  row: ExamineeRow
  status: ReturnType<typeof getExamineeStatus>
  feedLabel: string
  FeedIcon: LucideIcon
  cameraLabel: string
  selected: boolean
}) {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/65 via-black/25 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

      <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
        <span className="inline-flex h-5 items-center rounded-md bg-black/55 px-1.5 font-mono text-[10px] font-semibold text-white">
          {String(row.seat ?? '--').padStart(2, '0')} 座
        </span>
        <span className="inline-flex h-5 items-center gap-1 rounded-md bg-black/45 px-1.5 text-[10px] font-medium text-[#e4f4f0]">
          <FeedIcon size={11} />
          {feedLabel}
        </span>
      </div>

      <div className="pointer-events-none absolute right-2.5 top-2.5">
        <Badge tone={status.tone} dot>
          {status.label}
        </Badge>
      </div>

      <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[14px] font-semibold leading-tight text-white">{row.name}</div>
          <div className="mt-0.5 truncate text-[10px] text-[#b6cbc6]">
            考号 <span className="mono">{row.username}</span>
          </div>
        </div>
        <div className="flex flex-none flex-col items-end gap-0.5">
          <span className="inline-flex items-center gap-1 text-[10px] text-[#cfe6e0]">
            <Camera size={11} />
            {cameraLabel}
          </span>
          {selected ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#9ff1e5]">
              <CheckCircle2 size={11} />
              已选中
            </span>
          ) : null}
        </div>
      </div>
    </>
  )
}

export default function MonitorPage() {
  const { examinees, queue, records, configs, stage, scenario, query, navigate, setQuery, pushToast } = useApp()
  const clock = useExamClock(stage)
  const [initial] = useState(() => resolveInitial(examinees, stage, scenario, query.seat))

  const [roomId, setRoomId] = useState<RoomId>(initial.roomId)
  const [selectedId, setSelectedId] = useState<string | null>(initial.selectedId)
  const [feed, setFeed] = useState<FeedKey>('desktop')
  const [perScreen, setPerScreen] = useState<PerScreen>(6)
  const [filter, setFilter] = useState<FilterKey>('all')
  const [page, setPage] = useState(0)
  const [autoPaging, setAutoPaging] = useState(false)
  const [notifyOpen, setNotifyOpen] = useState(false)
  const [shots, setShots] = useState<Record<string, string[]>>({})
  const [notices, setNotices] = useState<Record<string, string[]>>({})

  const roomRows = useMemo(() => examinees.filter(row => row.roomId === roomId), [examinees, roomId])

  const roomStats = useMemo(() => {
    const banned = roomRows.filter(row => row.eligibility === '已禁用')
    const ended = roomRows.filter(row => row.eligibility !== '已禁用' && row.ended)
    const notLogged = roomRows.filter(row => row.eligibility !== '已禁用' && !row.ended && row.loginStatus !== '已登录')
    const eligible = roomRows.filter(row => row.eligibility !== '已禁用' && !row.ended && row.loginStatus === '已登录')
    return { banned, ended, notLogged, eligible }
  }, [roomRows])

  const attentionRows = useMemo(
    () => roomStats.eligible.filter(row => !!row.warning || row.calling || !row.online),
    [roomStats.eligible],
  )
  const offlineRows = useMemo(() => roomStats.eligible.filter(row => !row.online), [roomStats.eligible])

  const scopeRows = filter === 'attention' ? attentionRows : filter === 'offline' ? offlineRows : roomStats.eligible
  const filterLabel = filter === 'attention' ? '关注' : filter === 'offline' ? '离线' : '全部'
  const pageCount = Math.max(1, Math.ceil(scopeRows.length / perScreen))
  const safePage = Math.min(page, pageCount - 1)
  const displayed = scopeRows.slice(safePage * perScreen, safePage * perScreen + perScreen)

  const selected = useMemo(() => (selectedId ? examinees.find(row => row.id === selectedId) || null : null), [examinees, selectedId])
  const selectedStatus = useMemo(
    () =>
      selected
        ? getExamineeStatus(selected, {
            alert: queue.some(item => item.examineeId === selected.id && item.kind === 'alert'),
            call: queue.some(item => item.examineeId === selected.id && item.kind === 'call'),
          })
        : null,
    [selected, queue],
  )
  const selectedShots = selected ? shots[selected.id] || [] : []
  const selectedNotices = selected ? notices[selected.id] || [] : []
  const selectedOffline = selectedStatus?.kind === 'offline'
  const selectedCanCapture = !!selected && selected.online && selected.loginStatus === '已登录' && !selected.ended && selected.eligibility !== '已禁用'

  const heartbeatById = useMemo(() => {
    const map: Record<string, string> = {}
    roomStats.eligible.forEach(row => {
      if (!row.online && row.loginStatus === '已登录') {
        const beat = getLastHeartbeat(row, records)
        if (beat) map[row.id] = beat.time
      }
    })
    return map
  }, [roomStats.eligible, records])

  const endedStats = useMemo(() => ({
    total: roomRows.length,
    normal: roomRows.filter(row => row.endedReason === '正常交卷').length,
    early: roomRows.filter(row => row.endedReason === '提前交卷').length,
    absent: roomRows.filter(row => row.endedReason === '缺考' || row.endedReason === '标记缺考').length,
    banned: roomRows.filter(row => row.eligibility === '已禁用').length,
  }), [roomRows])

  const quickReplayRows = useMemo(() => {
    const withRecording = roomRows.filter(row => row.startedAt && row.endedReason !== '缺考' && row.endedReason !== '标记缺考')
    const notable = withRecording.filter(row => row.endedReason && row.endedReason !== '正常交卷')
    const rest = withRecording.filter(row => !notable.includes(row))
    return [...notable, ...rest].slice(0, 4)
  }, [roomRows])

  const roomRelatedRecordCount = useMemo(
    () => records.filter(record => record.examineeId && roomRows.some(row => row.id === record.examineeId)).length,
    [records, roomRows],
  )

  const roomOnlineCount = roomStats.eligible.filter(row => row.online).length

  useEffect(() => {
    if (page > pageCount - 1) setPage(pageCount - 1)
  }, [page, pageCount])

  useEffect(() => {
    if (autoPaging && (pageCount <= 1 || stage !== 'live')) setAutoPaging(false)
  }, [autoPaging, pageCount, stage])

  const clearSelection = useCallback(() => {
    setSelectedId(null)
    setNotifyOpen(false)
    setQuery({ seat: undefined })
  }, [setQuery])

  useEffect(() => {
    if (!autoPaging || stage !== 'live' || pageCount <= 1) return
    const timer = window.setInterval(() => {
      setPage(prev => (prev + 1) % pageCount)
      clearSelection()
    }, 8000)
    return () => window.clearInterval(timer)
  }, [autoPaging, stage, pageCount, clearSelection])

  const exitFullscreen = useCallback(() => navigate('/invigilation/video-board'), [navigate])

  const handleRoomChange = (next: RoomId) => {
    if (next === roomId) return
    setRoomId(next)
    setPage(0)
    clearSelection()
  }

  const handleFilterChange = (next: FilterKey) => {
    if (next === filter) return
    setFilter(next)
    setPage(0)
    clearSelection()
  }

  const handlePerScreenChange = (next: PerScreen) => {
    if (next === perScreen) return
    setPerScreen(next)
    setPage(0)
    clearSelection()
  }

  const handleAutoChange = (next: boolean) => {
    setAutoPaging(next)
    if (next) clearSelection()
  }

  const goToPage = (next: number) => {
    const target = Math.max(0, Math.min(pageCount - 1, next))
    if (target === safePage) return
    setPage(target)
  }

  const selectTile = (id: string) => {
    if (selectedId === id) {
      clearSelection()
      return
    }
    setSelectedId(id)
    setNotifyOpen(false)
    setQuery({ seat: id })
  }

  const handleScreenshot = () => {
    if (!selected || !selectedStatus) return
    if (!selectedCanCapture) {
      pushToast({
        title: '当前无法截图',
        description: selectedOffline
          ? '考生客户端离线，实时桌面不可用；可先查看离线前录像。'
          : '该考生当前没有可截取的实时画面。',
        tone: 'warning',
      })
      return
    }
    const timeLabel = clock.nowLabel
    setShots(prev => ({ ...prev, [selected.id]: [...(prev[selected.id] || []), timeLabel] }))
    pushToast({
      title: `已截取 ${selected.name} 的电脑桌面`,
      description: `${roomNameOf(selected.roomId)} ${selected.seat !== null ? `${selected.seat} 号座位` : ''} · 截图已保存至监考记录（原型模拟）。`,
      tone: 'success',
      actionLabel: '查看录像',
      onAction: () => navigate(`/replay/${selected.id}`),
    })
  }

  // Esc: close selection first; otherwise exit fullscreen. Dialogs and the
  // prototype control panel keep their own Esc handling.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (notifyOpen) return
      if (document.querySelector('.proto-panel, [role="dialog"][aria-modal="true"]')) return
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (selectedId) {
        event.preventDefault()
        clearSelection()
      } else {
        event.preventDefault()
        navigate('/invigilation/video-board')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedId, notifyOpen, clearSelection, navigate])

  const gridClass =
    perScreen === 12
      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'
      : perScreen === 9
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'

  const filterItems: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: 'all', label: '全部', count: roomStats.eligible.length },
    { key: 'attention', label: '关注', count: attentionRows.length },
    { key: 'offline', label: '离线', count: offlineRows.length },
  ]

  const scrollPadding = stage === 'live' && selected ? 'pb-[320px] md:pb-48' : 'pb-28 md:pb-24'

  return (
    <FullscreenStage>
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-[#0a1513]">
        <div className="mx-auto flex max-w-[1560px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 md:px-6">
          <div className="order-1 flex flex-none items-center gap-2.5 md:order-none">
            <LiveBrandMark size={34} />
            <div className="leading-tight">
              <div className="flex items-center gap-2 text-[14px] font-semibold tracking-[-0.01em] text-ink">
                <span className="sm:hidden">全屏监控</span>
                <span className="hidden sm:inline">OMS 全屏监控</span>
              </div>
              <div className="hidden text-[10px] tracking-[0.04em] text-ink-3 sm:block">单场考试 · 现场画面总览</div>
            </div>
          </div>

          <div className="hidden h-7 w-px bg-line md:block" />

          <div className="order-3 flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 md:order-none md:w-auto md:flex-1">
            <span className="max-w-full truncate text-[12px] font-medium text-ink-2">{EXAM.name}</span>
            <span className="hidden text-ink-3 sm:inline">·</span>
            <RoomTabs value={roomId} onChange={handleRoomChange} />
            <span className="hidden text-ink-3 lg:inline">·</span>
            <div className="flex items-center gap-1.5">
              <Clock3 size={13} className="text-brand" />
              <div className="leading-tight">
                <div className="mono text-[12.5px] font-semibold text-ink">{clock.nowLabel}</div>
                <div className="text-[9.5px] text-ink-3">
                  {stage === 'ended' ? '考试已归档' : `${clock.countdownHint} ${clock.countdownLabel}`}
                </div>
              </div>
            </div>
          </div>

          <div className="order-2 ml-auto flex flex-none flex-wrap items-center justify-end gap-1.5 md:order-none md:ml-0">
            <StagePill stage={stage} className="hidden md:inline-flex" />
            <button
              type="button"
              onClick={() => navigate('/invigilation')}
              aria-label={queue.length > 0 ? `待处理 ${queue.length} 项，前往实时监考` : '暂无待处理，前往实时监考'}
              title="前往实时监考处理待办"
              className={cn(
                'inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-2.5 text-xs font-medium transition-colors',
                queue.length > 0
                  ? 'border-amber-border bg-amber-soft text-amber-ink hover:brightness-110'
                  : 'border-line bg-surface-2 text-ink-2 hover:text-ink',
              )}
            >
              <Bell size={14} strokeWidth={2} />
              <span className="hidden sm:inline">待处理</span>
              <span
                className={cn(
                  'num inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold',
                  queue.length > 0 ? 'bg-[var(--amber)] text-[#2b1a04]' : 'bg-surface-3 text-ink-3',
                )}
              >
                {queue.length}
              </span>
            </button>
            <Button
              variant="primary"
              size="sm"
              icon={Minimize2}
              onClick={exitFullscreen}
              title="退出全屏并返回视频监考（Esc）"
              aria-label="退出全屏，返回视频监考"
            >
              退出全屏
            </Button>
          </div>
        </div>
      </header>

      <main
        className={cn(
          'mx-auto w-full max-w-[1560px] flex-1 px-4 pt-4 md:px-6',
          scrollPadding,
          stage !== 'live' && 'md:flex md:flex-col md:justify-center',
        )}
      >
        {stage === 'live' ? (
          <>
            {/* Toolbar */}
            <section aria-label="视频墙工具栏" className="rounded-2xl border border-line bg-surface p-3 md:px-4 md:py-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-ink-3">显示画面</span>
                  <div role="group" aria-label="显示画面类型" className="inline-flex rounded-[10px] border border-line bg-surface-2 p-0.5">
                    {FEED_META.map(item => {
                      const Icon = item.icon
                      const active = feed === item.key
                      return (
                        <button
                          key={item.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setFeed(item.key)}
                          className={cn(
                            'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium transition-colors',
                            active ? 'bg-brand-soft text-brand-ink' : 'text-ink-2 hover:text-ink',
                          )}
                        >
                          <Icon size={14} strokeWidth={1.9} />
                          {item.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <span className="hidden h-6 w-px bg-line xl:block" />

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-ink-3">每屏人数</span>
                  <div role="group" aria-label="每屏人数" className="inline-flex rounded-[10px] border border-line bg-surface-2 p-0.5">
                    {PER_SCREEN_OPTIONS.map(option => {
                      const active = perScreen === option
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handlePerScreenChange(option)}
                          className={cn(
                            'num inline-flex h-8 min-w-[40px] items-center justify-center rounded-lg px-2.5 text-[12px] font-medium transition-colors',
                            active ? 'bg-brand-soft text-brand-ink' : 'text-ink-2 hover:text-ink',
                          )}
                        >
                          {option}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <span className="hidden h-6 w-px bg-line xl:block" />

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-ink-3">筛选</span>
                  <div role="group" aria-label="筛选考生" className="inline-flex rounded-[10px] border border-line bg-surface-2 p-0.5">
                    {filterItems.map(item => {
                      const active = filter === item.key
                      return (
                        <button
                          key={item.key}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleFilterChange(item.key)}
                          className={cn(
                            'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium transition-colors',
                            active ? 'bg-brand-soft text-brand-ink' : 'text-ink-2 hover:text-ink',
                          )}
                        >
                          {item.label}
                          <span className="num text-[10px] opacity-70">{item.count}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="ml-auto flex min-w-[200px] items-center justify-end">
                  <Switch
                    id="monitor-auto-page"
                    checked={autoPaging}
                    onChange={handleAutoChange}
                    label="自动翻页"
                    description={pageCount > 1 ? '每 8 秒切换下一屏' : '当前仅 1 屏，无需翻页'}
                    disabled={pageCount <= 1}
                  />
                </div>
              </div>
            </section>

            {/* Coverage / scope strip */}
            <div
              className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 px-1 text-[11.5px] text-ink-2"
              title="应展示：当前筛选范围内符合展示条件的登录考生；未登录、已结束、已禁用考生不进入视频墙。"
            >
              <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                <Eye size={13} className="text-brand" />
                覆盖范围
              </span>
              <span>
                已展示 <span className="num font-semibold text-brand-ink">{displayed.length}</span> / 应展示{' '}
                <span className="num font-semibold text-ink">{scopeRows.length}</span>
              </span>
              <span className="text-ink-3">
                （未登录 {roomStats.notLogged.length}、已结束 {roomStats.ended.length}、已禁用 {roomStats.banned.length} 未展示）
              </span>
              {filter !== 'all' ? (
                <span className="inline-flex items-center rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[10.5px] text-ink-2">
                  筛选：{filterLabel} · 命中 {scopeRows.length} 人
                </span>
              ) : null}
              {scopeRows.length > displayed.length ? (
                <span>
                  第 {safePage + 1} / {pageCount} 页 · 其余 {scopeRows.length - displayed.length} 人可翻页查看
                </span>
              ) : null}
              {autoPaging && pageCount > 1 ? (
                <span className="inline-flex items-center gap-1.5 text-brand-ink">
                  <span className="live-dot" /> 自动翻页中 · 每 8 秒
                </span>
              ) : null}
              <span className="ml-auto inline-flex items-center gap-1.5 text-ink-3">
                <RefreshCw size={11} />
                更新于 <span className="mono">{clock.nowLabel}</span>
              </span>
              {pageCount > 1 ? (
                <div className="flex items-center gap-1">
                  <IconButton
                    icon={ChevronLeft}
                    label="上一屏"
                    size="sm"
                    onClick={() => goToPage(safePage - 1)}
                    disabled={safePage <= 0}
                    className="border border-line bg-surface-2 hover:bg-surface-3 disabled:opacity-35"
                  />
                  <span className="num px-1 text-[11px] text-ink-2">
                    {safePage + 1} / {pageCount}
                  </span>
                  <IconButton
                    icon={ChevronRight}
                    label="下一屏"
                    size="sm"
                    onClick={() => goToPage(safePage + 1)}
                    disabled={safePage >= pageCount - 1}
                    className="border border-line bg-surface-2 hover:bg-surface-3 disabled:opacity-35"
                  />
                </div>
              ) : null}
            </div>

            {/* Video wall */}
            {displayed.length > 0 ? (
              <div className={cn('mt-3 grid gap-3', gridClass)}>
                {displayed.map(row => (
                  <MonitorTile
                    key={row.id}
                    row={row}
                    feed={feed}
                    selected={selectedId === row.id}
                    clockLabel={clock.nowLabel}
                    config={configs.find(config => config.id === row.configId)}
                    roomName={roomNameOf(roomId)}
                    heartbeat={heartbeatById[row.id] || null}
                    pendingAlert={queue.some(item => item.examineeId === row.id && item.kind === 'alert')}
                    pendingCall={queue.some(item => item.examineeId === row.id && item.kind === 'call')}
                    onSelect={() => selectTile(row.id)}
                  />
                ))}
              </div>
            ) : (
              <VideoEmptyPanel
                className="mt-3 min-h-[360px] !rounded-2xl"
                icon={filter === 'all' ? VideoOff : Eye}
                eyebrow="全屏监控 · 视频墙"
                title={filter === 'all' ? '当前没有可展示的考生画面' : `没有符合「${filterLabel}」的考生`}
                description={
                  filter === 'all'
                    ? '本考场暂无已登录且未结束的考生。未登录、已结束与已禁用的考生不会进入视频墙；可切换考场或前往实时监考查看待办。'
                    : `本考场已登录考生中暂无符合「${filterLabel}」条件的人。可切回「全部」查看其他考生，或前往实时监考处理待办。`
                }
              >
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                  {filter !== 'all' ? (
                    <Button variant="primary" icon={Eye} onClick={() => handleFilterChange('all')}>
                      查看全部考生
                    </Button>
                  ) : (
                    <Button variant="primary" icon={MonitorPlay} onClick={() => navigate('/invigilation')}>
                      前往实时监考
                    </Button>
                  )}
                  <Button variant="secondary" icon={Users} onClick={() => navigate('/examinees')}>
                    查看考生名单
                  </Button>
                </div>
              </VideoEmptyPanel>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-1 text-[10.5px] leading-relaxed text-ink-3">
              <span>点击画面选中考生后可通知、截图、查看录像或进入实时桌面；按 Esc 取消选中，未选中时按 Esc 退出全屏。</span>
              <span>画面为原型占位，不包含真实音视频。</span>
            </div>
          </>
        ) : stage === 'prep' ? (
          <VideoEmptyPanel
            className="min-h-[420px]"
            contentClassName="max-w-3xl"
            icon={VideoOff}
            eyebrow="全屏监控 · 待机"
            title="尚未开考，暂无视频流"
            description="考试将于今天 19:00 开始（北京时间）。开考后，登录考生的电脑桌面、电脑摄像头与手机摄像头画面会自动出现在这里。"
          >
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-[12px] text-[#cfe6e0]">
              <Timer size={14} className="text-[#8fe9dc]" />
              <span>{clock.countdownHint}</span>
              <span className="mono text-[14px] font-semibold text-[#eaf7f4]">{clock.countdownLabel}</span>
            </div>

            <div className="mt-5 grid w-full max-w-2xl gap-2 sm:grid-cols-3">
              {FEED_META.map(item => {
                const Icon = item.icon
                return (
                  <div key={item.key} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-left">
                    <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-white/[0.06] text-[#9ccdc5]">
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium text-[#e4f4f0]">{item.label}</div>
                      <div className="text-[10px] text-[#8fa9a3]">等待开考 · 待机</div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Button variant="primary" icon={MonitorPlay} onClick={() => navigate('/invigilation')}>
                返回实时监考
              </Button>
              <Button variant="secondary" icon={ClipboardList} onClick={() => navigate('/overview')}>
                查看准备检查
              </Button>
              <Button variant="ghost" icon={Users} onClick={() => navigate('/manage')}>
                考场与座位
              </Button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[11px] text-[#8fa9a3]">
              <span>{roomNameOf(roomId)} · 应考 {roomRows.length} 人</span>
              <span>当前已登录 {roomStats.eligible.length} 人</span>
              <span>画面来源：电脑桌面 / 电脑摄像头 / 手机摄像头</span>
            </div>
          </VideoEmptyPanel>
        ) : (
          <VideoEmptyPanel
            className="min-h-[420px]"
            contentClassName="max-w-3xl"
            icon={Archive}
            eyebrow="全屏监控 · 归档"
            title="考试已结束，现场画面已归档"
            description="实时画面已停止采集。三路录像与监考记录已归档，可在录像回放中逐考生查看。"
          >
            <div className="grid w-full max-w-2xl grid-cols-2 gap-2 sm:grid-cols-5">
              {[
                { label: '应考考生', value: endedStats.total },
                { label: '正常交卷', value: endedStats.normal },
                { label: '提前交卷', value: endedStats.early },
                { label: '缺考', value: endedStats.absent },
                { label: '已禁用', value: endedStats.banned },
              ].map(item => (
                <div key={item.label} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-left">
                  <div className="text-[10px] text-[#8fa9a3]">{item.label}</div>
                  <div className="num mt-1 text-[20px] font-semibold leading-none text-[#eaf7f4]">{item.value}</div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Button
                variant="primary"
                icon={History}
                onClick={() => navigate(quickReplayRows[0] ? `/replay/${quickReplayRows[0].id}` : '/replay/e01')}
              >
                查看录像回放
              </Button>
              <Button variant="secondary" icon={ClipboardList} onClick={() => navigate('/records')}>
                查看监考记录
              </Button>
              <Button variant="ghost" icon={MonitorPlay} onClick={exitFullscreen}>
                返回视频监考
              </Button>
            </div>

            {quickReplayRows.length > 0 ? (
              <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5">
                <span className="mr-1 text-[11px] text-[#8fa9a3]">快速打开回放</span>
                {quickReplayRows.map(row => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => navigate(`/replay/${row.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.05] px-2.5 py-1 text-[11px] text-[#d8ebe6] transition-colors hover:border-white/25 hover:bg-white/[0.09]"
                  >
                    {row.name}
                    <span className="text-[10px] text-[#8fa9a3]">{row.endedReason || '已交卷'}</span>
                  </button>
                ))}
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[#8fa9a3]">
              <span>{roomLocationOf(roomId)}</span>
              <span>本考场相关监考动态 {roomRelatedRecordCount} 条 · 全场归档 {records.length} 条</span>
            </div>
          </VideoEmptyPanel>
        )}
      </main>

      {/* Selected examinee action bar (live only) */}
      {stage === 'live' && selected && selectedStatus ? (
        <div className="fixed inset-x-0 bottom-[62px] z-50 px-3 md:bottom-0 md:px-6">
          <div className="rise-in mx-auto max-w-[1560px] rounded-2xl border border-line bg-surface p-3 shadow-[0_18px_48px_-16px_rgba(0,0,0,0.75)] md:rounded-b-none md:border-x-0 md:border-b-0 md:px-6 md:py-3.5 md:pr-[230px] lg:pr-[244px] xl:pr-[264px]">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 items-start gap-3">
                <Avatar name={selected.name} size="lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[14px] font-semibold text-ink">{selected.name}</span>
                    <Badge tone={selectedStatus.tone} dot>
                      {selectedStatus.label}
                    </Badge>
                    {selected.warning ? (
                      <Badge tone={selected.warning.kind === 'process' ? 'danger' : 'warning'} icon={ShieldAlert}>
                        {selected.warning.title}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-ink-2">
                    <span>
                      {roomNameOf(selected.roomId)} · {selected.seat !== null ? `${selected.seat} 号座位` : '未分配座位'}
                    </span>
                    <span className="text-ink-3">·</span>
                    <span>
                      考号 <span className="mono">{selected.username}</span>
                    </span>
                    <span className="text-ink-3">·</span>
                    <span>{selected.answerState}</span>
                    {selected.warning ? (
                      <>
                        <span className="text-ink-3">·</span>
                        <span className="text-amber-ink">{selected.warning.at} 触发告警</span>
                      </>
                    ) : null}
                  </div>
                  {selectedOffline ? (
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-amber-ink">
                      <WifiOff size={12} />
                      最后心跳 {heartbeatById[selected.id] || '—'}，离线中无法截图；通知将在重连后送达。
                    </div>
                  ) : null}
                  {selectedShots.length > 0 || selectedNotices.length > 0 ? (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10.5px] text-ink-3">
                      {selectedShots.length > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <Camera size={11} />
                          已截图 {selectedShots.length} 次 · 最近 <span className="mono">{selectedShots[selectedShots.length - 1]}</span>
                        </span>
                      ) : null}
                      {selectedNotices.length > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <Bell size={11} />
                          已通知 {selectedNotices.length} 次 · 最近 <span className="mono">{selectedNotices[selectedNotices.length - 1]}</span>
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                <Button variant="secondary" size="sm" icon={Bell} onClick={() => setNotifyOpen(true)}>
                  通知
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Camera}
                  onClick={handleScreenshot}
                  disabled={!selectedCanCapture}
                  title={selectedCanCapture ? '截取考生当前电脑桌面' : '考生离线，无法截图；可查看离线前录像'}
                >
                  截图
                </Button>
                <Button variant="secondary" size="sm" icon={History} onClick={() => navigate(`/replay/${selected.id}`)}>
                  查看录像
                </Button>
                <Button variant="secondary" size="sm" icon={Laptop} onClick={() => navigate(`/examinee-video/${selected.id}`)}>
                  实时桌面
                </Button>
                <Button variant="primary" size="sm" icon={ArrowLeft} onClick={() => navigate(`/invigilation?seat=${selected.id}`)}>
                  返回现场
                </Button>
                <IconButton
                  icon={X}
                  label="取消选中（Esc）"
                  onClick={clearSelection}
                  className="border border-line bg-surface-2 hover:bg-surface-3"
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <NotifyModal
        open={notifyOpen && !!selected && stage === 'live'}
        onClose={() => setNotifyOpen(false)}
        examinee={selected}
        roomName={roomNameOf(roomId)}
        roomOnlineCount={roomOnlineCount}
        deliveryHint={selected ? deliveryHintFor(selected) : undefined}
        timeLabel={clock.nowLabel}
        onSent={payload => {
          if (!selected) return
          setNotices(prev => ({ ...prev, [selected.id]: [...(prev[selected.id] || []), payload.time] }))
        }}
      />
    </FullscreenStage>
  )
}
