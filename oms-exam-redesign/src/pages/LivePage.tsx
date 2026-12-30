import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Camera,
  CameraOff,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  Download,
  History,
  Laptop,
  ListChecks,
  Maximize2,
  MessageSquare,
  MonitorPlay,
  PhoneCall,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  UserCheck,
  UserRoundCheck,
  Video,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import {
  EXAM,
  ROOMS,
  STAGE_META,
  type ExamineeRow,
  type RoomId,
  type Stage,
} from '@/lib/data'
import { LIVE_SCENARIO_EXAMINEE } from '@/lib/navigation'
import { Badge, Banner, Button, EmptyState, PageHeader, Tabs, cn } from '@/components/ui'
import { CandidatePanel } from '@/components/live/CandidatePanel'
import { RoomRail } from '@/components/live/RoomRail'
import { VideoWall } from '@/components/live/VideoWall'
import { AnswersView } from '@/components/live/AnswersView'
import {
  LiveNotifyModal,
  LoginAllModal,
  MarkNoShowModal,
  type NotifyTarget,
} from '@/components/live/LiveModals'

type LiveMode = 'panel' | 'video' | 'answers'
type SeatFilter = 'all' | 'login' | 'call' | 'offline' | 'alert'
type SeatTone = 'normal' | 'warning' | 'pending' | 'offline' | 'danger' | 'muted'

const LIVE_TABS = [
  { value: 'panel' as const, label: '现场总览', icon: MonitorPlay },
  { value: 'video' as const, label: '视频监考', icon: Video },
  { value: 'answers' as const, label: '答题情况', icon: ListChecks },
]

const TAB_PATH: Record<LiveMode, string> = {
  panel: '/invigilation',
  video: '/invigilation/video-board',
  answers: '/invigilation/answer-info',
}

const FILTER_LABEL: Record<SeatFilter, string> = {
  all: '全部',
  login: '待审核',
  call: '呼叫',
  offline: '离线',
  alert: '报警',
}

function isOfflineRow(row: ExamineeRow): boolean {
  return row.loginStatus === '已登录' && !row.online && !row.ended && row.eligibility === '正常'
}

function getSeatVisual(row: ExamineeRow, stage: Stage, queueAlert: boolean, queueLogin: boolean, queueCall: boolean): { tone: SeatTone; label: string; icon?: React.ComponentType<{ size?: number; className?: string }> } {
  if (stage === 'prep') return { tone: 'muted', label: '待开考', icon: Clock }
  if (stage === 'ended') {
    if (row.eligibility === '已禁用') return { tone: 'danger', label: '已禁用', icon: X }
    return { tone: 'muted', label: row.endedReason || '已结束', icon: Check }
  }
  if (row.eligibility === '已禁用') return { tone: 'danger', label: '已禁用', icon: X }
  if (row.ended) return { tone: 'muted', label: row.endedReason || '已结束', icon: Check }
  if (queueLogin || row.pendingLogin) return { tone: 'pending', label: '待审核', icon: UserRoundCheck }
  if (queueAlert) return { tone: 'warning', label: '有报警', icon: AlertTriangle }
  if (queueCall) return { tone: 'warning', label: '呼叫中', icon: PhoneCall }
  if (isOfflineRow(row)) return { tone: 'offline', label: '已离线', icon: WifiOff }
  if (row.loginStatus === '已登录') return { tone: 'normal', label: '已登录', icon: Wifi }
  return { tone: 'muted', label: '未登录', icon: Clock }
}

function SeatCard({
  row,
  roomId,
  stage,
  selected,
  dimmed,
  queueAlert,
  queueLogin,
  queueCall,
  onClick,
}: {
  row: ExamineeRow
  roomId: RoomId
  stage: Stage
  selected: boolean
  dimmed: boolean
  queueAlert: boolean
  queueLogin: boolean
  queueCall: boolean
  onClick: () => void
}) {
  const visual = getSeatVisual(row, stage, queueAlert, queueLogin, queueCall)
  const StatusIcon = visual.icon
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={`座位 ${row.seat}，${row.name}，${visual.label}`}
      data-tone={visual.tone}
      data-selected={selected}
      data-dim={dimmed}
      className="seat-card"
    >
      <span className="seat-card-top">
        <span className="seat-no">{row.seat}</span>
        <span className="flex items-center gap-1">
          {row.cameraEnabled ? <Camera size={12} strokeWidth={2} aria-hidden="true" /> : <CameraOff size={12} strokeWidth={1.8} className="opacity-40" aria-hidden="true" />}
          {row.miniProgramConnected ? <Smartphone size={12} strokeWidth={2} aria-hidden="true" /> : <Smartphone size={12} strokeWidth={1.6} className="opacity-30" aria-hidden="true" />}
          {queueAlert ? <AlertTriangle size={13} strokeWidth={2.4} className="text-[var(--danger)]" aria-hidden="true" /> : null}
        </span>
      </span>
      <span className="min-w-0">
        <span className="seat-name block">{row.name}</span>
        <span className="seat-meta mt-0.5 block">
          <span className="inline-flex min-w-0 items-center gap-1">
            {StatusIcon ? <StatusIcon size={11} /> : null}
            <span className="truncate">{visual.label}</span>
          </span>
        </span>
      </span>
    </button>
  )
}

function Legend() {
  const items: { tone: SeatTone; label: string }[] = [
    { tone: 'normal', label: '正常' },
    { tone: 'warning', label: '需关注' },
    { tone: 'pending', label: '待审核' },
    { tone: 'offline', label: '离线' },
    { tone: 'muted', label: '未登录 / 已结束' },
    { tone: 'danger', label: '禁用' },
  ]
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line px-4 py-3 text-[10px] text-ink-3">
      <span className="font-medium text-ink-2">图例</span>
      {items.map(item => (
        <span key={item.tone} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-[3px] border"
            style={{
              background:
                item.tone === 'normal' ? 'var(--seat-normal-bg)' :
                item.tone === 'warning' ? 'var(--seat-warning-bg)' :
                item.tone === 'pending' ? 'var(--seat-pending-bg)' :
                item.tone === 'offline' ? 'var(--seat-offline-bg)' :
                item.tone === 'danger' ? 'var(--seat-danger-bg)' : 'var(--seat-muted-bg)',
              borderColor:
                item.tone === 'normal' ? 'var(--seat-normal-border)' :
                item.tone === 'warning' ? 'var(--seat-warning-border)' :
                item.tone === 'pending' ? 'var(--seat-pending-border)' :
                item.tone === 'offline' ? 'var(--seat-offline-border)' :
                item.tone === 'danger' ? 'var(--seat-danger-border)' : 'var(--seat-muted-border)',
            }}
          />
          {item.label}
        </span>
      ))}
      <span className="ml-auto hidden sm:inline">点击座位查看考生详情</span>
    </div>
  )
}

export default function LivePage({ mode }: { mode: LiveMode }) {
  const {
    stage,
    scenario,
    query,
    setQuery,
    examinees,
    queue,
    records,
    navigate,
    pushToast,
  } = useApp()

  const [opsOpen, setOpsOpen] = useState(false)
  const [notifyTarget, setNotifyTarget] = useState<NotifyTarget | null>(null)
  const [loginAllOpen, setLoginAllOpen] = useState(false)
  const [noShowOpen, setNoShowOpen] = useState(false)
  const [filter, setFilter] = useState<SeatFilter>('all')
  const [search, setSearch] = useState('')
  const [updatedAt, setUpdatedAt] = useState(`${STAGE_META[stage].nowTime}:32`)
  const opsRef = useRef<HTMLDivElement>(null)
  const autoSelectedRef = useRef(false)

  const initialAutoId = mode === 'panel' && stage === 'live' && !query.seat
    ? (LIVE_SCENARIO_EXAMINEE[scenario] || 'e01')
    : undefined
  const selectedId = query.seat || (autoSelectedRef.current ? undefined : initialAutoId)
  const selected = examinees.find(row => row.id === selectedId)
  const [roomId, setRoomId] = useState<RoomId>(() => selected?.roomId || 'r1')

  useEffect(() => {
    if (autoSelectedRef.current) return
    autoSelectedRef.current = true
    if (initialAutoId && examinees.some(row => row.id === initialAutoId)) {
      setQuery({ seat: initialAutoId })
    }
  }, [])

  useEffect(() => {
    if (selected?.roomId && selected.roomId !== roomId) {
      setRoomId(selected.roomId)
    }
  }, [selected?.id])

  useEffect(() => {
    if (!opsOpen) return
    const onDown = (event: MouseEvent) => {
      if (opsRef.current && !opsRef.current.contains(event.target as Node)) setOpsOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpsOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [opsOpen])

  const room = ROOMS.find(item => item.id === roomId) || ROOMS[0]
  const roomRows = useMemo(() => examinees.filter(row => row.roomId === room.id).sort((a, b) => (a.seat ?? 0) - (b.seat ?? 0)), [examinees, room.id])
  const roomQueue = useMemo(() => queue.filter(item => item.roomId === room.id), [queue, room.id])
  const counts = useMemo(() => ({
    all: roomRows.length,
    login: roomQueue.filter(item => item.kind === 'login').length,
    call: roomQueue.filter(item => item.kind === 'call').length,
    alert: roomQueue.filter(item => item.kind === 'alert').length,
    offline: roomRows.filter(isOfflineRow).length,
  }), [roomRows, roomQueue])

  const loginTargets = roomRows.filter(row => row.loginStatus === '未登录' && !row.pendingLogin && !row.ended && row.eligibility === '正常').length
  const keyword = search.trim().toLowerCase()
  const hasFilter = filter !== 'all' || keyword.length > 0
  const matchesRow = (row: ExamineeRow) => {
    if (keyword && !(row.name.toLowerCase().includes(keyword) || row.username.toLowerCase().includes(keyword) || String(row.seat ?? '').includes(keyword))) return false
    if (filter === 'all') return true
    if (filter === 'login') return roomQueue.some(item => item.kind === 'login' && item.examineeId === row.id)
    if (filter === 'call') return roomQueue.some(item => item.kind === 'call' && item.examineeId === row.id)
    if (filter === 'alert') return roomQueue.some(item => item.kind === 'alert' && item.examineeId === row.id)
    if (filter === 'offline') return isOfflineRow(row)
    return true
  }

  const switchRoom = (id: RoomId) => {
    setRoomId(id)
    setFilter('all')
    setSearch('')
    setQuery({ seat: undefined })
  }
  const selectExaminee = (id: string) => {
    setQuery({ seat: id })
  }
  const clearSelection = () => setQuery({ seat: undefined })
  const changeMode = (next: LiveMode) => {
    setOpsOpen(false)
    navigate(TAB_PATH[next])
  }
  const refresh = () => {
    const stamp = `${STAGE_META[stage].nowTime}:32`
    setUpdatedAt(stamp)
    pushToast({ title: '现场数据已刷新', description: `更新于 ${stamp}（原型演示）。`, tone: 'success' })
  }

  const live = stage === 'live'
  const prep = stage === 'prep'
  const ended = stage === 'ended'
  const pageDesc = prep
    ? '考试尚未开始，当前可查看考场分布与考生信息；开考后可审核登录、处理报警并执行现场操作。'
    : live
      ? '以考场为单位查看考生与视频画面；优先处理待审核登录、呼叫与报警，再巡检其余考生。'
      : '考试已结束，现场视图只读；可查看归档记录、回放与导出。'

  const openNotifyRoom = () => {
    setOpsOpen(false)
    setNotifyTarget({ type: 'room', roomId: room.id })
  }
  const openLoginAll = () => {
    setOpsOpen(false)
    setLoginAllOpen(true)
  }
  const openNoShow = () => {
    setOpsOpen(false)
    setNoShowOpen(true)
  }
  const exportRoom = () => {
    setOpsOpen(false)
    pushToast({ title: `已导出${room.name}考生名单`, description: '已生成 Excel 文件（原型演示）。', tone: 'success' })
  }

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="考试现场"
        title="实时监考"
        description={pageDesc}
        actions={(
          <>
            {mode === 'answers' ? (
              <>
                <Button variant="secondary" icon={Download} onClick={() => pushToast({ title: '已开始导出答题情况', description: '将生成本考场答题进度表（原型演示）。', tone: 'success' })}>导出答题情况</Button>
                <Button variant="primary" icon={MonitorPlay} onClick={() => changeMode('panel')}>进入实时监考</Button>
              </>
            ) : (
              <>
                <div className="relative" ref={opsRef}>
                  <Button
                    variant="secondary"
                    icon={ShieldAlert}
                    iconRight={ChevronDown}
                    disabled={!live}
                    title={prep ? '开考后可执行现场操作' : ended ? '考试已结束，现场操作已关闭' : '本考场操作'}
                    onClick={() => setOpsOpen(value => !value)}
                    aria-haspopup="menu"
                    aria-expanded={opsOpen}
                  >
                    考场操作
                  </Button>
                  {opsOpen ? (
                    <div role="menu" className="rise-in absolute right-0 top-[calc(100%+8px)] z-40 w-[288px] overflow-hidden rounded-[14px] border border-line bg-surface p-1.5 shadow-[var(--shadow-pop)]">
                      {[
                        { key: 'notify', icon: MessageSquare, title: '通知本考场', desc: '向本考场全部考生发送客户端弹窗', action: openNotifyRoom },
                        { key: 'login', icon: UserRoundCheck, title: '一键登录本考场', desc: loginTargets > 0 ? `仅对未登录且未提交申请的 ${loginTargets} 个座位发起登录` : '当前没有可直接一键登录的座位', action: openLoginAll },
                        { key: 'noshow', icon: UserCheck, title: '标记缺考', desc: '开考 10 分钟后可用，确认名单后执行', action: openNoShow },
                        { key: 'export', icon: Download, title: '导出本考场名单', desc: '生成考生名单 Excel', action: exportRoom },
                      ].map(item => {
                        const Icon = item.icon
                        return (
                          <button
                            key={item.key}
                            type="button"
                            role="menuitem"
                            onClick={item.action}
                            className="flex w-full items-start gap-2.5 rounded-[10px] px-2.5 py-2.5 text-left transition-colors hover:bg-surface-2"
                          >
                            <span className="mt-0.5 inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-surface-2 text-ink-2"><Icon size={14} /></span>
                            <span className="min-w-0">
                              <span className="block text-xs font-medium text-ink">{item.title}</span>
                              <span className="mt-0.5 block text-[10px] leading-relaxed text-ink-3">{item.desc}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
                <Button variant="secondary" icon={Maximize2} onClick={() => navigate(`/monitor${selectedId ? `?seat=${selectedId}` : ''}`)}>全屏监控</Button>
              </>
            )}
            {live ? (
              <div className="hidden items-center gap-1.5 text-[11px] text-ink-3 lg:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                更新于 {updatedAt}
                <button type="button" onClick={refresh} className="icon-btn h-7 w-7" aria-label="刷新现场数据" title="刷新现场数据"><RefreshCw size={13} /></button>
              </div>
            ) : null}
          </>
        )}
      />

      <div id="live-tabs" className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <Tabs items={LIVE_TABS} value={mode} onChange={value => changeMode(value)} />
        <div className="flex flex-wrap items-center gap-1.5">
          {ROOMS.map(item => {
            const count = examinees.filter(row => row.roomId === item.id).length
            const active = item.id === room.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchRoom(item.id)}
                aria-pressed={active}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors',
                  active ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
                )}
              >
                {item.name}
                <span className={cn('num rounded-full px-1.5 py-0.5 text-[10px]', active ? 'bg-surface/70 text-brand-ink' : 'bg-surface-2 text-ink-3')}>{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {prep && (
        <Banner className="mb-5" tone="info" title="考试尚未开始 · 当前为考前检查视图" action={<Button variant="secondary" size="sm" onClick={() => navigate('/overview')}>查看准备检查</Button>}>
          现场操作（通知、截图、视频、标记缺考等）将在开考后开放；现在可以核对座位、考生与客户端绑定情况。
        </Banner>
      )}
      {ended && (
        <Banner className="mb-5" tone="neutral" title="考试已结束 · 现场操作已关闭" action={<Button variant="secondary" size="sm" onClick={() => navigate('/records')}>查看监考动态</Button>}>
          考生状态、画面与记录已归档；如需查看更完整记录，可进入录像回放或监考动态。
        </Banner>
      )}

      {mode === 'answers' ? (
        <AnswersView room={room} rows={roomRows} stage={stage} />
      ) : mode === 'video' ? (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <VideoWall room={room} rows={roomRows} stage={stage} selectedId={selectedId} onSelect={selectExaminee} />
          </div>
          <aside className="min-w-0 space-y-4 pb-14 xl:sticky xl:top-[76px] xl:max-h-[calc(100vh-92px)] xl:overflow-y-auto xl:pr-0.5 scroll-thin">
            {selected ? (
              <CandidatePanel examinee={selected} room={room} onBack={clearSelection} />
            ) : (
              <RoomRail room={room} rows={roomRows} queue={queue} records={records} onSelect={selectExaminee} />
            )}
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <section className="card min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 px-4 pb-3 pt-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="section-heading">{room.name}</h2>
                  <Badge tone="neutral">{room.mode}</Badge>
                  {live ? <Badge tone="success" dot>进行中</Badge> : prep ? <Badge tone="warning" dot>待开考</Badge> : <Badge tone="neutral" dot>已结束</Badge>}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-3">
                  <span>{room.locationName}</span>
                  <span>·</span>
                  <span>应到 {roomRows.length} 人</span>
                  <span>·</span>
                  <span>已登录 {roomRows.filter(row => row.loginStatus === '已登录').length} 人</span>
                  <span>·</span>
                  <span>在线 {roomRows.filter(row => row.online && row.loginStatus === '已登录').length} 人</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {live ? (
                  <Button variant="secondary" size="sm" icon={RefreshCw} onClick={refresh}>刷新</Button>
                ) : null}
                <span className="text-[10px] text-ink-3">{live ? `更新于 ${updatedAt}` : prep ? '开考后实时更新' : '归档数据'}</span>
              </div>
            </div>

            {live && (
              <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(Object.keys(FILTER_LABEL) as SeatFilter[]).map(key => {
                    const count = key === 'all' ? counts.all : counts[key]
                    const active = filter === key
                    const disabled = key !== 'all' && count === 0
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={disabled}
                        aria-pressed={active}
                        onClick={() => setFilter(key)}
                        className={cn(
                          'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                          active ? 'border-brand bg-brand-soft text-brand-ink' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink',
                          key === 'alert' && count > 0 && !active && 'border-danger-border bg-danger-soft text-danger',
                          key === 'login' && count > 0 && !active && 'border-info-border bg-info-soft text-info',
                        )}
                      >
                        {FILTER_LABEL[key]}
                        <span className={cn('num rounded-full px-1.5 py-0.5 text-[10px]', active ? 'bg-surface/70' : 'bg-surface-2')}>{count}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="relative ml-auto w-full sm:w-[230px]">
                  <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
                  <input
                    type="search"
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="搜索姓名、考号或座位"
                    aria-label="搜索本考场考生"
                    className="input !h-8 !pl-8 !text-xs"
                  />
                  {search ? (
                    <button type="button" aria-label="清除搜索" onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink"><X size={13} /></button>
                  ) : null}
                </div>
              </div>
            )}

            {prep && (
              <div className="flex items-center gap-2 border-t border-line px-4 py-3 text-[11px] text-ink-2">
                <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-amber" /> 当前为考前检查视图</span>
                <span className="text-line-strong">·</span>
                <span>开考后可用待审核、呼叫、离线、报警筛选</span>
              </div>
            )}

            <div className="p-4">
              {hasFilter && roomRows.filter(matchesRow).length === 0 ? (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-[11px] text-ink-2">
                  <span>没有符合当前筛选条件的考生，已保留座位分布供参考。</span>
                  <button type="button" onClick={() => { setFilter('all'); setSearch('') }} className="link text-[11px]">清除筛选</button>
                </div>
              ) : null}
              {roomRows.length === 0 ? (
                <EmptyState icon={UserCheck} title="本考场暂无考生" description="请前往“考场与座位”为考场分配考生。" action={<Button variant="secondary" onClick={() => navigate('/manage')}>前往考场与座位</Button>} />
              ) : (
                <div className="seat-grid">
                  {roomRows.map(row => {
                    const queueAlert = roomQueue.some(item => item.kind === 'alert' && item.examineeId === row.id)
                    const queueLogin = roomQueue.some(item => item.kind === 'login' && item.examineeId === row.id)
                    const queueCall = roomQueue.some(item => item.kind === 'call' && item.examineeId === row.id)
                    return (
                      <SeatCard
                        key={row.id}
                        row={row}
                        roomId={room.id}
                        stage={stage}
                        selected={selectedId === row.id}
                        dimmed={hasFilter && !matchesRow(row)}
                        queueAlert={queueAlert}
                        queueLogin={queueLogin}
                        queueCall={queueCall}
                        onClick={() => selectExaminee(row.id)}
                      />
                    )
                  })}
                </div>
              )}
            </div>
            <Legend />
          </section>

          <aside className="min-w-0 space-y-4 pb-14 xl:sticky xl:top-[76px] xl:max-h-[calc(100vh-92px)] xl:overflow-y-auto xl:pr-0.5 scroll-thin">
            {selected ? (
              <CandidatePanel examinee={selected} room={room} onBack={clearSelection} />
            ) : (
              <RoomRail room={room} rows={roomRows} queue={queue} records={records} onSelect={selectExaminee} />
            )}
          </aside>
        </div>
      )}

      <LiveNotifyModal open={!!notifyTarget} onClose={() => setNotifyTarget(null)} target={notifyTarget} />
      <LoginAllModal open={loginAllOpen} onClose={() => setLoginAllOpen(false)} rows={roomRows} roomName={room.name} />
      <MarkNoShowModal open={noShowOpen} onClose={() => setNoShowOpen(false)} rows={roomRows} roomName={room.name} />
    </div>
  )
}
