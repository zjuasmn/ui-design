import React, { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  History,
  Info,
  Laptop,
  ListChecks,
  Map,
  MonitorPlay,
  PhoneCall,
  QrCode,
  ReceiptText,
  RefreshCw,
  ScanEye,
  Settings,
  ShieldCheck,
  Smartphone,
  UserRoundCheck,
  Users,
  Video,
} from 'lucide-react'
import { Link, useApp } from '@/lib/app'
import {
  EXAM,
  getChecks,
  getConfigUsage,
  getRoomStats,
  getTimeline,
  ROOMS,
  STAGE_META,
  type ExamineeRow,
  type MonitorConfig,
  type Stage,
} from '@/lib/data'
import { canAccessPage, LIVE_SCENARIO_EXAMINEE } from '@/lib/navigation'
import {
  Badge,
  Banner,
  Button,
  CopyButton,
  EmptyState,
  Modal,
  PageHeader,
  ProgressBar,
  Tabs,
  cn,
} from '@/components/ui'

const LOGIN_MODES = [
  {
    id: 'mini',
    label: '手机申请登录',
    icon: Smartphone,
    enabled: true,
    tag: '当前启用',
    summary: '考生用微信扫码提交申请，监考员在实时监考中审核后放行。',
    desc: '适用于远程线上考试，可将手机作为第二机位。',
    teacher: ['向考生发布考试码与考生入口链接', '在实时监考中审核登录申请，可查看人脸比对、第二机位照片与环境视频'],
    student: ['打开 OMS 客户端并亮出客户端二维码', '用微信扫描考试码，填写考号姓名、拍照并录制环境视频', '等待监考老师审核，通过后客户端自动登录'],
  },
  {
    id: 'scan',
    label: '扫码登录',
    icon: ScanEye,
    enabled: false,
    summary: '考生用微信扫描考试码，在小程序内完成身份核验后自动登录客户端。',
    desc: '适合已绑定账号的校内考生，路径最短。',
    teacher: ['将考试码展示给考生', '如需开启，可在监考配置中启用扫码登录'],
    student: ['在客户端打开登录二维码', '用微信扫描考试码并确认身份', '完成后返回客户端自动进入考试'],
  },
  {
    id: 'oneclick',
    label: '一键登录',
    icon: UserRoundCheck,
    enabled: false,
    summary: '监考员在实时监考中为指定座位发起登录，适合固定机房。',
    desc: '依赖考场客户端已绑定考号，需监考员在场操作。',
    teacher: ['在实时监考中打开“考场操作”', '核对座位与考生后发起“一键登录本考场”', '对已登录客户端会自动跳过并列出结果'],
    student: ['在指定座位就座，确认客户端已启动', '等待监考员发起一键登录'],
  },
  {
    id: 'password',
    label: '密码登录',
    icon: ShieldCheck,
    enabled: false,
    summary: '考生在客户端输入考号与密码登录，密码由监考员发放或考生自助获取。',
    desc: '不依赖微信，适合网络受限的机房环境。',
    teacher: ['导出考生名单与密码，或开启自主登录', '提醒考生妥善保管密码'],
    student: ['打开客户端，选择“考号密码登录”', '输入考号与密码进入考试'],
  },
]

function StageSteps({ stage }: { stage: Stage }) {
  const steps = [
    { key: 'prep', label: '考前准备' },
    { key: 'live', label: '考试进行中' },
    { key: 'ended', label: '考后收尾' },
  ] as const
  const current = stage === 'prep' ? 0 : stage === 'live' ? 1 : 2
  return (
    <div>
      <div className="flex items-center gap-1.5">
        {steps.map((step, index) => (
          <React.Fragment key={step.key}>
            <span className={cn('flex items-center gap-1.5 text-[10px]', index === current ? 'font-semibold text-white' : index < current ? 'text-[#9ed7ce]' : 'text-[#7f9f99]')}>
              <span className={cn('inline-flex h-4 w-4 items-center justify-center rounded-full border text-[9px]', index === current ? 'border-[#6fe0cf] bg-[#6fe0cf] text-[#0a2824]' : index < current ? 'border-[#6fe0cf]/60 bg-[#6fe0cf]/15' : 'border-white/15')}>
                {index < current ? <Check size={9} strokeWidth={3} /> : index + 1}
              </span>
              {step.label}
            </span>
            {index < steps.length - 1 ? <span className={cn('h-px flex-1', index < current ? 'bg-[#6fe0cf]/45' : 'bg-white/12')} /> : null}
          </React.Fragment>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.045] px-2.5 py-2 text-[11px]">
        <span className="text-[#99b8b2]">{stage === 'ended' ? '归档状态' : '下一节点'}</span>
        <span className="font-medium text-[#e9f7f4]">{STAGE_META[stage].nextEvent} · {STAGE_META[stage].nextEventTime}</span>
      </div>
    </div>
  )
}

function LoginGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [active, setActive] = useState('mini')
  const mode = LOGIN_MODES.find(item => item.id === active) || LOGIN_MODES[0]
  const ModeIcon = mode.icon
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="考生登录方式说明"
      description="本场考试当前启用「手机申请登录」。其他方式可在监考配置中按需启用。"
      size="lg"
      footer={<Button variant="primary" onClick={onClose}>知道了</Button>}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-surface-2 p-1.5">
          <Tabs items={LOGIN_MODES.map(item => ({ value: item.id, label: item.label, icon: item.icon }))} value={active} onChange={setActive} />
        </div>
        <div className="rounded-xl border border-line p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-[10px] bg-brand-soft text-brand-ink">
                <ModeIcon size={18} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink">{mode.label}</span>
                  {mode.enabled ? <Badge tone="brand" dot>当前启用</Badge> : <Badge tone="neutral">未启用</Badge>}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-2">{mode.summary}</p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-surface-2 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                <UserRoundCheck size={14} className="text-brand" /> 监考老师
              </div>
              <ol className="space-y-2">
                {mode.teacher.map((item, index) => (
                  <li key={item} className="flex gap-2 text-xs leading-relaxed text-ink-2">
                    <span className="num mt-0.5 flex h-4 w-4 flex-none items-center justify-center rounded-full bg-surface text-[10px] font-semibold text-ink-2 ring-1 ring-line">{index + 1}</span>
                    {item}
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-xl bg-surface-2 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Users size={14} className="text-brand" /> 考生
              </div>
              <ol className="space-y-2">
                {mode.student.map((item, index) => (
                  <li key={item} className="flex gap-2 text-xs leading-relaxed text-ink-2">
                    <span className="num mt-0.5 flex h-4 w-4 flex-none items-center justify-center rounded-full bg-surface text-[10px] font-semibold text-ink-2 ring-1 ring-line">{index + 1}</span>
                    {item}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
        <div className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-2">
          <Info size={14} className="mt-0.5 flex-none text-ink-3" />
          本场考试：手机申请登录已启用，人脸比对已开启，自主登录未开启。登录策略生效范围与具体参数可在「监考配置」中调整。
        </div>
      </div>
    </Modal>
  )
}

function CheckIcon({ ok }: { ok: boolean }) {
  return ok
    ? <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-success-soft text-success"><Check size={13} strokeWidth={2.6} /></span>
    : <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-soft text-amber-ink"><AlertTriangle size={13} strokeWidth={2.2} /></span>
}

function RoomCard({ roomId, stage, rows, onOpen }: { roomId: string; stage: Stage; rows: ExamineeRow[]; onOpen: () => void }) {
  const room = ROOMS.find(item => item.id === roomId)!
  const roomRows = rows.filter(row => row.roomId === roomId)
  const summary = getRoomStats(rows).find(item => item.room.id === roomId)?.summary
  const assigned = roomRows.filter(row => row.seat !== null).length
  const capacity = room.capacity
  const live = stage === 'live'
  const prep = stage === 'prep'
  const pending = roomRows.filter(row => row.pendingLogin || row.calling || row.warning).length
  const offline = roomRows.filter(row => row.loginStatus === '已登录' && !row.online && !row.ended && row.eligibility === '正常').length
  const banned = roomRows.filter(row => row.eligibility === '已禁用').length
  const ended = roomRows.filter(row => row.ended).length
  const representative = roomRows.find(row => row.seat !== null)?.id || 'e01'
  const roomLink = live ? `/invigilation?seat=${representative}` : prep ? '/manage' : `/replay/${representative}`

  return (
    <div className={cn('rounded-card border p-4', prep ? 'border-line bg-surface' : 'border-line bg-surface')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-[13px] font-semibold text-ink">{room.name}</span>
            <Badge tone="neutral">{room.mode}</Badge>
          </div>
          <div className="mt-0.5 truncate text-[11px] text-ink-3">{room.locationName}</div>
        </div>
        {live ? <Badge tone="success" dot>进行中</Badge> : prep ? <Badge tone="warning" dot>待开考</Badge> : <Badge tone="neutral" dot>已结束</Badge>}
      </div>

      <div className="mt-3.5 flex items-end justify-between gap-3">
        <div>
          <div className="text-[11px] text-ink-3">{prep ? '已排座位' : live ? '已登录 / 应到' : '已结束'}</div>
          <div className="num mt-0.5 text-[22px] font-semibold leading-none tracking-[-0.02em] text-ink">
            {prep ? assigned : live ? summary?.loggedIn ?? 0 : ended}
            <span className="ml-1 text-xs font-normal text-ink-3">/ {prep ? capacity : summary?.total ?? capacity}</span>
          </div>
        </div>
        <div className="text-right text-[11px] leading-relaxed text-ink-2">
          <div>监考员 {roomId === 'r1' ? '李敏、周航、陈悦' : '李敏、赵岚'}</div>
          <div>{prep ? (assigned < capacity ? `${capacity - assigned} 个座位待绑定客户端` : '客户端已绑定') : live ? `在线 ${roomRows.filter(row => row.online && row.loginStatus === '已登录').length} · 待处理 ${pending} · 离线 ${offline}` : `禁用 ${banned} · 缺考 ${roomRows.filter(row => row.endedReason === '缺考').length}`}</div>
        </div>
      </div>
      <div className="mt-3">
        <ProgressBar value={prep ? assigned : live ? summary?.loggedIn ?? 0 : ended} max={prep ? capacity : summary?.total ?? capacity} tone={prep && assigned < capacity ? 'warning' : 'brand'} />
      </div>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" onClick={onOpen} className="link text-xs">
          {live ? '进入实时监考' : prep ? '查看考场与座位' : '查看回放与记录'} <ArrowRight size={13} />
        </button>
        <span className="text-[11px] text-ink-3">{assigned}/{capacity} 人</span>
      </div>
    </div>
  )
}

export default function OverviewPage() {
  const {
    role,
    stage,
    scenario,
    examinees,
    summary,
    queue,
    configs,
    configUsage,
    navigate,
    setRole,
    pushToast,
    records,
  } = useApp()
  const [guideOpen, setGuideOpen] = useState(false)
  const meta = STAGE_META[stage]
  const checks = useMemo(() => getChecks(stage, scenario), [stage, scenario])
  const gaps = stage === 'prep' && scenario === 'gaps'
  const okCount = checks.filter(item => item.ok).length
  const timeline = getTimeline(stage)
  const pendingLogin = queue.filter(item => item.kind === 'login').length
  const pendingAlert = queue.filter(item => item.kind === 'alert').length
  const pendingCall = queue.filter(item => item.kind === 'call').length
  const offered = configs.filter(cfg => !cfg.isDefault)
  const defaultConfig = configs.find(cfg => cfg.isDefault)
  const [refreshAt, setRefreshAt] = useState(`${meta.nowTime}:32`)
  const canManageConfigs = canAccessPage(role, 'configs')

  const heroDesc = (() => {
    if (stage === 'prep') {
      return gaps
        ? '考试将于今天 19:00 开始。当前有 2 项准备事项待处理：2 名考生未排座、2 个座位未绑定客户端。'
        : '考试将于今天 19:00 开始。准备检查已全部通过，可以完成开考前最后确认。'
    }
    if (stage === 'live') {
      return `第一考场、第二考场正在进行。当前有 ${queue.length} 项待处理事项${pendingLogin > 0 ? `，其中 ${pendingLogin} 条登录申请需要尽快审核` : ''}。`
    }
    return '本场考试共 30 名考生参加，现场画面与监考记录已归档。建议核对未处理动态，并完成导出与账单确认。'
  })()

  const refresh = () => {
    const stamp = `${meta.nowTime}:32`
    setRefreshAt(stamp)
    pushToast({ title: '已刷新考试数据', description: `更新于 ${stamp}（原型演示）。`, tone: 'success' })
  }

  const primaryHero = (() => {
    if (stage === 'prep') {
      if (gaps) return { label: '去处理 2 项待办', to: '/manage', icon: ArrowRight }
      return { label: '查看准备清单', scroll: 'readiness', icon: ArrowRight }
    }
    if (stage === 'live') return { label: '进入实时监考', to: '/invigilation', icon: MonitorPlay }
    return { label: '查看导出与账单', to: '/exports', icon: Download }
  })()

  const quickLinks = [
    { key: 'manage', label: '考场与座位', icon: Map, to: '/manage', desc: '排座与监考员' },
    { key: 'examinees', label: '考生名单', icon: Users, to: '/examinees', desc: '筛选与关注' },
    { key: 'records', label: '监考动态', icon: History, to: '/records', desc: '告警与处理' },
    { key: 'exports', label: '导出', icon: Download, to: '/exports', desc: '记录与名单' },
    { key: 'bills', label: '账单', icon: ReceiptText, to: '/bills', desc: '费用与抵扣' },
    { key: 'settings', label: '考试设置', icon: Settings, to: '/settings', desc: '基础信息' },
  ].filter(item => canAccessPage(role, item.key as any))

  const currentMode = LOGIN_MODES[0]

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="总览"
        title="考试总览"
        description="一页看清考试阶段、准备情况与当前需要处理的事项。"
        actions={<Button variant="secondary" icon={QrCode} onClick={() => setRole('candidate')}>考生入口预览</Button>}
      />

      <section className="command-hero mb-5 p-5 md:p-7" aria-label="考试当前状态">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-stretch">
          <div className="flex min-w-0 flex-col">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-[#a8c9c2]">
              {stage === 'live' ? <span className="live-dot" /> : <span className={cn('h-1.5 w-1.5 rounded-full', stage === 'prep' ? 'bg-[#ffc16b]' : 'bg-[#9ab3ad]')} />}
              <span>当前阶段 · {meta.label}</span>
              <span className="text-white/25">/</span>
              <span>模拟时间 {meta.nowLabel}</span>
            </div>
            <h1 className="mt-2.5 text-[28px] font-semibold leading-tight tracking-[-0.03em] text-white md:text-[34px]">{meta.heroTitle}</h1>
            <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-[#c2dad5] md:text-sm">{heroDesc}</p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {'to' in primaryHero && primaryHero.to ? (
                <button
                  type="button"
                  onClick={() => navigate(primaryHero.to!)}
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-white px-4 text-[13px] font-semibold text-[#0a2824] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.55)] transition-colors hover:bg-[#eef8f6]"
                >
                  {primaryHero.label}
                  <ArrowRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => document.getElementById(primaryHero.scroll || 'readiness')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-white px-4 text-[13px] font-semibold text-[#0a2824] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.55)] transition-colors hover:bg-[#eef8f6]"
                >
                  {primaryHero.label}
                  <ArrowRight size={15} />
                </button>
              )}
              {stage === 'live' && (
                <button
                  type="button"
                  onClick={() => navigate('/records')}
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] px-3 text-[13px] font-medium text-[#c7dfda] transition-colors hover:bg-white/[0.07] hover:text-white"
                >
                  <ClipboardList size={15} />
                  监考动态
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[14px] border border-white/12 bg-white/[0.055] p-4">
            <div>
              <div className="flex items-center justify-between text-[11px] text-[#a8c9c2]">
                <span>{meta.countdownHint}</span>
                <Clock size={14} className="opacity-70" />
              </div>
              <div className={cn('num mt-1.5 font-mono font-semibold leading-none tracking-[-0.035em] text-white', stage === 'ended' ? 'text-[30px]' : 'text-[36px]')}>
                {stage === 'ended' ? '已结束' : meta.countdownLabel}
              </div>
              <div className="mt-2 text-[11px] text-[#9fbfb9]">{stage === 'live' ? '考试结束 23:00 · 北京时间' : stage === 'prep' ? '监考开始 19:00 · 北京时间' : '考试结束 23:00 · 画面已归档'}</div>
            </div>
            <div className="mt-5">
              <StageSteps stage={stage} />
            </div>
          </div>
        </div>

        <div className="hero-hairline my-5" />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-[#a9c8c2]">
          <span className="inline-flex items-center gap-1.5"><Calendar size={13} /> {EXAM.dateLabel} {EXAM.timeRange}</span>
          <span className="inline-flex items-center gap-1.5"><Clock size={13} /> {EXAM.timezone}</span>
          <span className="inline-flex items-center gap-1.5">
            考试编号 <span className="mono text-[#e3f3f0]">{EXAM.code}</span>
            <CopyButton value={EXAM.code} label="复制考试编号" className="!h-6 !w-6 !text-[#b9d5cf] hover:!bg-white/10 hover:!text-white" />
          </span>
          <span className="ml-auto hidden text-[#8eafa8] md:inline">关联题目集：{EXAM.problemSet}</span>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          {stage === 'prep' && (
            <section id="readiness" className={cn('card overflow-hidden scroll-mt-20', gaps && 'border-amber-border')}>
              <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="section-heading">准备检查</h2>
                    {gaps ? <Badge tone="warning" icon={AlertTriangle}>{checks.length - okCount} 项待处理</Badge> : <Badge tone="success" icon={CheckCircle2}>全部就绪</Badge>}
                  </div>
                  <p className="card-desc mt-1">{gaps ? '完成以下 2 项后，即可放心等待开考。点击右侧入口直接处理。' : '6 项准备工作均已通过，开考前如有调整可随时返回修改。'}</p>
                </div>
                <div className="text-right">
                  <div className="num text-[22px] font-semibold leading-none text-ink">{okCount}<span className="text-sm font-normal text-ink-3"> / {checks.length}</span></div>
                  <div className="mt-1 text-[11px] text-ink-3">项已完成</div>
                </div>
              </div>
              <div className="px-5"><ProgressBar value={okCount} max={checks.length} tone={gaps ? 'warning' : 'brand'} /></div>
              <div className="mt-4 divide-y divide-line border-t border-line">
                {checks.map(item => (
                  <div key={item.id} className={cn('flex flex-wrap items-center gap-3 px-5 py-3.5', !item.ok && 'bg-amber-soft/40')}>
                    <CheckIcon ok={item.ok} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-medium text-ink">{item.label}</span>
                        {!item.ok ? <Badge tone="warning">需处理</Badge> : null}
                      </div>
                      <div className="mt-0.5 text-xs leading-relaxed text-ink-2">{item.value}</div>
                    </div>
                    {item.id === 'login' ? (
                      <button type="button" onClick={() => setGuideOpen(true)} className="link flex-none text-xs">查看说明 <ChevronRight size={13} /></button>
                    ) : item.action ? (
                      <button type="button" onClick={() => navigate(item.action.to)} className={cn('flex-none text-xs', !item.ok ? 'btn btn-amber-soft btn-xs' : 'link')}>
                        {item.action.label} {!item.ok ? null : <ChevronRight size={13} />}
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          )}

          {stage === 'live' && (
            <section className="card overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="section-heading">当前考情</h2>
                    <Badge tone="success" dot>实时更新</Badge>
                  </div>
                  <p className="card-desc mt-1">按「出勤 / 需要关注 / 收尾」分组，先看需要处理的数字。</p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-ink-3">
                  <span>更新于 {refreshAt}</span>
                  <button type="button" onClick={refresh} className="icon-btn h-7 w-7" aria-label="刷新数据" title="刷新数据"><RefreshCw size={13} /></button>
                </div>
              </div>
              <div className="grid gap-px border-y border-line bg-line md:grid-cols-3">
                <div className="bg-surface p-4">
                  <div className="mb-3 flex items-center gap-1.5 text-[11px] font-medium text-ink-3"><Users size={13} /> 出勤</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: '应到', value: summary.total, tone: 'text-ink' },
                      { label: '已登录', value: summary.loggedIn, tone: 'text-ink' },
                      { label: '未登录', value: summary.notLoggedIn, tone: summary.notLoggedIn > 0 ? 'text-ink' : 'text-ink' },
                    ].map(item => (
                      <div key={item.label}>
                        <div className={cn('num text-[26px] font-semibold leading-none tracking-[-0.02em]', item.tone)}>{item.value}</div>
                        <div className="mt-1.5 text-[11px] text-ink-3">{item.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-surface p-4">
                  <div className="mb-3 flex items-center gap-1.5 text-[11px] font-medium text-amber-ink"><CircleAlert size={13} /> 需要关注</div>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: '登录申请', value: pendingLogin, to: `/invigilation?seat=${LIVE_SCENARIO_EXAMINEE.login}`, tone: 'text-amber-ink' },
                      { label: '呼叫', value: pendingCall, to: '/invigilation?seat=e02', tone: 'text-amber-ink' },
                      { label: '离线', value: summary.offline, to: `/invigilation?seat=${LIVE_SCENARIO_EXAMINEE.offline}`, tone: 'text-ink' },
                      { label: '报警', value: pendingAlert, to: `/invigilation?seat=${LIVE_SCENARIO_EXAMINEE.alert}`, tone: 'text-danger' },
                    ].map(item => (
                      <button key={item.label} type="button" onClick={() => navigate(item.to)} className="group text-left">
                        <div className={cn('num text-[26px] font-semibold leading-none tracking-[-0.02em] transition-colors group-hover:text-brand', item.tone)}>{item.value}</div>
                        <div className="mt-1.5 flex items-center gap-0.5 text-[11px] text-ink-3 group-hover:text-ink-2">{item.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="bg-surface p-4">
                  <div className="mb-3 flex items-center gap-1.5 text-[11px] font-medium text-ink-3"><FileText size={13} /> 收尾</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: '已结束', value: summary.ended },
                      { label: '已禁用', value: summary.banned },
                      { label: '已交卷', value: summary.answersSubmitted },
                    ].map(item => (
                      <div key={item.label}>
                        <div className="num text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink">{item.value}</div>
                        <div className="mt-1.5 text-[11px] text-ink-3">{item.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                <span className="text-xs text-ink-2">需要关注的数据可直接点击，进入实时监考对应考生。</span>
                <button type="button" onClick={() => navigate('/invigilation')} className="link text-xs">进入实时监考 <ArrowRight size={13} /></button>
              </div>
            </section>
          )}

          {stage === 'ended' && (
            <section className="card overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="section-heading">考试结果</h2>
                    <Badge tone="neutral" icon={CheckCircle2}>已归档</Badge>
                  </div>
                  <p className="card-desc mt-1">考试已结束，以下数据用于收尾核对。</p>
                </div>
                <button type="button" onClick={() => navigate('/records')} className="link text-xs">查看完整监考动态 <ArrowRight size={13} /></button>
              </div>
              <div className="grid grid-cols-2 gap-px border-y border-line bg-line md:grid-cols-6">
                {[
                  { label: '应到考生', value: summary.total },
                  { label: '正常交卷', value: examinees.filter(row => row.endedReason === '正常交卷').length },
                  { label: '提前交卷', value: examinees.filter(row => row.endedReason === '提前交卷').length },
                  { label: '缺考', value: examinees.filter(row => row.endedReason === '缺考').length },
                  { label: '禁用', value: summary.banned },
                  { label: '平均得分', value: summary.avgScore },
                ].map(item => (
                  <div key={item.label} className="bg-surface px-5 py-4">
                    <div className="num text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink">{item.value}</div>
                    <div className="mt-1.5 text-[11px] text-ink-3">{item.label}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 px-5 py-4">
                <Button variant="primary" size="sm" icon={Download} onClick={() => navigate('/exports')}>导出考试记录</Button>
                <Button variant="secondary" size="sm" icon={ReceiptText} onClick={() => navigate('/bills')}>核对账单</Button>
                <Button variant="ghost" size="sm" icon={History} onClick={() => navigate('/records')}>查看监考动态</Button>
                <span className="ml-auto text-[11px] text-ink-3">已归档 23:00 · 动态共 {records.length} 条</span>
              </div>
            </section>
          )}

          {stage === 'live' && (
            <section className="card overflow-hidden">
              <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-4">
                <div>
                  <h2 className="section-heading">考场状态</h2>
                  <p className="card-desc mt-1">点击考场直接进入对应实时监考视图。</p>
                </div>
                <span className="mt-1 text-[11px] text-ink-3">共 {ROOMS.length} 个考场</span>
              </div>
              <div className="grid gap-3 p-4 pt-2 md:grid-cols-2">
                {ROOMS.map(room => <RoomCard key={room.id} roomId={room.id} stage={stage} rows={examinees} onOpen={() => navigate(room.id === 'r1' ? (stage === 'live' ? '/invigilation?seat=e01' : stage === 'prep' ? '/manage' : '/replay/e01') : (stage === 'live' ? '/invigilation?seat=e17' : stage === 'prep' ? '/manage' : '/replay/e17'))} />)}
              </div>
            </section>
          )}

          {stage === 'prep' && (
            <section className="card overflow-hidden">
              <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-4">
                <div>
                  <h2 className="section-heading">考场状态</h2>
                  <p className="card-desc mt-1">开考前核对两个考场的座位、监考员与客户端绑定情况。</p>
                </div>
                <button type="button" onClick={() => navigate('/manage')} className="link mt-1 text-xs">管理考场 <ArrowRight size={13} /></button>
              </div>
              <div className="grid gap-3 p-4 pt-2 md:grid-cols-2">
                {ROOMS.map(room => <RoomCard key={room.id} roomId={room.id} stage={stage} rows={examinees} onOpen={() => navigate(room.id === 'r1' ? (stage === 'live' ? '/invigilation?seat=e01' : stage === 'prep' ? '/manage' : '/replay/e01') : (stage === 'live' ? '/invigilation?seat=e17' : stage === 'prep' ? '/manage' : '/replay/e17'))} />)}
              </div>
            </section>
          )}

          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-2 pt-4">
              <div>
                <h2 className="section-heading">考生登录方式</h2>
                <p className="card-desc mt-1">本场考试以「手机申请登录」为主，其余方式可按需启用。</p>
              </div>
              <button type="button" onClick={() => setGuideOpen(true)} className="link mt-1 text-xs">查看完整说明 <ArrowRight size={13} /></button>
            </div>
            <div className="grid gap-2 p-4 pt-2 md:grid-cols-2">
              {LOGIN_MODES.map(mode => {
                const Icon = mode.icon
                return (
                  <div key={mode.id} className={cn('flex items-center gap-3 rounded-xl border px-3.5 py-3', mode.enabled ? 'border-[var(--seat-normal-border)] bg-brand-soft/60' : 'border-line bg-surface')}>
                    <span className={cn('inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px]', mode.enabled ? 'bg-surface text-brand' : 'bg-surface-2 text-ink-3')}>
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={cn('text-[13px] font-medium', mode.enabled ? 'text-brand-ink' : 'text-ink')}>{mode.label}</span>
                        {mode.enabled ? <Badge tone="brand" dot>当前启用</Badge> : null}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[11px] text-ink-2">{mode.summary}</div>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface-2 px-5 py-3 text-[11px] text-ink-2">
              <span>人脸比对：已开启</span>
              <span>自主登录：未开启</span>
              <span>审核方式：人工审核</span>
              {canManageConfigs ? <button type="button" onClick={() => navigate('/configs')} className="link ml-auto text-[11px]">在配置中调整 <ChevronRight size={12} /></button> : null}
            </div>
          </section>
        </div>

        <aside className="min-w-0 space-y-5">
          {stage === 'live' && (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between px-4 pb-2 pt-4">
                <div className="flex items-center gap-2">
                  <h2 className="section-heading">待处理事项</h2>
                  <span className="num inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-soft px-1.5 text-[11px] font-bold text-amber-ink">{queue.length}</span>
                </div>
                <button type="button" onClick={() => navigate('/invigilation')} className="link text-[11px]">全部 <ChevronRight size={12} /></button>
              </div>
              {queue.length === 0 ? (
                <div className="px-4 pb-4 pt-1 text-xs text-ink-2">当前没有待处理事项，考情平稳。</div>
              ) : (
                <div className="px-2 pb-2">
                  {queue.slice(0, 5).map(item => {
                    const Icon = item.kind === 'login' ? UserRoundCheck : item.kind === 'call' ? PhoneCall : AlertTriangle
                    const tone = item.kind === 'login' ? 'bg-info-soft text-info' : item.kind === 'call' ? 'bg-amber-soft text-amber-ink' : 'bg-danger-soft text-danger'
                    return (
                      <button key={item.id} type="button" onClick={() => navigate(`/invigilation?seat=${item.examineeId}`)} className="group flex w-full items-start gap-2.5 rounded-[10px] px-2.5 py-2.5 text-left transition-colors hover:bg-surface-2">
                        <span className={cn('mt-0.5 inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg', tone)}><Icon size={14} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-medium text-ink">{item.title}</span>
                            <span className="num flex-none text-[10px] text-ink-3">{item.time}</span>
                          </span>
                          <span className="mt-0.5 block line-clamp-1 text-[11px] text-ink-2">{item.description}</span>
                        </span>
                        <ChevronRight size={13} className="mt-2 flex-none text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
                      </button>
                    )
                  })}
                </div>
              )}
              <div className="border-t border-line px-4 py-2.5 text-[11px] text-ink-3">登录申请需在实时监考中通过或拒绝；其余项目可直接处理。</div>
            </section>
          )}

          {stage === 'prep' && (
            <section className={cn('card overflow-hidden', gaps ? 'border-amber-border' : '')}>
              <div className="flex items-center justify-between px-4 pb-2 pt-4">
                <div className="flex items-center gap-2">
                  <h2 className="section-heading">开考前提示</h2>
                </div>
                <Badge tone={gaps ? 'warning' : 'success'} dot>{gaps ? '2 项待办' : '可开考'}</Badge>
              </div>
              <div className="space-y-2.5 px-4 pb-4 pt-1">
                {gaps ? (
                  <>
                    <div className="flex items-start gap-2 rounded-xl bg-amber-soft px-3 py-2.5 text-[12px] leading-relaxed text-amber-ink">
                      <AlertTriangle size={14} className="mt-0.5 flex-none" />
                      <span>2 名考生未排座、2 个座位未绑定客户端，请先处理。</span>
                    </div>
                    <Button variant="amber-soft" size="sm" className="w-full" iconRight={ArrowRight} onClick={() => navigate('/manage')}>前往考场与座位</Button>
                  </>
                ) : (
                  <div className="flex items-start gap-2 rounded-xl bg-success-soft px-3 py-2.5 text-[12px] leading-relaxed text-success">
                    <CheckCircle2 size={14} className="mt-0.5 flex-none" />
                    <span>准备检查已全部通过。建议 18:30 前完成监考员签到，并再次确认客户端版本。</span>
                  </div>
                )}
                <div className="space-y-2 pt-1 text-xs text-ink-2">
                  <div className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-ink-3" /> 18:30 题目集开放</div>
                  <div className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-ink-3" /> 18:30 监考员签到开放</div>
                  <div className="flex items-center gap-2"><span className="h-1 w-1 rounded-full bg-ink-3" /> 19:00 监考开始</div>
                </div>
              </div>
            </section>
          )}

          {stage === 'ended' && (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between px-4 pb-2 pt-4">
                <h2 className="section-heading">收尾清单</h2>
                <Badge tone="warning" dot>3 项收尾</Badge>
              </div>
              <div className="space-y-1.5 px-2 pb-3 pt-1">
                {[
                  { label: '核对监考动态与告警处置', desc: '确认无遗漏的异常记录', to: '/records', icon: History, done: true },
                  { label: '导出监考记录与登录记录', desc: '生成归档文件', to: '/exports', icon: Download, done: false },
                  { label: '确认账单与资源包抵扣', desc: '核对费用与支付账户', to: '/bills', icon: ReceiptText, done: false },
                ].map(item => {
                  const Icon = item.icon
                  return (
                    <button key={item.label} type="button" onClick={() => navigate(item.to)} className="flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2.5 text-left transition-colors hover:bg-surface-2">
                      <span className={cn('inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg', item.done ? 'bg-success-soft text-success' : 'bg-surface-2 text-ink-2')}>
                        {item.done ? <Check size={14} strokeWidth={2.4} /> : <Icon size={14} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium text-ink">{item.label}</span>
                        <span className="mt-0.5 block text-[11px] text-ink-3">{item.desc}</span>
                      </span>
                      <ChevronRight size={13} className="flex-none text-ink-3" />
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between px-4 pb-2 pt-4">
              <h2 className="section-heading">当前生效配置</h2>
              {canManageConfigs ? <Link to="/configs" className="link text-[11px]">管理 <ChevronRight size={12} /></Link> : <Badge tone="neutral">只读</Badge>}
            </div>
            <div className="space-y-2 px-4 pb-4 pt-1">
              {defaultConfig ? (
                <div className="rounded-xl border border-line bg-surface-2 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-ink"><span className="h-1.5 w-1.5 rounded-full bg-brand" /> {defaultConfig.name}</span>
                    <span className="num text-[11px] text-ink-2">{configUsage[defaultConfig.id] ?? 0} 人</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {defaultConfig.recording ? <Badge tone="neutral">录制开启</Badge> : null}
                    {defaultConfig.videoRoles.length > 0 ? <Badge tone="neutral">{defaultConfig.videoRoles.length} 路视频</Badge> : null}
                    {defaultConfig.restrictNetwork ? <Badge tone="neutral">限制网络</Badge> : <Badge tone="neutral">不限制网络</Badge>}
                  </div>
                </div>
              ) : null}
              {offered.map(cfg => (
                <div key={cfg.id} className="rounded-xl border border-line px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-ink"><span className="h-1.5 w-1.5 rounded-full bg-amber" /> {cfg.name}</span>
                    <span className="num text-[11px] text-ink-2">{configUsage[cfg.id] ?? 0} 人</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {cfg.recording ? <Badge tone="neutral">录制开启</Badge> : null}
                    {cfg.videoRoles.length > 0 ? <Badge tone="neutral">{cfg.videoRoles.length} 路视频</Badge> : null}
                    {cfg.restrictNetwork ? <Badge tone="warning">限制网络</Badge> : null}
                  </div>
                </div>
              ))}
              <p className="pt-1 text-[11px] leading-relaxed text-ink-3">未单独指定配置的考生使用默认配置；具名配置会覆盖对应考生的默认设置。</p>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between px-4 pb-2 pt-4">
              <h2 className="section-heading">考试时间线</h2>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-3"><Clock size={12} /> 北京时间</span>
            </div>
            <div className="relative px-4 pb-4 pt-2">
              <div className="timeline-rail left-[1.15rem] top-3 bottom-5" />
              <div className="space-y-4">
                {timeline.map((event, index) => {
                  const active = (stage === 'live' && event.time === '19:30') || (stage === 'prep' && event.time === '18:30') || (stage === 'ended' && index === timeline.length - 1)
                  const current = stage === 'live' && event.time === '19:30'
                  return (
                    <div key={event.time} className="relative flex gap-3 pl-0">
                      <span className={cn('relative z-[1] mt-0.5 inline-flex h-3 w-3 flex-none items-center justify-center rounded-full border-2', event.state === 'done' ? 'border-brand bg-brand' : active ? 'border-amber bg-surface' : 'border-line-strong bg-surface')}>
                        {event.state === 'done' ? <span className="h-1 w-1 rounded-full bg-white" /> : null}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={cn('text-xs font-medium', event.state === 'upcoming' && !active ? 'text-ink-2' : 'text-ink')}>{event.title}</span>
                          <span className={cn('mono text-[11px]', current ? 'font-semibold text-amber-ink' : 'text-ink-3')}>{event.time}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] leading-relaxed text-ink-3">{event.description}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between px-4 pb-2 pt-4">
              <h2 className="section-heading">考生入口</h2>
              <button type="button" onClick={() => setRole('candidate')} className="link text-[11px]">预览 <ExternalLink size={12} /></button>
            </div>
            <div className="px-4 pb-4 pt-1">
              <p className="text-[11px] leading-relaxed text-ink-2">将此链接发放给考生。考生可在入口页查看考试时间、下载客户端、获取凭证并扫码提交登录申请。</p>
              <div className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 py-2">
                <span className="mono min-w-0 flex-1 truncate text-[11px] text-ink-2">https://oms.pintu.edu.cn/exams/{EXAM.id}/landing</span>
                <CopyButton value={`https://oms.pintu.edu.cn/exams/${EXAM.id}/landing`} label="复制考生入口链接" />
              </div>
            </div>
          </section>

          {quickLinks.length > 0 && (
            <section className="card overflow-hidden">
              <div className="px-4 pb-2 pt-4">
                <h2 className="section-heading">常用入口</h2>
              </div>
              <div className="grid grid-cols-2 gap-1.5 px-3 pb-3 pt-1">
                {quickLinks.map(item => {
                  const Icon = item.icon
                  return (
                    <button key={item.key} type="button" onClick={() => navigate(item.to)} className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left transition-colors hover:bg-surface-2">
                      <span className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-surface-2 text-ink-2"><Icon size={14} /></span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-medium text-ink">{item.label}</span>
                        <span className="block truncate text-[10px] text-ink-3">{item.desc}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}
        </aside>
      </div>

      <LoginGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  )
}
