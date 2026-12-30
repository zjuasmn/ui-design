import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  History,
  Hourglass,
  Info,
  Laptop,
  ListChecks,
  Lock,
  LogIn,
  MapPin,
  Monitor,
  MonitorPlay,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  ShieldAlert,
  SkipBack,
  SkipForward,
  Smartphone,
  Timer,
  UserCog,
  Users,
  VideoOff,
  Webcam,
  WifiOff,
  X,
} from 'lucide-react'
import { Link, useApp } from '@/lib/app'
import {
  EXAM,
  PREP_TIMELINE,
  RECORD_KIND_META,
  STAGE_META,
  type ExamineeRow,
  type RecordItem,
} from '@/lib/data'
import {
  Avatar,
  Badge,
  Button,
  cn,
  EmptyState,
  KV,
  PageHeader,
  VideoPlaceholder,
} from '@/components/ui'
import { DesktopFeed, PhoneFeed, WebcamFeed } from '@/components/live-views/FeedMocks'
import {
  clockFromOffset,
  configForExaminee,
  EXAM_SPAN_SEC,
  formatDurationLabel,
  getExamineeStatus,
  getExamineeTags,
  getLastHeartbeat,
  latestRelatedRecord,
  offsetFromClock,
  parseHms,
  roomLocationOf,
  roomNameOf,
  seatLabelOf,
  shortClockFromOffset,
} from '@/components/live-views/helpers'

/* ------------------------------------------------------------------ */
/* Timeline model                                                      */
/* ------------------------------------------------------------------ */

const LIVE_NOW_OFFSET = parseHms(STAGE_META.live.nowTime) - parseHms('19:00')
const SCREENSHOT_OFFSETS = ['19:20', '20:00', '20:40', '21:20', '22:00', '22:40'].map(time => offsetFromClock(time))
const HOUR_TICKS = [0, 3600, 7200, 10800, EXAM_SPAN_SEC]

type MarkerKind = 'login' | 'alert' | 'call' | 'offline' | 'screenshot' | 'end' | 'manage' | 'system'

interface ReplayMarker {
  id: string
  sec: number
  kind: MarkerKind
  title: string
  description: string
  occurred: boolean
  sourceLabel: string
  recordId?: string
  handled?: boolean
}

const MARKER_META: Record<MarkerKind, { icon: LucideIcon; className: string }> = {
  login: { icon: LogIn, className: 'border-[#2a655d] bg-[#12332e] text-[#8fe9dc]' },
  alert: { icon: ShieldAlert, className: 'border-[#6d3830] bg-[#3a1d19] text-[#ffab9f]' },
  call: { icon: PhoneCall, className: 'border-[#6b552b] bg-[#3a2d16] text-[#ffd08a]' },
  offline: { icon: WifiOff, className: 'border-[#5b4a2a] bg-[#2d2718] text-[#ffd08a]' },
  screenshot: { icon: Camera, className: 'border-white/15 bg-white/[0.07] text-[#c4dbd5]' },
  end: { icon: CheckCircle2, className: 'border-[#2a655d] bg-[#12332e] text-[#8fe9dc]' },
  manage: { icon: UserCog, className: 'border-[#295569] bg-[#122a36] text-[#8bd9ef]' },
  system: { icon: Info, className: 'border-white/15 bg-white/[0.06] text-white/70' },
}

const RECORD_ICONS: Record<RecordItem['kind'], LucideIcon> = {
  login: LogIn,
  alert: ShieldAlert,
  call: PhoneCall,
  system: Info,
  manage: UserCog,
  offline: WifiOff,
  end: CheckCircle2,
}

const RECORD_ICON_CLASS: Record<RecordItem['kind'], string> = {
  login: 'bg-info-soft text-info',
  alert: 'bg-danger-soft text-danger',
  call: 'bg-amber-soft text-amber-ink',
  system: 'bg-surface-3 text-ink-2',
  manage: 'bg-surface-3 text-ink-2',
  offline: 'bg-amber-soft text-amber-ink',
  end: 'bg-brand-soft text-brand-ink',
}

const SPEEDS: Array<{ value: 0.5 | 1 | 1.5 | 2; label: string }> = [
  { value: 0.5, label: '0.5x' },
  { value: 1, label: '1x' },
  { value: 1.5, label: '1.5x' },
  { value: 2, label: '2x' },
]

type StreamKey = 'desktop' | 'webcam' | 'phone'

interface StreamInfo {
  key: StreamKey
  label: string
  icon: LucideIcon
  available: boolean
  reasonTitle: string
  reasonText: string
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function StreamSlot({
  label,
  icon: Icon,
  available,
  reasonTitle,
  reasonText,
  recordedLabel,
  currentClock,
  note,
  action,
  children,
}: {
  label: string
  icon: LucideIcon
  available: boolean
  reasonTitle?: string
  reasonText?: string
  recordedLabel: string
  currentClock: string
  note: string
  action?: React.ReactNode
  children?: React.ReactNode
}) {
  const unavailableLabel = reasonTitle === '未开启该能力' ? '未开启' : '无录像'
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.09] bg-[#0a1614]">
      <VideoPlaceholder tone={available ? 'default' : 'offline'} className="aspect-[16/10] w-full !rounded-none">
        {available ? (
          <div className="absolute inset-0">{children}</div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center">
            <span className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-[#9ccdc5]">
              {reasonTitle === '未开启该能力' ? <Lock size={17} strokeWidth={1.8} /> : <VideoOff size={17} strokeWidth={1.8} />}
            </span>
            <div className="text-[13px] font-semibold text-[#e4f4f0]">{reasonTitle || '无录像'}</div>
            <div className="mt-1 max-w-[230px] text-[11px] leading-relaxed text-[#91b0a9]">{reasonText}</div>
            {action ? <div className="mt-2">{action}</div> : null}
          </div>
        )}
      </VideoPlaceholder>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 bg-gradient-to-b from-black/70 via-black/25 to-transparent px-2.5 pb-6 pt-2">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-black/45 px-1.5 py-0.5 text-[10.5px] font-medium text-[#e4f4f0]">
          <Icon size={12} />
          {label}
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-medium',
            available ? 'bg-[#12332e]/85 text-[#8fe9dc]' : 'bg-black/45 text-[#a9c1bb]',
          )}
        >
          <span className={cn('h-1 w-1 rounded-full', available ? 'bg-[#5be0cb]' : 'bg-white/40')} />
          {available ? recordedLabel : unavailableLabel}
        </span>
      </div>

      {available ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 bg-gradient-to-t from-black/75 via-black/25 to-transparent px-2.5 pb-2 pt-8 text-[10px] text-[#cfe6e0]">
          <span className="mono">{currentClock}</span>
          <span className="truncate text-[#9ab7b0]">{note}</span>
        </div>
      ) : null}
    </div>
  )
}

function ReplayNotFound() {
  const { navigate } = useApp()
  return (
    <div className="page-wrap">
      <Link to="/invigilation" className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-ink-2 transition-colors hover:text-ink">
        <ChevronLeft size={14} />
        返回实时监考
      </Link>
      <PageHeader eyebrow="考试现场 · 录像回放" title="录像回放" />
      <div className="card p-6">
        <EmptyState
          icon={History}
          title="未找到该考生"
          description="考号或座位可能已经变更。请从实时监考、监考动态或考生名单重新进入录像回放。"
          action={(
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button variant="primary" icon={MonitorPlay} onClick={() => navigate('/invigilation')}>前往实时监考</Button>
              <Button variant="secondary" icon={Users} onClick={() => navigate('/examinees')}>查看考生名单</Button>
            </div>
          )}
        />
      </div>
    </div>
  )
}

export default function ReplayPage({ examineeId }: { examineeId?: string }) {
  const { examinees } = useApp()
  const examinee = examinees.find(row => row.id === examineeId) || null
  if (!examinee) return <ReplayNotFound />
  return <ReplayContent examinee={examinee} />
}

function ReplayContent({ examinee }: { examinee: ExamineeRow }) {
  const { navigate, records, configs, queue, stage, role } = useApp()
  const timelineRef = useRef<HTMLDivElement>(null)
  const noticeTimer = useRef<number | null>(null)

  const [currentSec, setCurrentSec] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5 | 2>(1)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [seekNotice, setSeekNotice] = useState<string | null>(null)

  const relatedRecords = useMemo(() => records.filter(record => record.examineeId === examinee.id), [records, examinee.id])
  const sortedRecords = useMemo(
    () => [...relatedRecords].sort((a, b) => offsetFromClock(a.time) - offsetFromClock(b.time)),
    [relatedRecords],
  )

  const status = getExamineeStatus(examinee, {
    alert: queue.some(item => item.examineeId === examinee.id && item.kind === 'alert'),
    call: queue.some(item => item.examineeId === examinee.id && item.kind === 'call'),
  })
  const tags = getExamineeTags(examinee).filter(tag => tag.label !== status.label)

  const isAbsent = examinee.endedReason === '缺考' || examinee.endedReason === '标记缺考'
  const offlineBeat =
    stage === 'live' && examinee.loginStatus === '已登录' && !examinee.online && !examinee.ended
      ? getLastHeartbeat(examinee, records)
      : null
  const latestRecord = latestRelatedRecord(examinee, records)

  let recordedEndSec = 0
  let noRecordTitle = '无录像'
  let noRecordDescription = ''
  if (stage === 'prep') {
    noRecordTitle = '尚未开考，暂无录像'
    noRecordDescription = '考试将于今天 19:00 开始（北京时间）；开考后三路画面将自动录制。'
  } else if (isAbsent) {
    noRecordTitle = '缺考，暂无录像'
    noRecordDescription = '考生未参加本场考试，未产生三路画面。'
  } else if (examinee.loginStatus !== '已登录') {
    noRecordTitle = examinee.pendingLogin ? '登录申请待审核，暂无录像' : '尚未登录，暂无录像'
    noRecordDescription = examinee.pendingLogin
      ? '考生尚未完成登录，三路画面均未开始录制；审核通过并登录后才会开始录制。'
      : '考生尚未完成登录，三路画面均未开始录制。'
  } else if (examinee.ended) {
    recordedEndSec = examinee.endedAt
      ? Math.min(EXAM_SPAN_SEC, Math.max(0, offsetFromClock(examinee.endedAt)))
      : EXAM_SPAN_SEC
    if (recordedEndSec <= 0) {
      noRecordTitle = '无录像'
      noRecordDescription = '该考生没有可回放的录制片段。'
    }
  } else if (stage === 'live') {
    recordedEndSec = offlineBeat ? Math.min(LIVE_NOW_OFFSET, Math.max(0, offlineBeat.offsetSec)) : LIVE_NOW_OFFSET
  } else {
    recordedEndSec = EXAM_SPAN_SEC
  }
  const hasRecording = stage !== 'prep' && recordedEndSec > 0 && !(isAbsent || examinee.loginStatus !== '已登录')

  const tailLabel = examinee.ended
    ? examinee.eligibility === '已禁用'
      ? '已禁用 · 无画面'
      : '已交卷 · 无画面'
    : offlineBeat
      ? '离线 · 无画面'
      : '尚未录制'

  /* ---- channel availability ---- */
  const config = configForExaminee(configs, examinee.configId)
  const configName = config?.name || '未匹配配置'
  const canOpenConfig = role === 'admin' || role === 'owner'
  const recordingEnabled = config ? config.recording : true
  const webcamEnabled = config ? config.videoRoles.includes('电脑摄像头') : true
  const phoneEnabled = config ? config.videoRoles.includes('手机摄像头') : true

  const streamDefs: Array<{ key: StreamKey; label: string; icon: LucideIcon }> = [
    { key: 'desktop', label: '电脑桌面', icon: Monitor },
    { key: 'webcam', label: '电脑摄像头', icon: Webcam },
    { key: 'phone', label: '手机摄像头', icon: Smartphone },
  ]

  const streams: StreamInfo[] = streamDefs.map(def => {
    const noRecordText = () => {
      if (isAbsent) return `考生缺考，未参加本场考试，${def.label}未录制。`
      if (examinee.pendingLogin) return `登录申请待审核，考生尚未开始考试，${def.label}未录制。`
      return `考生尚未完成登录，${def.label}未录制。`
    }
    if (!hasRecording) {
      return { ...def, available: false, reasonTitle: '无录像', reasonText: noRecordText() }
    }
    if (def.key === 'desktop' && !recordingEnabled) {
      return {
        ...def,
        available: false,
        reasonTitle: '未开启该能力',
        reasonText: `该考生使用的「${configName}」未开启录像功能，电脑桌面未录制。`,
      }
    }
    if (def.key === 'webcam' && !webcamEnabled) {
      return {
        ...def,
        available: false,
        reasonTitle: '未开启该能力',
        reasonText: `该考生使用的「${configName}」未开启电脑摄像头录制。`,
      }
    }
    if (def.key === 'phone' && !phoneEnabled) {
      return {
        ...def,
        available: false,
        reasonTitle: '未开启该能力',
        reasonText: `该考生使用的「${configName}」未开启手机摄像头（第二机位）录制。`,
      }
    }
    if (def.key === 'phone' && offlineBeat) {
      return {
        ...def,
        available: false,
        reasonTitle: '无录像',
        reasonText: `考生客户端离线，第二机位画面未能完成上传；可回放电脑端已缓存片段。`,
      }
    }
    return { ...def, available: true, reasonTitle: '', reasonText: '' }
  })

  const streamNote = offlineBeat ? '离线前缓存' : '模拟画面'

  /* ---- markers ---- */
  const markers = useMemo<ReplayMarker[]>(() => {
    if (!hasRecording) return []
    const list: ReplayMarker[] = []
    const hasLoginRecord = relatedRecords.some(record => record.kind === 'login')
    const hasEndRecord = relatedRecords.some(record => record.kind === 'end')

    sortedRecords.forEach(record => {
      const sec = Math.max(0, Math.min(EXAM_SPAN_SEC, offsetFromClock(record.time)))
      list.push({
        id: `record-${record.id}`,
        sec,
        kind: record.kind,
        title: record.title,
        description: record.description,
        occurred: true,
        sourceLabel: '监考动态',
        recordId: record.id,
        handled: record.handled,
      })
    })

    if (!hasLoginRecord && examinee.loginStatus === '已登录' && examinee.startedAt) {
      list.push({
        id: 'derived-login',
        sec: 0,
        kind: 'login',
        title: '考生登录',
        description: '考生完成身份核验并进入考试客户端，三路画面开始录制。',
        occurred: true,
        sourceLabel: '系统节点',
      })
    }

    if (examinee.startedAt) {
      const startOffset = offsetFromClock(examinee.startedAt)
      SCREENSHOT_OFFSETS.forEach(offset => {
        if (offset >= startOffset && offset <= recordedEndSec) {
          list.push({
            id: `derived-shot-${offset}`,
            sec: offset,
            kind: 'screenshot',
            title: '随机截图',
            description: '系统随机截取考生电脑桌面，截图已归档至监考记录。',
            occurred: true,
            sourceLabel: '系统节点',
          })
        }
      })
    }

    if (examinee.ended) {
      const reason = examinee.endedReason || '已交卷'
      if (!hasEndRecord && reason !== '违规禁用' && recordedEndSec > 0) {
        list.push({
          id: 'derived-end',
          sec: recordedEndSec,
          kind: 'end',
          title: reason === '提前交卷' ? '提前交卷' : '考试结束，完成交卷',
          description:
            reason === '提前交卷'
              ? '考生主动交卷，答题已保存，三路画面停止录制。'
              : '考生完成答题并交卷，三路画面停止录制。',
          occurred: true,
          sourceLabel: '系统节点',
        })
      }
    } else if (stage === 'live') {
      list.push({
        id: 'derived-upcoming-end',
        sec: EXAM_SPAN_SEC,
        kind: 'end',
        title: '预计交卷（23:00 考试结束）',
        description: '考试尚未结束，交卷后本场录像将完整归档。',
        occurred: false,
        sourceLabel: '待发生节点',
      })
    }

    return list.sort((a, b) => a.sec - b.sec)
  }, [hasRecording, relatedRecords, sortedRecords, examinee, recordedEndSec, stage])

  const markerMap = useMemo(() => new Map(markers.map(marker => [marker.id, marker])), [markers])
  const selectedMarker = selectedEventId ? markerMap.get(selectedEventId) || null : null
  const jumpable = useMemo(
    () => markers.filter(marker => marker.occurred && marker.sec <= recordedEndSec),
    [markers, recordedEndSec],
  )

  /* ---- playback ---- */
  useEffect(() => {
    if (!playing || !hasRecording) return
    const timer = window.setInterval(() => {
      setCurrentSec(prev => Math.min(prev + speed, recordedEndSec))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [playing, speed, recordedEndSec, hasRecording])

  useEffect(() => {
    if (playing && currentSec >= recordedEndSec) setPlaying(false)
  }, [playing, currentSec, recordedEndSec])

  useEffect(() => {
    return () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    }
  }, [])

  const displaySec = Math.min(Math.floor(currentSec), recordedEndSec)
  const currentClock = clockFromOffset(displaySec)
  const endClock = clockFromOffset(recordedEndSec)
  const atEnd = displaySec >= recordedEndSec && recordedEndSec > 0

  const showSeekNotice = (message: string) => {
    setSeekNotice(message)
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setSeekNotice(null), 3200)
  }

  const clampSec = (target: number) => Math.max(0, Math.min(Math.floor(target), recordedEndSec))

  const togglePlay = () => {
    if (!hasRecording) return
    setSeekNotice(null)
    if (currentSec >= recordedEndSec) {
      setCurrentSec(0)
      setPlaying(true)
      return
    }
    setPlaying(prev => !prev)
  }

  const handleTrackClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!hasRecording) return
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
    const target = ratio * EXAM_SPAN_SEC
    if (target > recordedEndSec + 0.5) {
      setCurrentSec(recordedEndSec)
      showSeekNotice(`该时段${tailLabel}，已定位到可回放末尾 ${endClock}。`)
      return
    }
    setSeekNotice(null)
    setCurrentSec(clampSec(target))
  }

  const handleTrackKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!hasRecording) return
    let target: number | null = null
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') target = currentSec - 5
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') target = currentSec + 5
    else if (event.key === 'Home') target = 0
    else if (event.key === 'End') target = recordedEndSec
    else if (event.key === 'PageUp') target = currentSec - 60
    else if (event.key === 'PageDown') target = currentSec + 60
    if (target === null) return
    event.preventDefault()
    setSeekNotice(null)
    setCurrentSec(clampSec(target))
  }

  const handleMarkerClick = (marker: ReplayMarker) => {
    setSelectedEventId(marker.id)
    setSeekNotice(null)
    if (!marker.occurred || marker.sec > recordedEndSec) {
      if (!marker.occurred) showSeekNotice('该节点尚未发生，仅作预告展示。')
      return
    }
    setPlaying(false)
    setCurrentSec(clampSec(marker.sec))
  }

  const handleRecordClick = (record: RecordItem) => {
    const id = `record-${record.id}`
    setSelectedEventId(id)
    const marker = markerMap.get(id)
    if (marker && hasRecording && marker.occurred && marker.sec <= recordedEndSec) {
      setPlaying(false)
      setSeekNotice(null)
      setCurrentSec(clampSec(marker.sec))
    }
  }

  const jumpToMarker = (marker: ReplayMarker | null) => {
    if (!marker) return
    setPlaying(false)
    setSeekNotice(null)
    setSelectedEventId(marker.id)
    setCurrentSec(clampSec(marker.sec))
  }

  const prevMarker = [...jumpable].reverse().find(marker => marker.sec < displaySec - 0.5) || null
  const nextMarker = jumpable.find(marker => marker.sec > displaySec + 0.5) || null

  /* ---- navigation / copy ---- */
  const backTo = stage === 'ended' ? '/examinees' : `/invigilation?seat=${examinee.id}`
  const backLabel = stage === 'ended' ? '返回考生名单' : '返回实时监考'
  const pageDescription =
    stage === 'prep'
      ? '考试尚未开始，暂无录像可回放；可先查看考试安排或前往实时监考。'
      : hasRecording
        ? stage === 'ended'
          ? `本场考试已归档，可回看 ${examinee.name} 的三路画面与监考动态。`
          : `考试进行中，可回看 ${examinee.name} 已录制的片段；完整录像将在考试结束后归档。`
        : `${examinee.name} 暂无可回放录像；以下为相关监考动态与回放说明。`

  const eventEmptyDescription =
    stage === 'prep'
      ? '考试尚未开始，暂无该考生的监考动态。开考后，登录申请、告警与处置记录会出现在这里。'
      : hasRecording
        ? '未触发登录申请、告警、呼叫或处置记录。仍可通过时间轴查看登录、随机截图与交卷等系统节点。'
        : '暂无告警、呼叫或处置记录；后续产生的监考动态会出现在这里。'

  return (
    <div className="page-wrap">
      <Link
        to={backTo}
        className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-ink-2 transition-colors hover:text-ink"
      >
        <ChevronLeft size={14} />
        {backLabel}
      </Link>

      <PageHeader
        eyebrow="考试现场 · 录像回放"
        title={`${examinee.name} · 录像回放`}
        description={pageDescription}
        actions={
          stage === 'prep' ? (
            <>
              <Button variant="secondary" icon={Laptop} onClick={() => navigate(`/examinee-video/${examinee.id}`)}>
                查看实时桌面
              </Button>
              <Button variant="secondary" icon={ClipboardList} onClick={() => navigate('/overview')}>
                考前准备
              </Button>
            </>
          ) : stage === 'ended' ? (
            <>
              <Button variant="secondary" icon={ClipboardList} onClick={() => navigate('/records')}>
                查看监考动态
              </Button>
              <Button variant="secondary" icon={MonitorPlay} onClick={() => navigate('/invigilation/video-board')}>
                视频监考
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" icon={Laptop} onClick={() => navigate(`/examinee-video/${examinee.id}`)}>
                查看实时桌面
              </Button>
              <Button variant="secondary" icon={ClipboardList} onClick={() => navigate('/records')}>
                查看监考动态
              </Button>
            </>
          )
        }
      />

      {/* Examinee info bar */}
      <section className="card mb-4 p-4 md:p-5" aria-label="考生信息">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <Avatar name={examinee.name} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">{examinee.name}</h2>
                <Badge tone={status.tone} dot>
                  {status.label}
                </Badge>
                {tags.map(tag => (
                  <Badge key={tag.label} tone={tag.tone}>
                    {tag.label}
                  </Badge>
                ))}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-2">
                <span>
                  考号 <span className="mono text-ink">{examinee.username}</span>
                </span>
                <span className="text-line-strong">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} className="opacity-70" />
                  {roomLocationOf(examinee.roomId)}
                </span>
                <span className="text-line-strong">·</span>
                <span>{seatLabelOf(examinee)}</span>
                <span className="text-line-strong">·</span>
                <span>监考配置：{configName}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {offlineBeat ? (
              <Badge tone="warning" icon={WifiOff}>
                最后心跳 {offlineBeat.time}
              </Badge>
            ) : null}
            {examinee.calling ? (
              <Badge tone="warning" icon={PhoneCall}>
                呼叫监考员
              </Badge>
            ) : null}
            {examinee.ended && examinee.endedAt ? (
              <Badge tone="neutral" icon={Hourglass}>
                {examinee.endedReason || '已交卷'} · {examinee.endedAt}
              </Badge>
            ) : null}
          </div>
        </div>

        {examinee.warning ? (
          <div className="mt-3 flex flex-wrap items-start gap-2 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2.5 text-[12px] leading-relaxed text-danger">
            <ShieldAlert size={15} className="mt-0.5 flex-none" />
            <div className="min-w-0 flex-1">
              <span className="font-semibold">
                {examinee.warning.at} {examinee.warning.title}
              </span>
              <span className="ml-1 opacity-90">{examinee.warning.description}</span>
            </div>
            {stage === 'live' ? (
              <Button
                variant="secondary"
                size="xs"
                icon={MonitorPlay}
                className="w-full justify-center sm:w-auto"
                onClick={() => navigate(`/invigilation?seat=${examinee.id}`)}
              >
                去实时监考处置
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-info-border bg-info-soft px-3.5 py-2.5 text-[12px] leading-relaxed text-info">
          <Info size={15} className="mt-0.5 flex-none" />
          <span>多路视频按各自时间轴播放，存在秒级误差（约 1–2 秒）；事件时刻以监考记录与系统节点为准。</span>
        </div>
      </section>

      {stage === 'prep' ? (
        /* ---------------------------- prep ---------------------------- */
        <section data-theme="dark" className="overflow-hidden rounded-2xl border border-[#1c2c29] bg-[#081311]" aria-label="录像回放空状态">
          <VideoPlaceholder className="min-h-[300px] w-full !rounded-none !p-5 md:!p-8">
            <div className="flex w-full max-w-xl flex-col items-center text-center">
              <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.055] text-[#9ccdc5]">
                <VideoOff size={26} strokeWidth={1.7} />
              </span>
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.14em] text-[#84a8a0]">
                录像回放 · 待机
              </div>
              <div className="mt-1.5 text-balance text-[20px] font-semibold tracking-[-0.015em] text-[#edf8f5] md:text-[22px]">
                尚未开考，暂无录像
              </div>
              <div className="mt-2 max-w-lg text-balance text-[12px] leading-relaxed text-[#9ab7b0] md:text-[12.5px]">
                考试将于 {EXAM.dateLabel} 19:00 开始（北京时间）。开考后，电脑桌面、电脑摄像头与手机摄像头三路画面将自动录制；考试期间可在此回看已录制片段，考试结束后可回看完整归档。
              </div>
              <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-[12px] text-[#cfe6e0]">
                <Timer size={14} className="text-[#8fe9dc]" />
                <span>当前阶段：{STAGE_META.prep.label}</span>
                <span className="text-white/25">·</span>
                <span>距监考开始</span>
                <span className="mono text-[14px] font-semibold text-[#eaf7f4]">{STAGE_META.prep.countdownLabel}</span>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <Button variant="primary" icon={MonitorPlay} onClick={() => navigate(`/invigilation?seat=${examinee.id}`)}>
                  前往实时监考
                </Button>
                <Button variant="secondary" icon={Laptop} onClick={() => navigate(`/examinee-video/${examinee.id}`)}>
                  查看实时桌面
                </Button>
                <Button variant="ghost" icon={Users} onClick={() => navigate('/examinees')}>
                  考生名单
                </Button>
              </div>
              <div className="mt-5 grid w-full max-w-2xl gap-2 sm:grid-cols-3">
                {streamDefs.map(def => {
                  const Icon = def.icon
                  return (
                    <div key={def.key} className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-left">
                      <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-white/[0.06] text-[#9ccdc5]">
                        <Icon size={16} />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-[12px] font-medium text-[#e4f4f0]">{def.label}</div>
                        <div className="text-[10px] text-[#8fa9a3]">等待开考 · 未开始录制</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </VideoPlaceholder>
        </section>
      ) : hasRecording ? (
        /* ------------------------- recorded player ------------------------- */
        <section
          data-theme="dark"
          className="overflow-hidden rounded-2xl border border-[#1c2c29] bg-[#081311] shadow-[0_18px_44px_-26px_rgba(7,17,15,0.65)]"
          aria-label="录像回放播放器"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                <History size={15} className="text-brand" />
                录像回放
              </span>
              <Badge tone={stage === 'ended' ? 'neutral' : 'brand'} dot>
                {stage === 'ended' ? '归档回放' : '已录制片段'}
              </Badge>
              <span className="text-[11px] text-ink-3">
                {roomNameOf(examinee.roomId)} · {seatLabelOf(examinee)} · 三路画面
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-3">
              <span className="h-1.5 w-1.5 rounded-full bg-[#5be0cb]" />
              {stage === 'ended' ? `回放至 ${endClock}` : `已录制至 ${endClock}`}
            </span>
          </div>

          <div className="grid gap-2.5 p-3 md:grid-cols-3 md:p-4">
            {streams.map(stream => (
              <StreamSlot
                key={stream.key}
                label={stream.label}
                icon={stream.icon}
                available={stream.available}
                reasonTitle={stream.reasonTitle}
                reasonText={stream.reasonText}
                recordedLabel={stage === 'ended' ? '已归档' : '已录制'}
                currentClock={currentClock}
                note={streamNote}
                action={
                  stream.reasonTitle === '未开启该能力' && canOpenConfig ? (
                    <Link to={`/configs/${examinee.configId}`} className="link text-[11px]">
                      查看监考配置 <ChevronRight size={11} />
                    </Link>
                  ) : undefined
                }
              >
                {stream.key === 'desktop' ? (
                  <DesktopFeed variant="tile" clock={currentClock} />
                ) : stream.key === 'webcam' ? (
                  <WebcamFeed />
                ) : (
                  <PhoneFeed />
                )}
              </StreamSlot>
            ))}
          </div>

          <div className="border-t border-white/[0.07] px-3 pb-4 pt-3 md:px-5">
            {/* timeline */}
            <div ref={timelineRef} className="px-4">
              <div className="relative h-9">
                {markers.map(marker => {
                  const meta = MARKER_META[marker.kind]
                  const Icon = marker.occurred ? meta.icon : Hourglass
                  const selected = selectedEventId === marker.id
                  return (
                    <button
                      key={marker.id}
                      type="button"
                      onClick={() => handleMarkerClick(marker)}
                      aria-pressed={selected}
                      aria-label={`${shortClockFromOffset(marker.sec)} ${marker.title}${marker.occurred ? '' : '（尚未发生）'}`}
                      title={`${shortClockFromOffset(marker.sec)} · ${marker.title}`}
                      className={cn(
                        'absolute top-0 flex h-9 w-8 -translate-x-1/2 items-center justify-center rounded-lg transition-colors',
                        selected ? 'bg-white/[0.12]' : 'hover:bg-white/[0.07]',
                      )}
                      style={{ left: `${(marker.sec / EXAM_SPAN_SEC) * 100}%` }}
                    >
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 items-center justify-center rounded-full border',
                          marker.occurred ? meta.className : 'border-dashed border-white/30 bg-transparent text-[#9ab7b0]',
                          selected && 'ring-2 ring-[#6fe0cf] ring-offset-2 ring-offset-[#081311]',
                        )}
                      >
                        <Icon size={12} strokeWidth={2} />
                      </span>
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                role="slider"
                aria-label="回放进度"
                aria-valuemin={0}
                aria-valuemax={recordedEndSec}
                aria-valuenow={displaySec}
                aria-valuetext={`${currentClock}，已录制至 ${endClock}`}
                onClick={handleTrackClick}
                onKeyDown={handleTrackKeyDown}
                className="group relative block h-7 w-full cursor-pointer touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[#081311]"
              >
                <span className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-white/10">
                  <span
                    className="absolute inset-y-0 left-0 bg-[#5be0cb]/25"
                    style={{ width: `${(recordedEndSec / EXAM_SPAN_SEC) * 100}%` }}
                  />
                  <span
                    className="absolute inset-y-0 left-0 bg-[linear-gradient(90deg,#2bb7a6,#6fe0cf)]"
                    style={{ width: `${(displaySec / EXAM_SPAN_SEC) * 100}%` }}
                  />
                  {recordedEndSec < EXAM_SPAN_SEC ? (
                    <span
                      className="absolute inset-y-0 right-0"
                      style={{
                        left: `${(recordedEndSec / EXAM_SPAN_SEC) * 100}%`,
                        backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,0.16) 0 3px, transparent 3px 7px)',
                      }}
                    />
                  ) : null}
                </span>
                <span
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#081311] bg-[#8fe9dc] shadow-[0_0_0_3px_rgba(111,224,207,0.18)]"
                  style={{ left: `${(displaySec / EXAM_SPAN_SEC) * 100}%` }}
                />
                {recordedEndSec < EXAM_SPAN_SEC ? (
                  <span
                    className="pointer-events-none absolute top-1/2 h-3.5 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffc46b]"
                    style={{ left: `${(recordedEndSec / EXAM_SPAN_SEC) * 100}%` }}
                  />
                ) : null}
              </button>

              <div className="relative mt-1 h-4">
                {HOUR_TICKS.map(offset => (
                  <span
                    key={offset}
                    className="absolute -translate-x-1/2 text-[10px] text-[#83a29b]"
                    style={{ left: `${(offset / EXAM_SPAN_SEC) * 100}%` }}
                  >
                    {shortClockFromOffset(offset)}
                  </span>
                ))}
              </div>
            </div>

            {/* playback controls */}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3 px-1">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? '暂停' : atEnd ? '重新播放' : '播放'}
                  title={playing ? '暂停' : atEnd ? '重新播放' : '播放'}
                  className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#5be0cb] text-[#06110f] shadow-[0_10px_24px_-10px_rgba(91,224,203,0.7)] transition-all hover:bg-[#7fe6d6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8fe9dc] focus-visible:ring-offset-2 focus-visible:ring-offset-[#081311]"
                >
                  {playing ? <Pause size={18} /> : atEnd ? <RotateCcw size={17} /> : <Play size={18} className="translate-x-[1px]" />}
                </button>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => jumpToMarker(prevMarker)}
                    disabled={!prevMarker}
                    aria-label="上一个事件"
                    title="上一个事件"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#b8d4cd] transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <SkipBack size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToMarker(nextMarker)}
                    disabled={!nextMarker}
                    aria-label="下一个事件"
                    title="下一个事件"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#b8d4cd] transition-colors hover:bg-white/[0.08] hover:text-white disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <SkipForward size={15} />
                  </button>
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mono text-[15px] font-semibold tracking-[0.01em] text-[#eaf7f4]">{currentClock}</span>
                    {playing ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#12332e] px-1.5 py-0.5 text-[9.5px] font-medium text-[#8fe9dc]">
                        <span className="live-dot scale-75" /> 回放中
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/[0.07] px-1.5 py-0.5 text-[9.5px] text-[#a9c1bb]">
                        {atEnd ? '回放结束' : '已暂停'}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10.5px] text-[#8fa9a3]">
                    已录制至 <span className="mono">{endClock}</span> · {formatDurationLabel(recordedEndSec)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:ml-3">
                <span className="text-[10.5px] text-[#8fa9a3]">倍速</span>
                <div role="group" aria-label="播放倍速" className="inline-flex rounded-[9px] border border-white/10 bg-white/[0.04] p-0.5">
                  {SPEEDS.map(item => {
                    const active = speed === item.value
                    return (
                      <button
                        key={item.value}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${item.label} 倍速`}
                        onClick={() => setSpeed(item.value)}
                        className={cn(
                          'num inline-flex h-7 items-center justify-center rounded-md px-2.5 text-[11px] font-medium transition-colors',
                          active ? 'bg-[#5be0cb] text-[#06110f]' : 'text-[#b8d4cd] hover:bg-white/[0.07] hover:text-white',
                        )}
                      >
                        {item.label}
                      </button>
                    )
                  })}
                </div>
              </div>
              <span className="ml-auto hidden items-center gap-1.5 text-[10.5px] text-[#7f9994] lg:inline-flex">
                <Info size={12} />
                点击进度条跳转 · 方向键微调
              </span>
            </div>

            {seekNotice ? (
              <div role="status" className="mt-2.5 inline-flex items-start gap-1.5 rounded-lg border border-amber-border bg-amber-soft px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-ink">
                <Info size={12} className="mt-0.5 flex-none" />
                {seekNotice}
              </div>
            ) : null}

            {/* selected event detail */}
            <div className="mt-4">
              {selectedMarker ? (
                (() => {
                  const meta = MARKER_META[selectedMarker.kind]
                  const Icon = selectedMarker.occurred ? meta.icon : Hourglass
                  const canLocate = selectedMarker.occurred && selectedMarker.sec <= recordedEndSec
                  return (
                    <div className="rise-in flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-3.5 py-3">
                      <span className={cn('mt-0.5 inline-flex h-8 w-8 flex-none items-center justify-center rounded-lg border', selectedMarker.occurred ? meta.className : 'border-dashed border-white/30 text-[#9ab7b0]')}>
                        <Icon size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="mono text-[11px] text-[#8fa9a3]">{clockFromOffset(selectedMarker.sec)}</span>
                          <span className="text-[13px] font-semibold text-[#eaf7f4]">{selectedMarker.title}</span>
                          {selectedMarker.recordId ? (
                            <Badge tone={selectedMarker.handled ? 'success' : 'warning'}>
                              {selectedMarker.handled ? '已处理' : '待处理'}
                            </Badge>
                          ) : null}
                          {!selectedMarker.occurred ? <Badge tone="neutral">尚未发生</Badge> : null}
                        </div>
                        <p className="mt-1 text-[12px] leading-relaxed text-[#a9c1bb]">{selectedMarker.description}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[#7f9994]">
                          <span>来源：{selectedMarker.sourceLabel}</span>
                          {canLocate ? <span>点击可定位至该时刻</span> : null}
                          {!selectedMarker.occurred ? <span>该节点尚未发生，仅作预告展示</span> : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="取消选中事件"
                        title="取消选中事件"
                        onClick={() => setSelectedEventId(null)}
                        className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg text-[#9ab7b0] transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )
                })()
              ) : (
                <div className="flex items-start gap-2 rounded-xl border border-dashed border-white/[0.12] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#8fa9a3]">
                  <Info size={14} className="mt-0.5 flex-none" />
                  <span>点击时间轴上的事件标记，或下方「事件时间线」中的记录，可查看事件详情并定位到对应时刻；也可点击进度条跳转、按方向键微调。</span>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        /* ------------------------- no recording ------------------------- */
        <section data-theme="dark" className="overflow-hidden rounded-2xl border border-[#1c2c29] bg-[#081311]" aria-label="录像回放空状态">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                <History size={15} className="text-brand" />
                录像回放
              </span>
              <Badge tone="neutral" dot>
                无录像
              </Badge>
              <span className="text-[11px] text-ink-3">三路画面均未录制</span>
            </div>
            <span className="text-[11px] text-ink-3">
              {roomNameOf(examinee.roomId)} · {seatLabelOf(examinee)}
            </span>
          </div>
          <div className="grid gap-2.5 p-3 md:grid-cols-3 md:p-4">
            {streams.map(stream => (
              <StreamSlot
                key={stream.key}
                label={stream.label}
                icon={stream.icon}
                available={false}
                reasonTitle={stream.reasonTitle}
                reasonText={stream.reasonText}
                recordedLabel="无录像"
                currentClock={currentClock}
                note=""
              />
            ))}
          </div>
          <div className="mx-3 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-border bg-amber-soft px-3.5 py-2.5 text-[12px] leading-relaxed text-amber-ink md:mx-4 md:mb-4">
            <span className="inline-flex items-start gap-2">
              <CircleAlert size={14} className="mt-0.5 flex-none" />
              <span>
                {noRecordTitle}：{noRecordDescription}
                {latestRecord ? ` 最近动态：${latestRecord.time} ${latestRecord.title}。` : ''}
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-2">
              {examinee.pendingLogin && stage === 'live' ? (
                <Button variant="secondary" size="xs" icon={MonitorPlay} onClick={() => navigate(`/invigilation?seat=${examinee.id}`)}>
                  去审核登录申请
                </Button>
              ) : null}
              {stage === 'live' ? (
                <Button variant="secondary" size="xs" icon={Laptop} onClick={() => navigate(`/examinee-video/${examinee.id}`)}>
                  查看实时桌面
                </Button>
              ) : null}
            </span>
          </div>
        </section>
      )}

      {/* Event list + info card */}
      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section className="card overflow-hidden" aria-label="事件时间线">
          <div className="card-head items-start">
            <div>
              <h2 className="card-title flex flex-wrap items-center gap-2">
                <ClipboardList size={16} className="text-brand" />
                事件时间线
                <span className="badge badge-neutral num">{sortedRecords.length}</span>
              </h2>
              <p className="card-desc">
                {stage === 'prep'
                  ? '考试尚未开始，暂无该考生相关的监考动态；开考后登录申请、告警与处置记录会出现在这里。'
                  : hasRecording
                    ? '来自监考动态中与该考生相关的记录；点击可定位到回放时刻。'
                    : '来自监考动态中与该考生相关的记录；当前无录像，仅展示记录。'}
              </p>
            </div>
            {stage === 'live' && examinee.id ? (
              <Button variant="ghost" size="xs" icon={MonitorPlay} onClick={() => navigate(`/invigilation?seat=${examinee.id}`)}>
                实时监考
              </Button>
            ) : null}
          </div>
          <div className="p-4 pt-3">
            {sortedRecords.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title={stage === 'prep' ? '尚未开考，暂无监考动态' : '该考生暂无监考动态记录'}
                description={eventEmptyDescription}
                className="border-0 bg-surface-2 py-8"
              />
            ) : (
              <ol className="space-y-2">
                {sortedRecords.map(record => {
                  const meta = RECORD_KIND_META[record.kind]
                  const KindIcon = RECORD_ICONS[record.kind] || ClipboardList
                  const rowId = `record-${record.id}`
                  const selected = selectedEventId === rowId
                  const marker = markerMap.get(rowId)
                  const canLocate = hasRecording && !!marker && marker.occurred && marker.sec <= recordedEndSec
                  return (
                    <li key={record.id}>
                      <button
                        type="button"
                        onClick={() => handleRecordClick(record)}
                        aria-pressed={selected}
                        className={cn(
                          'group flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors',
                          selected
                            ? 'border-brand bg-brand-soft'
                            : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2',
                        )}
                      >
                        <span className="mono w-[42px] flex-none pt-0.5 text-[11.5px] text-ink-3">{record.time}</span>
                        <span className={cn('mt-0.5 inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg', RECORD_ICON_CLASS[record.kind] || 'bg-surface-3 text-ink-2')}>
                          <KindIcon size={14} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-[13px] font-semibold text-ink">{record.title}</span>
                            <Badge tone={meta.tone}>{meta.label}</Badge>
                            <Badge tone={record.handled ? 'success' : 'warning'}>{record.handled ? '已处理' : '待处理'}</Badge>
                            {selected && canLocate && marker ? (
                              <span className="text-[10px] font-medium text-brand-ink">
                                已定位至 {clockFromOffset(marker.sec)}
                              </span>
                            ) : null}
                            {selected && !canLocate ? (
                              <span className="text-[10px] font-medium text-brand-ink">已选中</span>
                            ) : null}
                          </span>
                          <span className="mt-1 block text-xs leading-relaxed text-ink-2">{record.description}</span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-ink-3">
                            <span>{roomNameOf(record.roomId)}</span>
                            <span>·</span>
                            <span>考号 <span className="mono">{examinee.username}</span></span>
                          </span>
                        </span>
                        {canLocate ? (
                          <span className="mt-1 inline-flex flex-none items-center gap-0.5 text-[10.5px] font-medium text-ink-3 transition-colors group-hover:text-brand">
                            <Play size={11} />
                            定位
                          </span>
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ol>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 text-[10.5px] leading-relaxed text-ink-3">
            <span>
              {hasRecording
                ? '仅展示与该考生直接相关的监考动态；登录、随机截图、交卷等系统节点展示在回放时间轴上。'
                : '仅展示与该考生直接相关的监考动态；当前无录像，不展示回放时间轴。'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Info size={11} />
              处理状态来自监考动态
            </span>
          </div>
        </section>

        {stage === 'prep' ? (
          <section className="card p-5" aria-label="考试安排">
            <h2 className="section-heading flex items-center gap-2">
              <Timer size={16} className="text-brand" />
              考试安排
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-2">
              当前阶段：准备中 · 距监考开始 <span className="num font-medium text-ink">{STAGE_META.prep.countdownLabel}</span>
            </p>
            <ol className="mt-4 space-y-3">
              {PREP_TIMELINE.map(item => (
                <li key={item.time} className="flex items-start gap-3">
                  <span className="mono w-10 flex-none pt-0.5 text-[11.5px] text-ink-3">{item.time}</span>
                  <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-line-strong" />
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-medium text-ink">{item.title}</span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-2">{item.description}</span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-4 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-ink-2">
              开考后三路画面会自动录制；进行中可在此回看已录制片段，考试结束后可查看完整归档。
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="primary" icon={MonitorPlay} onClick={() => navigate(`/invigilation?seat=${examinee.id}`)}>
                前往实时监考
              </Button>
              <Button size="sm" variant="secondary" icon={ListChecks} onClick={() => navigate('/overview')}>
                查看准备检查
              </Button>
            </div>
          </section>
        ) : (
          <section className="card p-5" aria-label="回放信息">
            <h2 className="section-heading flex items-center gap-2">
              <Info size={16} className="text-brand" />
              回放信息
            </h2>
            <div className="mt-4 space-y-3.5">
              <KV label="录制范围">
                {hasRecording ? (
                  <span>
                    <span className="mono">{clockFromOffset(0)}</span> – <span className="mono">{endClock}</span>
                    <span className="ml-1 text-ink-2">（{formatDurationLabel(recordedEndSec)}）</span>
                  </span>
                ) : (
                  <span className="text-ink-2">暂无录像</span>
                )}
              </KV>
              <KV label="通道能力">
                <div className="flex flex-wrap gap-1.5">
                  {streams.map(stream => (
                    <Badge key={stream.key} tone={stream.available ? 'success' : 'neutral'}>
                      {stream.label}
                      {stream.available ? '' : stream.reasonTitle === '未开启该能力' ? ' · 未开启' : ' · 无录像'}
                    </Badge>
                  ))}
                </div>
              </KV>
              <KV label="监考配置">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  {configName}
                  {canOpenConfig ? (
                    <Link to={`/configs/${examinee.configId}`} className="link text-[11px]">
                      查看配置 <ChevronRight size={11} />
                    </Link>
                  ) : null}
                </span>
                <div className="mt-1 text-[11px] font-normal text-ink-2">
                  {config
                    ? `录像${config.recording ? '已开启' : '未开启'} · 摄像头：${config.videoRoles.length > 0 ? config.videoRoles.join('、') : '未开启'}`
                    : '未找到对应配置'}
                </div>
              </KV>
              <KV label="时间轴来源">
                {hasRecording ? '监考动态 + 系统节点（登录、随机截图、交卷）' : '监考动态（当前无录像时间轴）'}
              </KV>
              <KV label="考生状态">
                {status.label} · {status.detail}
              </KV>
            </div>
            <div className="mt-4 rounded-xl border border-info-border bg-info-soft px-3 py-2.5 text-[11.5px] leading-relaxed text-info">
              <span className="inline-flex items-start gap-1.5">
                <Info size={13} className="mt-0.5 flex-none" />
                <span>
                  三路画面由不同采集端分别录制并各自对齐时间轴，回放时可能存在 1–2 秒误差；事件时刻以监考记录为准。
                  {stage === 'live' ? '当前为进行中考试，仅可回放已录制片段。' : '本场考试已归档，可回放完整片段。'}
                </span>
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {stage === 'live' ? (
                <Button size="sm" variant="secondary" icon={Laptop} onClick={() => navigate(`/examinee-video/${examinee.id}`)}>
                  实时桌面
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="secondary"
                icon={MonitorPlay}
                onClick={() => navigate(stage === 'ended' ? '/invigilation/video-board' : `/invigilation?seat=${examinee.id}`)}
              >
                {stage === 'ended' ? '视频监考' : '返回实时监考'}
              </Button>
              <Button size="sm" variant="ghost" icon={ClipboardList} onClick={() => navigate('/records')}>
                监考动态
              </Button>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
