import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  ArrowLeft,
  Bell,
  Camera,
  ChevronRight,
  ClipboardList,
  Clock3,
  History,
  Info,
  ListChecks,
  LogOut,
  MapPin,
  Monitor,
  MonitorPlay,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Timer,
  UserRound,
  Users,
  VideoOff,
  WifiOff,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import { EXAM, LOGIN_REQUESTS, STAGE_META, type ExamineeRow } from '@/lib/data'
import { Avatar, Badge, Button, KV } from '@/components/ui'
import { FullscreenStage, LiveBrandMark } from '@/components/live-views/FullscreenStage'
import { DesktopFeed } from '@/components/live-views/FeedMocks'
import { NotifyModal } from '@/components/live-views/NotifyModal'
import { VideoEmptyPanel } from '@/components/live-views/StreamEmpty'
import {
  configForExaminee,
  formatElapsed,
  getExamineeStatus,
  getExamineeTags,
  getLastHeartbeat,
  latestRelatedRecord,
  parseHms,
  roomLocationOf,
  roomNameOf,
  seatLabelOf,
  useExamClock,
} from '@/components/live-views/helpers'

interface EmptyCopy {
  icon: LucideIcon
  eyebrow: string
  title: string
  description: string
  tone?: 'default' | 'offline' | 'warning'
}

function ExamineeVideoNotFound() {
  const { navigate } = useApp()
  return (
    <FullscreenStage>
      <header className="border-b border-line bg-[#0a1513]">
        <div className="mx-auto flex max-w-[1560px] items-center gap-2.5 px-4 py-2.5 md:px-6">
          <LiveBrandMark size={32} />
          <span className="text-[14px] font-semibold text-ink">实时桌面</span>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[1560px] flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-xl">
          <VideoEmptyPanel
            icon={VideoOff}
            eyebrow="实时桌面"
            title="未找到该考生"
            description="考号或座位可能已经变更。请从实时监考重新选择考生后再打开实时桌面。"
          >
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <Button variant="primary" icon={MonitorPlay} onClick={() => navigate('/invigilation')}>
                返回实时监考
              </Button>
              <Button variant="secondary" icon={Users} onClick={() => navigate('/examinees')}>
                查看考生名单
              </Button>
            </div>
          </VideoEmptyPanel>
        </div>
      </main>
    </FullscreenStage>
  )
}

export default function ExamineeVideoPage({ examineeId }: { examineeId?: string }) {
  const { examinees } = useApp()
  const examinee = examinees.find(row => row.id === examineeId) || null
  if (!examinee) return <ExamineeVideoNotFound />
  return <ExamineeVideoContent examinee={examinee} />
}

function ExamineeVideoContent({ examinee }: { examinee: ExamineeRow }) {
  const { examinees, records, configs, queue, navigate, stage, pushToast } = useApp()
  const clock = useExamClock(stage)
  const flashTimer = useRef<number | null>(null)

  const [notifyOpen, setNotifyOpen] = useState(false)
  const [shotTimes, setShotTimes] = useState<string[]>([])
  const [notifyTimes, setNotifyTimes] = useState<string[]>([])
  const [flash, setFlash] = useState(false)
  const [reconnectRequestedAt, setReconnectRequestedAt] = useState<string | null>(null)

  const status = getExamineeStatus(examinee, {
    alert: queue.some(item => item.examineeId === examinee.id && item.kind === 'alert'),
    call: queue.some(item => item.examineeId === examinee.id && item.kind === 'call'),
  })
  const tags = getExamineeTags(examinee).filter(tag => tag.label !== status.label)
  const config = configForExaminee(configs, examinee.configId)
  const configName = config?.name || '未匹配配置'
  const heartbeat = getLastHeartbeat(examinee, records)
  const latestRecord = latestRelatedRecord(examinee, records)
  const loginRequest = LOGIN_REQUESTS.find(req => req.examineeId === examinee.id) || null
  const roomName = roomNameOf(examinee.roomId)
  const roomOnlineCount = examinees.filter(
    row => row.roomId === examinee.roomId && row.loginStatus === '已登录' && row.online && !row.ended && row.eligibility === '正常',
  ).length

  const isBanned = examinee.eligibility === '已禁用'
  const isAbsent = examinee.endedReason === '缺考' || examinee.endedReason === '标记缺考'
  const pending = examinee.pendingLogin
  const notLogged = examinee.loginStatus !== '已登录' && !examinee.ended
  const offline =
    stage === 'live' && examinee.loginStatus === '已登录' && !examinee.online && !examinee.ended && !isBanned
  const offlineDuration = heartbeat ? Math.max(0, clock.nowSec - parseHms(heartbeat.time)) : null

  const canCapture =
    stage === 'live' && examinee.loginStatus === '已登录' && examinee.online && !examinee.ended && !isBanned
  const canNotify = stage === 'live' && !examinee.ended && !isBanned
  const liveDesktop = canCapture

  const deliveryHint =
    examinee.loginStatus !== '已登录'
      ? pending
        ? '考生正在等待登录审核，通知将在登录完成后送达。'
        : '考生尚未登录，通知将在登录完成后送达。'
      : !examinee.online
        ? '考生客户端离线，通知将在重连后送达。'
        : '通知将以客户端弹窗展示给考生（原型模拟）。'

  const captureDisabledReason =
    stage === 'prep'
      ? '尚未开考，暂无实时画面可截图'
      : stage === 'ended'
        ? '考试已结束，实时桌面不可用'
        : isBanned
          ? '考生已被禁用，无法截图'
          : examinee.ended
            ? '考生已结束考试，无法截图'
            : pending
              ? '考生尚未完成登录，暂无实时画面'
              : offline
                ? '考生客户端离线，无法截图'
                : notLogged
                  ? '考生尚未登录，暂无实时画面'
                  : ''

  const notifyDisabledReason =
    stage === 'prep'
      ? '尚未开考，暂不可发送通知'
      : stage === 'ended'
        ? '考试已结束，通知已停用'
        : isBanned
          ? '考生已被禁用，通知已停用'
          : examinee.ended
            ? '考生已结束考试，通知已停用'
            : ''

  let actionHint = ''
  if (stage === 'prep') actionHint = '尚未开考：截图与通知暂不可用；开考后考生登录即可操作。'
  else if (stage === 'ended') actionHint = '考试已结束：截图与通知已停用，可查看录像回放与答题情况。'
  else if (isBanned) actionHint = '考生已被禁用：截图与通知已停用，可查看录像回放。'
  else if (examinee.ended) actionHint = `考生已${examinee.endedReason || '结束考试'}：截图与通知已停用，可查看录像回放。`
  else if (pending) actionHint = '考生尚未完成登录：无法截图；通知将在登录完成并审核通过后送达。'
  else if (offline) actionHint = '考生当前离线：无法截图；通知将在客户端重连后送达。'
  else if (notLogged) actionHint = '考生尚未登录：无法截图；通知将在登录完成后送达。'

  /* ---- empty state copy ---- */
  const empty: EmptyCopy = (() => {
    if (stage === 'prep') {
      return {
        icon: Timer,
        eyebrow: '实时桌面 · 待机',
        title: '尚未开考',
        tone: 'default',
        description: `考试将于 ${EXAM.dateLabel} 19:00 开始（北京时间），距监考开始 ${STAGE_META.prep.countdownLabel}。开考后考生完成登录即可查看实时桌面。`,
      }
    }
    if (stage === 'ended') {
      const endedNote = isAbsent
        ? '考生缺考，未参加本场考试，无实时画面与录像。'
        : isBanned
          ? `考生因违规已于 ${examinee.endedAt || '—'} 被禁用，现场画面已归档。`
          : examinee.endedReason === '提前交卷'
            ? `考生已于 ${examinee.endedAt || '—'} 提前交卷，答题已保存，现场画面已归档。`
            : `考生已于 ${examinee.endedAt || '—'} 完成交卷，现场画面已归档。`
      return {
        icon: VideoOff,
        eyebrow: '实时桌面 · 已归档',
        title: '考试已结束，实时桌面不可用，请查看回放',
        tone: 'default',
        description: `${endedNote} 可前往录像回放查看三路画面与监考动态。`,
      }
    }
    if (isBanned) {
      return {
        icon: ShieldAlert,
        eyebrow: '实时桌面 · 不可用',
        title: '考生已被禁用，实时桌面不可用',
        tone: 'warning',
        description: `考生因违规已于 ${examinee.endedAt || '—'} 被禁用，答题已保存，实时画面已停止。可查看录像回放了解处置前画面。`,
      }
    }
    if (examinee.ended) {
      if (isAbsent) {
        return {
          icon: VideoOff,
          eyebrow: '实时桌面 · 不可用',
          title: '考生已被标记缺考，实时桌面不可用',
          tone: 'warning',
          description: '考生在开考后未完成登录，已被标记缺考；当前没有实时画面可查看。',
        }
      }
      return {
        icon: VideoOff,
        eyebrow: '实时桌面 · 不可用',
        title: '考生已提前交卷，实时桌面不可用',
        tone: 'default',
        description: `考生已于 ${examinee.endedAt || '—'} 提前交卷，答题已保存，实时画面已停止。可查看录像回放回看已录制片段。`,
      }
    }
    if (pending) {
      return {
        icon: UserRound,
        eyebrow: '实时桌面 · 等待登录',
        title: '考生尚未完成登录，实时桌面暂不可用',
        tone: 'default',
        description: loginRequest
          ? `登录申请已于 ${loginRequest.submittedAt} 提交，人脸相似度 ${loginRequest.faceScore}%${loginRequest.photoQuality === '偏低' ? '（照片质量偏低，建议人工复核）' : '，第二机位正常'}，当前等待审核。审核通过并完成登录后即可查看实时桌面。`
          : '考生尚未完成登录，正在等待监考员审核；通过审核并完成登录后即可查看实时桌面。',
      }
    }
    if (offline) {
      return {
        icon: WifiOff,
        eyebrow: '实时桌面 · 客户端离线',
        title: '考生客户端离线，实时桌面暂不可用',
        tone: 'warning',
        description: `最后心跳 ${heartbeat?.time || '—'}${offlineDuration !== null ? `，已离线 ${formatElapsed(offlineDuration)}` : ''}；系统正在自动重连。离线期间无法查看实时桌面，也无法截图。`,
      }
    }
    return {
      icon: UserRound,
      eyebrow: '实时桌面 · 等待登录',
      title: '考生尚未登录，实时桌面暂不可用',
      tone: 'default',
      description: `考生尚未完成登录${examinee.note ? `（备注：${examinee.note}）` : ''}，暂无实时桌面画面。登录完成后即可查看。`,
    }
  })()

  const emptyFacts = useMemo<Array<{ label: string; value: string }>>(() => {
    const facts: Array<{ label: string; value: string }> = []
    if (stage === 'prep') return facts
    if (pending) {
      if (loginRequest) {
        facts.push({ label: '申请时间', value: loginRequest.submittedAt })
        facts.push({ label: '人脸相似度', value: `${loginRequest.faceScore}%` })
        facts.push({ label: '照片质量', value: loginRequest.photoQuality })
        facts.push({ label: '第二机位', value: loginRequest.secondCamera ? '已上传' : '未上传' })
        facts.push({ label: '环境视频', value: loginRequest.envVideo ? '已上传' : '未上传' })
      }
    } else if (offline) {
      if (heartbeat) facts.push({ label: '最后心跳', value: heartbeat.time })
      if (offlineDuration !== null) facts.push({ label: '已离线', value: formatElapsed(offlineDuration) })
      if (reconnectRequestedAt) facts.push({ label: '重连请求', value: reconnectRequestedAt })
    } else if (examinee.ended || stage === 'ended') {
      if (examinee.endedReason) facts.push({ label: '结束原因', value: examinee.endedReason })
      if (examinee.endedAt) facts.push({ label: '结束时间', value: examinee.endedAt })
      if (status.detail) facts.push({ label: '当前状态', value: status.detail })
    } else if (notLogged) {
      facts.push({ label: '当前状态', value: '未登录' })
      if (examinee.note) facts.push({ label: '备注', value: examinee.note })
    }
    return facts
  }, [stage, pending, offline, notLogged, loginRequest, heartbeat, offlineDuration, reconnectRequestedAt, examinee.ended, examinee.endedReason, examinee.endedAt, examinee.note, status.detail])

  /* ---- handlers ---- */
  useEffect(() => {
    return () => {
      if (flashTimer.current) window.clearTimeout(flashTimer.current)
    }
  }, [])

  const handleBack = () => navigate(`/invigilation?seat=${examinee.id}`)
  const handleExit = () => navigate(`/invigilation/video-board?seat=${examinee.id}`)

  const handleCapture = () => {
    if (!canCapture) {
      pushToast({ title: '当前无法截图', description: captureDisabledReason || '实时桌面暂不可用。', tone: 'warning' })
      return
    }
    const timeLabel = clock.nowLabel
    setShotTimes(prev => [...prev, timeLabel])
    setFlash(true)
    if (flashTimer.current) window.clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => setFlash(false), 360)
    pushToast({
      title: `已截取 ${examinee.name} 的实时桌面`,
      description: `${roomName} ${seatLabelOf(examinee)} · 截图已保存至监考记录（原型模拟）。`,
      tone: 'success',
      actionLabel: '查看录像',
      onAction: () => navigate(`/replay/${examinee.id}`),
    })
  }

  const handleReconnect = () => {
    if (reconnectRequestedAt) return
    setReconnectRequestedAt(clock.nowLabel)
    pushToast({
      title: '已发送重连请求',
      description: `正在等待 ${examinee.name} 的客户端重新上线；重连成功前实时桌面保持不可用。`,
      tone: 'default',
    })
  }

  // Esc returns to live invigilation; dialogs and the prototype panel keep their own Esc.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (notifyOpen) return
      if (document.querySelector('.proto-panel, [role="dialog"][aria-modal="true"]')) return
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      event.preventDefault()
      navigate(`/invigilation?seat=${examinee.id}`)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [notifyOpen, navigate, examinee.id])

  /* ---- action buttons (rendered right column on desktop, right under player on mobile) ---- */
  const actionsCard = (
    <section className="rounded-2xl border border-line bg-surface p-4" aria-label="实时操作">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-heading flex items-center gap-2">
          <SlidersHorizontal size={16} className="text-brand" />
          实时操作
        </h2>
        <span className="text-[10.5px] text-ink-3">作用对象：{examinee.name}</span>
      </div>
      <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">
        以下操作仅作用于 {examinee.name}（{roomName} {seatLabelOf(examinee)}），不会影响其他考生。
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          icon={Camera}
          onClick={handleCapture}
          disabled={!canCapture}
          title={canCapture ? '截取考生当前实时桌面' : captureDisabledReason}
        >
          截图
        </Button>
        <Button
          variant="secondary"
          icon={Bell}
          onClick={() => setNotifyOpen(true)}
          disabled={!canNotify}
          title={canNotify ? '向考生发送弹窗通知' : notifyDisabledReason}
        >
          通知
        </Button>
        <Button variant="secondary" icon={History} onClick={() => navigate(`/replay/${examinee.id}`)}>
          查看录像
        </Button>
        <Button
          variant="secondary"
          icon={ListChecks}
          onClick={() => navigate(`/invigilation/answer-info?seat=${examinee.id}`)}
        >
          打开答题情况
        </Button>
        <Button variant="ghost" icon={LogOut} onClick={handleExit} className="col-span-2">
          退出实时桌面
        </Button>
      </div>
      {actionHint ? (
        <div className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-3">
          <Info size={13} className="mt-0.5 flex-none" />
          <span>{actionHint}</span>
        </div>
      ) : null}
      {shotTimes.length > 0 || notifyTimes.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2.5 text-[10.5px] text-ink-3">
          {shotTimes.length > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Camera size={11} />
              已截图 {shotTimes.length} 次 · 最近 <span className="mono">{shotTimes[shotTimes.length - 1]}</span>
            </span>
          ) : null}
          {notifyTimes.length > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Bell size={11} />
              已通知 {notifyTimes.length} 次 · 最近 <span className="mono">{notifyTimes[notifyTimes.length - 1]}</span>
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2 text-[11px] leading-relaxed text-ink-2">
        <ShieldCheck size={14} className="mt-0.5 flex-none text-ink-3" />
        <span>实时桌面仅监考员与管理员可见，考生端不展示此页面；查看与操作记录将用于考后核查。</span>
      </div>
    </section>
  )

  return (
    <FullscreenStage>
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-[#0a1513]">
        <div className="mx-auto flex max-w-[1560px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 md:px-6">
          <div className="flex flex-none items-center gap-2">
            <LiveBrandMark size={32} />
            <Button
              variant="secondary"
              size="sm"
              icon={ArrowLeft}
              onClick={handleBack}
              title="返回实时监考并选中该考生（Esc）"
              aria-label="返回实时监考"
            >
              返回实时监考
            </Button>
          </div>

          <div className="order-3 flex w-full min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-line pt-2 sm:order-none sm:w-auto sm:flex-1 sm:border-0 sm:pt-0">
            <Avatar name={examinee.name} size="md" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-ink">{examinee.name}</span>
                <Badge tone={status.tone} dot>
                  {status.label}
                </Badge>
                <span className="hidden text-[11px] text-ink-3 sm:inline">
                  考号 <span className="mono text-ink-2">{examinee.username}</span>
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-2">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={11} className="opacity-70" />
                  {roomName} · {seatLabelOf(examinee)}
                </span>
                <span className="hidden text-ink-3 md:inline">·</span>
                <span className="hidden md:inline">{EXAM.name}</span>
              </div>
            </div>
          </div>

          <div className="order-2 ml-auto flex flex-none flex-wrap items-center justify-end gap-1.5 sm:order-none sm:ml-0">
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[10.5px] text-ink-2 xl:inline-flex">
              <ShieldCheck size={12} />
              仅监考员 / 管理员可见
            </span>
            <div className="flex items-center gap-1.5 rounded-[10px] border border-line bg-surface-2 px-2.5 py-1.5">
              <Clock3 size={13} className="text-brand" />
              <div className="leading-tight">
                <div className="mono text-[12.5px] font-semibold text-ink">{clock.nowLabel}</div>
                <div className="text-[9.5px] text-ink-3">
                  {stage === 'ended' ? '考试已归档' : `${clock.countdownHint} ${clock.countdownLabel}`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1560px] flex-1 px-4 pb-28 pt-4 md:px-6 md:pb-24 md:pt-5">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px]">
          <div className="min-w-0 space-y-4">
            {/* Real-time desktop viewer */}
            <section
              data-theme="dark"
              className="overflow-hidden rounded-2xl border border-line bg-[#081311] shadow-[0_18px_44px_-28px_rgba(7,17,15,0.7)]"
              aria-label="实时桌面画面"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                    <Monitor size={15} className="text-brand" />
                    实时桌面
                  </span>
                  <Badge tone={status.tone} dot>
                    {status.label}
                  </Badge>
                  <span className="text-[11px] text-ink-3">
                    {roomName} · {seatLabelOf(examinee)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-3">
                  {liveDesktop ? (
                    <>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="live-dot" /> 实时画面
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <RefreshCw size={11} />
                        更新于 <span className="mono text-ink-2">{clock.nowLabel}</span>
                      </span>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-ink-3" />
                      {stage === 'prep' ? '尚未开考 · 待机' : stage === 'ended' ? '已归档 · 实时桌面不可用' : '实时桌面不可用'}
                    </span>
                  )}
                </div>
              </div>

              {liveDesktop ? (
                <div className="p-3 md:p-4">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#071210]">
                    <DesktopFeed variant="large" name={examinee.name} clock={clock.nowLabel} />
                    {flash ? <div className="pointer-events-none absolute inset-0 z-20 bg-[#eafffb]/55" /> : null}
                    {flash ? (
                      <span className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/30 bg-black/60 px-3 py-1.5 text-[12px] font-medium text-white">
                        已截图
                      </span>
                    ) : null}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 via-black/20 to-transparent px-3 pb-2.5 pt-10 text-[10.5px] text-[#d8ebe6]">
                      <span>
                        {examinee.name} · {roomName} {seatLabelOf(examinee)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Camera size={11} />
                        电脑桌面 · 1080p 模拟
                      </span>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-[10.5px] text-ink-3">
                    <span>画面为原型占位，不包含真实桌面采集；状态与更新时间每秒刷新。</span>
                    <span>
                      作答状态：{examinee.answerState} · 开考 {examinee.startedAt || '—'}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-3 md:p-4">
                  <VideoEmptyPanel
                    className="min-h-[320px] !rounded-xl md:min-h-[460px]"
                    contentClassName="max-w-2xl"
                    icon={empty.icon}
                    eyebrow={empty.eyebrow}
                    title={empty.title}
                    description={empty.description}
                    tone={empty.tone}
                  >
                    <div className="flex w-full flex-col items-center gap-3">
                      {stage === 'prep' ? (
                        <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-[12px] text-[#cfe6e0]">
                          <Timer size={14} className="text-[#8fe9dc]" />
                          <span>{clock.countdownHint}</span>
                          <span className="mono text-[14px] font-semibold text-[#eaf7f4]">{clock.countdownLabel}</span>
                          <span className="text-white/25">·</span>
                          <span>{EXAM.timeRange}</span>
                        </div>
                      ) : null}

                      {emptyFacts.length > 0 ? (
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          {emptyFacts.map(fact => (
                            <span
                              key={fact.label}
                              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] text-[#cfe6e0]"
                            >
                              <span className="text-[#8fa9a3]">{fact.label}</span>
                              <span className="font-medium text-[#eaf7f4]">{fact.value}</span>
                            </span>
                          ))}
                        </div>
                      ) : null}

                      {stage !== 'prep' && latestRecord ? (
                        <div className="w-full max-w-lg rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-left">
                          <div className="text-[10px] tracking-[0.08em] text-[#84a8a0]">最近监考动态</div>
                          <div className="mt-1 flex items-start gap-2 text-[11.5px] leading-relaxed text-[#cfe6e0]">
                            <span className="mono flex-none text-[#9ab7b0]">{latestRecord.time}</span>
                            <span className="min-w-0">
                              <span className="font-medium text-[#eaf7f4]">{latestRecord.title}</span>
                              <span className="mt-0.5 block text-[11px] text-[#9ab7b0]">{latestRecord.description}</span>
                            </span>
                          </div>
                        </div>
                      ) : null}

                      {reconnectRequestedAt && offline ? (
                        <div className="text-[11px] text-[#ffd59d]">
                          已于 <span className="mono">{reconnectRequestedAt}</span> 发送重连请求，等待客户端重新上线。
                        </div>
                      ) : null}

                      <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                        {stage === 'prep' ? (
                          <>
                            <Button variant="primary" icon={MonitorPlay} onClick={handleBack}>
                              返回实时监考
                            </Button>
                            <Button variant="secondary" icon={ClipboardList} onClick={() => navigate('/overview')}>
                              查看考试总览
                            </Button>
                          </>
                        ) : stage === 'ended' ? (
                          <>
                            <Button variant="primary" icon={History} onClick={() => navigate(`/replay/${examinee.id}`)}>
                              查看录像回放
                            </Button>
                            <Button
                              variant="secondary"
                              icon={ListChecks}
                              onClick={() => navigate(`/invigilation/answer-info?seat=${examinee.id}`)}
                            >
                              打开答题情况
                            </Button>
                          </>
                        ) : isBanned ? (
                          <>
                            <Button variant="primary" icon={History} onClick={() => navigate(`/replay/${examinee.id}`)}>
                              查看录像回放
                            </Button>
                            <Button variant="secondary" icon={ClipboardList} onClick={() => navigate('/records')}>
                              查看监考动态
                            </Button>
                          </>
                        ) : examinee.ended ? (
                          <>
                            <Button variant="primary" icon={History} onClick={() => navigate(`/replay/${examinee.id}`)}>
                              查看录像回放
                            </Button>
                            {isAbsent ? (
                              <Button variant="secondary" icon={ClipboardList} onClick={() => navigate('/records')}>
                                查看监考动态
                              </Button>
                            ) : (
                              <Button
                                variant="secondary"
                                icon={ListChecks}
                                onClick={() => navigate(`/invigilation/answer-info?seat=${examinee.id}`)}
                              >
                                打开答题情况
                              </Button>
                            )}
                          </>
                        ) : pending ? (
                          <>
                            <Button variant="primary" icon={MonitorPlay} onClick={handleBack}>
                              去审核登录申请
                            </Button>
                            <Button variant="secondary" icon={Bell} onClick={() => setNotifyOpen(true)}>
                              通知考生
                            </Button>
                            <Button variant="ghost" icon={History} onClick={() => navigate(`/replay/${examinee.id}`)}>
                              查看录像回放
                            </Button>
                          </>
                        ) : offline ? (
                          <>
                            <Button variant="primary" icon={History} onClick={() => navigate(`/replay/${examinee.id}`)}>
                              查看离线前录像
                            </Button>
                            <Button
                              variant="secondary"
                              icon={RefreshCw}
                              onClick={handleReconnect}
                              disabled={!!reconnectRequestedAt}
                            >
                              {reconnectRequestedAt ? '重连请求已发送' : '尝试重连'}
                            </Button>
                            <Button variant="ghost" icon={Bell} onClick={() => setNotifyOpen(true)}>
                              通知考生
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button variant="primary" icon={MonitorPlay} onClick={handleBack}>
                              返回实时监考
                            </Button>
                            <Button variant="secondary" icon={Bell} onClick={() => setNotifyOpen(true)}>
                              通知考生
                            </Button>
                            <Button variant="ghost" icon={History} onClick={() => navigate(`/replay/${examinee.id}`)}>
                              查看录像回放
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </VideoEmptyPanel>
                </div>
              )}
            </section>

            {/* Actions right under the player on smaller screens */}
            <div className="lg:hidden">{actionsCard}</div>
          </div>

          <aside className="min-w-0 space-y-4">
            {/* Candidate context */}
            <section className="rounded-2xl border border-line bg-surface p-4" aria-label="考生上下文">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="section-heading flex items-center gap-2">
                  <UserRound size={16} className="text-brand" />
                  考生上下文
                </h2>
                <Badge tone={status.tone} dot>
                  {status.label}
                </Badge>
              </div>

              <div className="mt-3 flex items-start gap-3">
                <Avatar name={examinee.name} size="lg" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[15px] font-semibold text-ink">{examinee.name}</span>
                    {tags.map(tag => (
                      <Badge key={tag.label} tone={tag.tone}>
                        {tag.label}
                      </Badge>
                    ))}
                  </div>
                  <div className="mt-1 text-[11.5px] text-ink-2">
                    考号 <span className="mono text-ink">{examinee.username}</span> · {roomName}
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                <KV label="考场">{roomLocationOf(examinee.roomId)}</KV>
                <KV label="座位">{seatLabelOf(examinee)}</KV>
                <KV label="客户端版本">
                  <span className="mono">{examinee.clientVersion}</span>
                </KV>
                <KV label="监考配置">{configName}</KV>
                <KV label="作答状态">{examinee.answerState}</KV>
                <KV label="开考时间">{examinee.startedAt || '—'}</KV>
              </div>

              {examinee.warning ? (
                <div className="mt-3 rounded-xl border border-amber-border bg-amber-soft px-3 py-2.5 text-[11.5px] leading-relaxed text-amber-ink">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <ShieldAlert size={13} />
                    {examinee.warning.at} {examinee.warning.title}
                  </div>
                  <p className="mt-1 opacity-90">{examinee.warning.description}</p>
                  {stage === 'live' ? (
                    <button
                      type="button"
                      onClick={handleBack}
                      className="mt-1.5 inline-flex items-center gap-0.5 font-medium underline-offset-2 hover:underline"
                    >
                      去实时监考处置 <ChevronRight size={12} />
                    </button>
                  ) : null}
                </div>
              ) : null}

              {latestRecord ? (
                <div className="mt-3 rounded-xl border border-line bg-surface-2 px-3 py-2.5">
                  <div className="text-[10px] tracking-[0.08em] text-ink-3">最近监考动态</div>
                  <div className="mt-1 flex items-start gap-2 text-[11.5px] leading-relaxed text-ink-2">
                    <span className="mono flex-none text-ink-3">{latestRecord.time}</span>
                    <span className="min-w-0">
                      <span className="font-medium text-ink">{latestRecord.title}</span>
                      <span className="mt-0.5 block text-[11px] text-ink-2">{latestRecord.description}</span>
                    </span>
                  </div>
                </div>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={MonitorPlay} onClick={handleBack}>
                  在实时监考中查看
                </Button>
                <Button size="sm" variant="ghost" icon={ClipboardList} onClick={() => navigate('/records')}>
                  监考动态
                </Button>
              </div>
            </section>

            {/* Actions (desktop) */}
            <div className="hidden lg:block">{actionsCard}</div>
          </aside>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-[10.5px] leading-relaxed text-ink-3">
          <span>按 Esc 返回实时监考；截图与通知仅作用于当前考生。</span>
          <span>实时桌面仅监考员与管理员可见 · 画面为原型占位，不包含真实桌面采集。</span>
        </div>
      </main>

      <NotifyModal
        open={notifyOpen && canNotify}
        onClose={() => setNotifyOpen(false)}
        examinee={examinee}
        roomName={roomName}
        roomOnlineCount={roomOnlineCount}
        deliveryHint={deliveryHint}
        timeLabel={clock.nowLabel}
        onSent={payload => setNotifyTimes(prev => [...prev, payload.time])}
      />
    </FullscreenStage>
  )
}
