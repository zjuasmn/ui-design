import React, { useState } from 'react'
import {
  Check,
  ClipboardList,
  Contact,
  Download,
  Headphones,
  HelpCircle,
  Home,
  Laptop,
  LifeBuoy,
  Lock,
  MessageCircle,
  Mic,
  Monitor,
  PhoneCall,
  ScanEye,
  ShieldCheck,
  Smartphone,
  Video,
  Wifi,
  type LucideIcon,
} from 'lucide-react'
import { EXAM, ROOMS, STAGE_META, type Stage } from '@/lib/data'
import { Badge, Button, cn } from '@/components/ui'

/* ------------------------------------------------------------------ */
/* Landing data (prototype demo values)                                */
/* ------------------------------------------------------------------ */

export const LANDING_CONTACT = {
  teacher: '李敏（主监考）',
  phone: '138****2041',
  wecom: '2026 秋季 OMS 监考 · 考生服务群',
}

export const DEMO_PASSWORD = 'K7M2-QX9P'

export const LANDING_SCHEDULE = [
  { time: '18:30', label: '题目集开放', desc: '可进入题目集查看考试说明' },
  { time: '19:00', label: '登录开放', desc: '可扫码提交登录申请' },
  { time: '19:10', label: '正式开考', desc: '考试计时开始' },
  { time: '19:30', label: '迟到禁止入场', desc: '不再接受新的登录申请' },
  { time: '23:00', label: '考试结束', desc: '客户端强制交卷' },
]

export const LANDING_CHECKLIST: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Monitor, title: '设备', text: 'Windows 10 / 11（64 位）电脑，摄像头与麦克风可用；第二机位手机电量充足并固定放置。' },
  { icon: Wifi, title: '网络', text: '稳定宽带（建议 ≥ 10 Mbps），提前测试；关闭代理、VPN 与网络加速工具。' },
  { icon: Contact, title: '证件', text: '本人学生证或身份证原件，放在桌面备查。' },
  { icon: Home, title: '环境', text: '独立安静房间，光线充足；桌面无书籍、电子设备等与考试无关的物品。' },
  { icon: Download, title: '客户端', text: 'OMS 客户端 2.4.1（允许版本 2.4.1 / 2.3.0），开考前完成自测。' },
]

export const LANDING_RULES = [
  '本场考试为双机位录制：电脑摄像头与手机摄像头需全程开启，请按要求摆放，不要遮挡或关闭。',
  '考试期间禁止使用即时通讯、远程控制、虚拟机、分屏器等与考试无关的软件；客户端会持续检测并上报异常。',
  '请使用本人账号登录并独立完成考试；替考、作弊等违规行为将被取消考试资格并记录在案。',
  '考试过程中如遇断网、设备故障或身体不适，请立即联系监考老师，不要自行重启设备或离开座位。',
]

export const SELF_TEST_ITEMS: { icon: LucideIcon; label: string; detail: string }[] = [
  { icon: Video, label: '摄像头', detail: '画面清晰，可完整看到面部与桌面' },
  { icon: Mic, label: '麦克风', detail: '可正常拾音，无静音或明显杂音' },
  { icon: Wifi, label: '网络', detail: '连接稳定，下载速度 ≥ 10 Mbps' },
  { icon: Smartphone, label: '第二机位', detail: '手机可扫码，摄像头与麦克风正常' },
  { icon: Laptop, label: '客户端版本', detail: 'OMS 客户端 2.4.1（支持 2.4.1 / 2.3.0）' },
]

export const LANDING_FAQ = [
  {
    q: '提交登录申请后一直显示“待审核”怎么办？',
    a: '审核通常需要 1–2 分钟，请保持在座位上等待，不要重复扫码提交。如超过 5 分钟仍未通过，请举手示意或联系监考老师，由监考老师在实时监考中处理。',
  },
  {
    q: '摄像头黑屏、麦克风没有声音怎么办？',
    a: '先关闭可能占用摄像头的会议或直播软件，检查 Windows 隐私设置中是否允许 OMS 客户端使用摄像头与麦克风，然后重新打开客户端并在“考前自测”中检查。',
  },
  {
    q: '考试过程中网络中断或客户端掉线怎么办？',
    a: '保持座位不变，重新连接网络并打开 OMS 客户端，客户端会自动重连；不要在未告知监考老师的情况下重启电脑或更换设备。2 分钟内未恢复请立即联系监考老师。',
  },
  {
    q: '微信扫码失败或提示不是本场考试码怎么办？',
    a: '请确认扫描的是本页面或考场张贴处展示的考试码（本场：OMSC-20261229），刷新页面后重试；仍未解决请向监考老师出示页面并请求协助。',
  },
]

export const DOWNLOAD_INFO = {
  version: '2.4.1',
  allowed: '2.4.1 / 2.3.0',
  os: 'Windows 10 / 11（64 位）',
  size: '约 86 MB',
  notes: [
    '下载完成后运行安装包，按提示完成安装；安装过程中请允许摄像头、麦克风与屏幕录制权限。',
    '安装完成后打开 OMS 客户端，并在本页“考前自测”中检查摄像头、麦克风与网络。',
    '如电脑已安装旧版本，请先退出客户端再覆盖安装；考试期间请勿升级、重装或更换电脑。',
    '第二机位请使用已安装微信的智能手机，保持电量充足并固定在侧后方支架上。',
  ],
}

export function landingExamTimeLabel(): string {
  return `${EXAM.dateLabel}${EXAM.timeRange.replace(/\s*–\s*/g, '–')} · ${EXAM.timezone}`
}

export function landingExamRoomsLabel(): string {
  return ROOMS.map(room => room.locationName).join(' / ')
}

export interface LandingStatus {
  label: string
  compact: string
  hint: string
  tone: 'warning' | 'success' | 'neutral'
}

export function getLandingStatus(stage: Stage): LandingStatus {
  const meta = STAGE_META[stage]
  if (stage === 'prep') {
    return {
      label: `未开始 · 距开考 ${meta.countdownLabel}`,
      compact: '未开始',
      hint: '请提前完成客户端安装与自测，18:30 起可进入题目集。',
      tone: 'warning',
    }
  }
  if (stage === 'live') {
    return {
      label: `考试进行中 · 剩余 ${meta.countdownLabel}`,
      compact: '进行中',
      hint: '如遇登录或设备问题，请立即联系监考老师 / 举手示意。',
      tone: 'success',
    }
  }
  return {
    label: '考试已结束',
    compact: '已结束',
    hint: '登录入口已关闭；如需帮助请联系监考老师。',
    tone: 'neutral',
  }
}

function statusPillClass(tone: LandingStatus['tone']): string {
  if (tone === 'warning') return 'border-amber-border bg-amber-soft text-amber-ink'
  if (tone === 'success') return 'border-success-border bg-success-soft text-success'
  return 'border-line bg-surface-2 text-ink-2'
}

export function StagePill({ stage, compact = false }: { stage: Stage; compact?: boolean }) {
  const status = getLandingStatus(stage)
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none', statusPillClass(status.tone))}>
      {status.tone === 'success' ? (
        <span className="live-dot" />
      ) : status.tone === 'warning' ? (
        <span className="h-1.5 w-1.5 flex-none rounded-full bg-[var(--amber)]" />
      ) : (
        <span className="h-1.5 w-1.5 flex-none rounded-full bg-ink-3" />
      )}
      {compact ? status.compact : status.label}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Clipboard                                                           */
/* ------------------------------------------------------------------ */

export async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fall through to execCommand fallback
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

/* ------------------------------------------------------------------ */
/* Small components                                                    */
/* ------------------------------------------------------------------ */

export function LandingTopBar({ stage, onOpenHelp }: { stage: Stage; onOpenHelp: () => void }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex w-full max-w-[1080px] items-center justify-between gap-3 px-4 py-3 md:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-[11px] bg-sidebar text-sidebar-accent" aria-hidden="true">
            <ScanEye size={20} strokeWidth={2.1} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[14px] font-semibold tracking-[0.01em] text-ink">OMS 在线监考</span>
              <span className="rounded-full border border-line bg-surface-2 px-2 py-0.5 text-[10px] font-medium leading-none text-ink-2">考生入口</span>
            </div>
            <div className="mt-1 hidden text-[10px] tracking-[0.08em] text-ink-3 sm:block">单场考试 · 考生端</div>
          </div>
        </div>
        <div className="flex flex-none items-center gap-2">
          <StagePill stage={stage} compact />
          <Button variant="secondary" size="sm" icon={HelpCircle} onClick={onOpenHelp}>帮助</Button>
        </div>
      </div>
    </header>
  )
}

export function CopyField({
  label,
  value,
  emphasis = false,
}: {
  label: string
  value: string
  emphasis?: boolean
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const handleCopy = async () => {
    const ok = await writeClipboard(value)
    setState(ok ? 'copied' : 'failed')
    window.setTimeout(() => setState('idle'), 1800)
  }
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="text-[11px] text-ink-3">{label}</div>
        <div className={cn('mono mt-0.5 break-all text-ink', emphasis ? 'text-[17px] font-semibold tracking-[0.02em]' : 'text-[14px] font-semibold')}>
          {value}
        </div>
      </div>
      <Button
        variant="secondary"
        size="xs"
        icon={state === 'copied' ? Check : undefined}
        onClick={handleCopy}
        aria-label={state === 'copied' ? `${label}已复制` : state === 'failed' ? `${label}复制失败` : `复制${label}`}
        className="flex-none"
      >
        {state === 'copied' ? '已复制' : state === 'failed' ? '复制失败' : '复制'}
      </Button>
    </div>
  )
}

export function StepShell({
  index,
  state,
  title,
  status,
  last = false,
  children,
}: {
  index: number
  state: 'done' | 'pending' | 'closed'
  title: string
  status: React.ReactNode
  last?: boolean
  children: React.ReactNode
}) {
  const markerClass = state === 'done'
    ? 'border-success-border bg-success-soft text-success'
    : state === 'pending'
      ? 'border-[var(--seat-normal-border)] bg-brand-soft text-brand-ink'
      : 'border-line bg-surface-3 text-ink-3'
  return (
    <li className="flex gap-3 sm:gap-4">
      <div className="flex flex-none flex-col items-center">
        <span
          className={cn('mt-3 inline-flex h-7 w-7 items-center justify-center rounded-full border text-[12px] font-semibold sm:mt-4', markerClass)}
          aria-hidden="true"
        >
          {state === 'done' ? <Check size={14} strokeWidth={2.4} /> : state === 'closed' ? <Lock size={12} /> : index}
        </span>
        {!last ? <span className="mt-1.5 w-px flex-1 bg-line" aria-hidden="true" /> : null}
      </div>
      <div className="card mb-3 min-w-0 flex-1 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
          <h3 className="text-[14px] font-semibold leading-snug tracking-[-0.01em] text-ink">
            <span className="sr-only">第 {index} 步：</span>
            {title}
          </h3>
          {status}
        </div>
        <div className="mt-2">{children}</div>
      </div>
    </li>
  )
}

export function ChecklistCard() {
  return (
    <section className="card p-5" aria-labelledby="landing-checklist-title">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="landing-checklist-title" className="section-heading">考前准备清单</h2>
          <p className="card-desc">开考前请逐项确认；建议在 18:30 前完成。</p>
        </div>
        <Badge tone="neutral" icon={ClipboardList}>5 项</Badge>
      </div>
      <ul className="mt-4 space-y-3">
        {LANDING_CHECKLIST.map(item => {
          const Icon = item.icon
          return (
            <li key={item.title} className="flex gap-3">
              <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px] border border-line bg-surface-2 text-ink-2">
                <Icon size={15} strokeWidth={1.9} />
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-ink">{item.title}</div>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-2">{item.text}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function NoticeCard() {
  return (
    <section className="card p-5" aria-labelledby="landing-notice-title">
      <h2 id="landing-notice-title" className="section-heading">考试安排与须知</h2>
      <p className="card-desc">时间均为北京时间（UTC+8），24 小时制；具体安排以监考老师通知为准。</p>
      <ol className="mt-3">
        {LANDING_SCHEDULE.map(item => (
          <li key={item.time} className="flex gap-3 border-b border-line py-2 last:border-b-0">
            <span className="mono w-11 flex-none pt-0.5 text-[12px] font-semibold text-ink">{item.time}</span>
            <div className="min-w-0">
              <span className="text-[12.5px] font-medium text-ink">{item.label}</span>
              <span className="ml-1.5 text-[11px] text-ink-3">{item.desc}</span>
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3.5">
        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
          <ShieldCheck size={14} className="flex-none text-brand" />
          考试纪律
        </div>
        <ul className="mt-2 space-y-1.5">
          {LANDING_RULES.map(rule => (
            <li key={rule} className="flex gap-2 text-[11.5px] leading-relaxed text-ink-2">
              <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-ink-3" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
        本场考试：{EXAM.problemSet} · 所属：{EXAM.examGroup}。以上为原型演示内容，正式考试以准考证与监考老师通知为准。
      </p>
    </section>
  )
}

export function HelpCard({
  onOpenHelp,
  onOpenSelfTest,
}: {
  onOpenHelp: () => void
  onOpenSelfTest: () => void
}) {
  return (
    <section className="card p-5" aria-labelledby="landing-help-title">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="landing-help-title" className="section-heading">遇到问题？</h2>
          <p className="card-desc">登录、设备或网络异常时，请立即联系监考老师，不要自行离开座位。</p>
        </div>
        <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-brand-soft text-brand-ink" aria-hidden="true">
          <LifeBuoy size={16} strokeWidth={1.9} />
        </span>
      </div>

      <div className="mt-3.5 space-y-2 rounded-xl border border-line bg-surface-2 p-3.5 text-[12px]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <Headphones size={14} className="flex-none text-brand" />
          <span className="text-ink-2">监考老师</span>
          <span className="ml-auto text-right font-medium text-ink">{LANDING_CONTACT.teacher}</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <PhoneCall size={14} className="flex-none text-brand" />
          <span className="text-ink-2">电话（演示）</span>
          <span className="mono ml-auto text-right font-medium text-ink">{LANDING_CONTACT.phone}</span>
        </div>
        <div className="flex items-start gap-2">
          <MessageCircle size={14} className="mt-0.5 flex-none text-brand" />
          <span className="flex-none text-ink-2">企业微信（演示）</span>
          <span className="ml-auto text-right font-medium leading-relaxed text-ink">{LANDING_CONTACT.wecom}</span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" icon={PhoneCall} onClick={onOpenHelp}>联系监考老师</Button>
        <Button variant="secondary" size="sm" icon={Monitor} onClick={onOpenSelfTest}>查看自测结果</Button>
      </div>
      <p className="mt-2.5 text-[11px] leading-relaxed text-ink-3">
        以上为演示联系方式，不会真实拨号或发送消息；常见故障排查可在“联系监考老师”中查看。
      </p>
    </section>
  )
}
