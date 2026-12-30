import React, { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock,
  Download,
  LayoutGrid,
  ListChecks,
  Map,
  MonitorCog,
  PhoneCall,
  Plus,
  RefreshCw,
  Send,
  Settings2,
  UserPlus,
  UserRoundCheck,
  Users,
  WifiOff,
  X,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import {
  DEFAULT_CHECK_IN,
  EXAM,
  getRoomStats,
  ROOMS,
  STAGE_META,
  SUPERVISORS,
  type Role,
  type RoomId,
  type Stage,
  type Supervisor,
} from '@/lib/data'
import {
  Avatar,
  Badge,
  Banner,
  Button,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  ProgressBar,
  Switch,
  Tabs,
  cn,
} from '@/components/ui'

type DashboardMode = 'examinees' | 'supervisors' | 'location-configs'

const DASH_TABS = [
  { value: 'examinees' as const, label: '考生状态', icon: LayoutGrid },
  { value: 'supervisors' as const, label: '监考员', icon: UserRoundCheck },
  { value: 'location-configs' as const, label: '考场设置', icon: MonitorCog },
]

function DashboardTabs({ mode }: { mode: DashboardMode }) {
  const { navigate } = useApp()
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
      <Tabs
        items={DASH_TABS}
        value={mode}
        onChange={value => navigate(value === 'examinees' ? '/dashboard' : `/dashboard/${value}`)}
      />
      <div className="hidden items-center gap-1.5 text-[11px] text-ink-3 md:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-success" />
        自动刷新 · 每 10 秒
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Notify modal (shared scope-aware notification, replaces two unclear  */
/* entry points on the old dashboard)                                  */
/* ------------------------------------------------------------------ */
const NOTIFY_TEMPLATES = [
  '开考前禁止触碰键盘鼠标！',
  '请正对电脑摄像头，保持人脸清晰',
  '考试结束前 10 分钟，请检查答题是否已保存',
]

function NotifyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { examinees, stage, pushToast } = useApp()
  const [scope, setScope] = useState<'all' | RoomId>('all')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const recipients = scope === 'all' ? examinees : examinees.filter(row => row.roomId === scope)

  useEffect(() => {
    if (open) {
      setContent('')
      setError('')
      setScope('all')
    }
  }, [open])

  const submit = () => {
    if (!content.trim()) {
      setError('请填写通知内容')
      return
    }
    pushToast({
      title: '通知已发送',
      description: `已向${scope === 'all' ? '全部' : scope === 'r1' ? '第一' : '第二'}考场 ${recipients.length} 名考生发送通知（原型演示）。`,
      tone: 'success',
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="通知考生"
      description="统一选择通知范围并确认接收人数；发送后将出现在考生客户端弹窗中。"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" icon={Send} onClick={submit}>发送通知</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div>
          <div className="label">通知范围</div>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              { value: 'all' as const, label: '全部考生', count: examinees.length },
              { value: 'r1' as const, label: '第一考场', count: examinees.filter(row => row.roomId === 'r1').length },
              { value: 'r2' as const, label: '第二考场', count: examinees.filter(row => row.roomId === 'r2').length },
            ].map(item => {
              const active = scope === item.value
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setScope(item.value)}
                  aria-pressed={active}
                  className={cn(
                    'rounded-xl border px-3 py-2.5 text-left transition-colors',
                    active ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:bg-surface-2',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn('text-xs font-medium', active ? 'text-brand-ink' : 'text-ink')}>{item.label}</span>
                    {active ? <Check size={14} className="text-brand" /> : null}
                  </div>
                  <div className="num mt-1 text-[11px] text-ink-2">{item.count} 人接收</div>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="notify-content" className="label !mb-0">通知内容</label>
            <span className="text-[11px] text-ink-3">{content.length} / 200</span>
          </div>
          <textarea
            id="notify-content"
            data-autofocus
            className="textarea"
            maxLength={200}
            placeholder="请输入要展示在考生客户端上的通知内容…"
            value={content}
            onChange={event => { setContent(event.target.value); setError('') }}
          />
          {error ? <div className="mt-1.5 text-xs text-danger">{error}</div> : null}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {NOTIFY_TEMPLATES.map(template => (
              <button
                key={template}
                type="button"
                onClick={() => { setContent(template); setError('') }}
                className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink"
              >
                {template}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[11px] leading-relaxed text-ink-2">
          <span className="font-medium text-ink">发送前确认：</span>
          将向{scope === 'all' ? '全部' : scope === 'r1' ? '第一' : '第二'}考场 <strong className="text-ink">{recipients.length}</strong> 名考生发送。
          {stage === 'prep' ? ' 考生在客户端启动并进入考试后可看到该通知。' : ' 通知会立即显示在在线考生的客户端弹窗中。'}
        </div>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Examinees overview mode                                             */
/* ------------------------------------------------------------------ */
function ExamineesMode() {
  const { examinees, summary, queue, stage, role, navigate, pushToast } = useApp()
  const meta = STAGE_META[stage]
  const [updatedAt, setUpdatedAt] = useState(`${meta.nowTime}:32`)
  const [notifyOpen, setNotifyOpen] = useState(false)
  const canManage = role === 'admin' || role === 'owner'
  const prep = stage === 'prep'
  const live = stage === 'live'
  const ended = stage === 'ended'

  const roomStats = useMemo(() => ROOMS.map(room => {
    const rows = examinees.filter(row => row.roomId === room.id)
    const base = getRoomStats(examinees).find(item => item.room.id === room.id)?.summary
    const pending = queue.filter(item => item.roomId === room.id).length
    const offline = rows.filter(row => row.loginStatus === '已登录' && !row.online && !row.ended && row.eligibility === '正常').length
    const endedCount = rows.filter(row => row.ended && row.eligibility !== '已禁用').length
    const banned = rows.filter(row => row.eligibility === '已禁用').length
    const assigned = rows.filter(row => row.seat !== null).length
    const loggedIn = base?.loggedIn ?? 0
    return { room, rows, base, pending, offline, endedCount, banned, assigned, loggedIn }
  }), [examinees, queue])

  const unassigned = examinees.filter(row => row.seat === null).length
  const offline = summary.offline
  const refresh = () => {
    const stamp = `${meta.nowTime}:32`
    setUpdatedAt(stamp)
    pushToast({ title: '考情数据已刷新', description: `更新于 ${stamp}（原型演示）。`, tone: 'success' })
  }

  const livePendingLogin = queue.filter(item => item.kind === 'login').length
  const livePendingCall = queue.filter(item => item.kind === 'call').length
  const livePendingAlert = queue.filter(item => item.kind === 'alert').length

  const openRoom = (roomId: RoomId) => {
    const rep = examinees.find(row => row.roomId === roomId && row.seat !== null)?.id || 'e01'
    navigate(`/invigilation?seat=${rep}`)
  }

  return (
    <>
      <PageHeader
        eyebrow="考试现场"
        title="考情看板"
        description="按「出勤 / 需要关注 / 收尾」查看全场考情，数据每 10 秒自动刷新；进入实时监考可处置具体考生。"
        actions={(
          <>
            <div className="flex items-center gap-1.5 rounded-[10px] border border-line bg-surface px-2.5 text-[11px] text-ink-3">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              更新于 {updatedAt}
              <button type="button" onClick={refresh} className="icon-btn h-7 w-7" aria-label="刷新数据" title="刷新数据"><RefreshCw size={13} /></button>
            </div>
            {canManage && stage !== 'ended' && (
              <Button variant="secondary" icon={Bell} onClick={() => setNotifyOpen(true)}>通知考生</Button>
            )}
            <Button variant="primary" icon={MonitorPlayIcon} onClick={() => navigate('/invigilation')}>
              {live ? '进入实时监考' : prep ? '查看实时监考' : '查看归档现场'}
            </Button>
          </>
        )}
      />
      <DashboardTabs mode="examinees" />

      {!live && (
        <Banner
          className="mb-5"
          tone={prep ? 'info' : 'neutral'}
          title={prep ? (unassigned > 0 ? `考试尚未开始 · ${unassigned} 名考生待排座` : '考试尚未开始 · 准备情况正常') : '考试已结束 · 以下为归档数据'}
          action={prep ? <Button variant="secondary" size="sm" onClick={() => navigate('/manage')}>考场与座位</Button> : <Button variant="secondary" size="sm" onClick={() => navigate('/records')}>查看监考动态</Button>}
        >
          {prep ? '开考后此处将实时展示出勤、待处理与收尾数据。当前可先确认座位、监考员与客户端准备情况。' : '现场画面与监考记录已归档，可继续核对动态、导出与账单。'}
        </Banner>
      )}

      {role === 'supervisor' && (
        <Banner className="mb-5" tone="info" title="监考员视角">
          可查看考情与处理现场事项；通知考生、考务编排和配置修改由考试负责人或管理员操作。
        </Banner>
      )}

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        {prep ? (
          <>
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><Users size={15} className="text-brand" /> 考生与座位</div>
                <Badge tone={unassigned > 0 ? 'warning' : 'success'} dot>{unassigned > 0 ? '待处理' : '就绪'}</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.total}</div><div className="mt-1.5 text-[11px] text-ink-3">应到</div></div>
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.total - unassigned}</div><div className="mt-1.5 text-[11px] text-ink-3">已排座</div></div>
                <div><div className={cn('num text-[28px] font-semibold leading-none', unassigned > 0 ? 'text-amber-ink' : 'text-ink')}>{unassigned}</div><div className="mt-1.5 text-[11px] text-ink-3">未分配</div></div>
              </div>
              <div className="mt-4"><ProgressBar value={summary.total - unassigned} max={summary.total} tone={unassigned > 0 ? 'warning' : 'brand'} /></div>
              <button type="button" onClick={() => navigate('/manage')} className="link mt-3 text-xs">去排座 <ArrowRight size={13} /></button>
            </section>
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><UserRoundCheck size={15} className="text-brand" /> 考场与监考</div>
                <Badge tone="brand" dot>2 个考场</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div><div className="num text-[28px] font-semibold leading-none text-ink">2</div><div className="mt-1.5 text-[11px] text-ink-3">考场</div></div>
                <div><div className="num text-[28px] font-semibold leading-none text-ink">4</div><div className="mt-1.5 text-[11px] text-ink-3">监考员</div></div>
                <div><div className={cn('num text-[28px] font-semibold leading-none', unassigned > 0 ? 'text-amber-ink' : 'text-ink')}>{unassigned}</div><div className="mt-1.5 text-[11px] text-ink-3">客户端待绑定</div></div>
              </div>
              <div className="mt-4 flex items-center gap-2 text-[11px] text-ink-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber" /> 签到开放时间：考试开始前 30 分钟（18:30）
              </div>
              <button type="button" onClick={() => navigate('/dashboard/supervisors')} className="link mt-3 text-xs">查看监考员 <ArrowRight size={13} /></button>
            </section>
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><Clock size={15} className="text-brand" /> 当前状态</div>
                <Badge tone="warning" dot>准备中</Badge>
              </div>
              <div className="mt-4 flex items-end gap-2">
                <div className="num font-mono text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink">{meta.countdownLabel}</div>
                <div className="pb-0.5 text-[11px] text-ink-3">距监考开始</div>
              </div>
              <div className="mt-4 space-y-1.5 text-[11px] text-ink-2">
                <div className="flex items-center justify-between"><span>题目集开放</span><span className="num text-ink">18:30</span></div>
                <div className="flex items-center justify-between"><span>监考开始</span><span className="num text-ink">19:00</span></div>
              </div>
              <button type="button" onClick={() => navigate('/overview')} className="link mt-3 text-xs">查看准备检查 <ArrowRight size={13} /></button>
            </section>
          </>
        ) : live ? (
          <>
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><Users size={15} className="text-brand" /> 出勤</div>
                <Badge tone="success" dot>进行中</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.total}</div><div className="mt-1.5 text-[11px] text-ink-3">应到</div></div>
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.loggedIn}</div><div className="mt-1.5 text-[11px] text-ink-3">已登录</div></div>
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.notLoggedIn}</div><div className="mt-1.5 text-[11px] text-ink-3">未登录</div></div>
              </div>
              <div className="mt-4"><ProgressBar value={summary.loggedIn} max={summary.total} /></div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-ink-3"><span>登录率 {Math.round((summary.loggedIn / Math.max(summary.total, 1)) * 100)}%</span><span>在线 {examinees.filter(row => row.online && row.loginStatus === '已登录').length} 人</span></div>
            </section>
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-ink"><CircleAlert size={15} className="text-amber" /> 需要关注</div>
                <Badge tone={queue.length + offline > 0 ? 'warning' : 'neutral'} dot>{queue.length + offline} 项需关注</Badge>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {[
                  { label: '登录申请', value: livePendingLogin, to: '/invigilation?seat=e06', tone: 'text-amber-ink' },
                  { label: '呼叫', value: livePendingCall, to: '/invigilation?seat=e02', tone: 'text-amber-ink' },
                  { label: '离线', value: offline, to: '/invigilation?seat=e05', tone: 'text-ink' },
                  { label: '报警', value: livePendingAlert, to: '/invigilation?seat=e03', tone: 'text-danger' },
                ].map(item => (
                  <button key={item.label} type="button" onClick={() => navigate(item.to)} className="group text-left">
                    <div className={cn('num text-[28px] font-semibold leading-none transition-colors group-hover:text-brand', item.tone)}>{item.value}</div>
                    <div className="mt-1.5 text-[11px] text-ink-3">{item.label}</div>
                  </button>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Button variant="amber-soft" size="sm" icon={MonitorPlayIcon} onClick={() => navigate('/invigilation')}>进入实时监考</Button>
                <span className="text-[11px] text-ink-3">优先审核登录申请与报警</span>
              </div>
            </section>
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><ListChecks size={15} className="text-brand" /> 收尾</div>
                <Badge tone="neutral">考试结束前</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.ended}</div><div className="mt-1.5 text-[11px] text-ink-3">已结束</div></div>
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.banned}</div><div className="mt-1.5 text-[11px] text-ink-3">已禁用</div></div>
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.answersSubmitted}</div><div className="mt-1.5 text-[11px] text-ink-3">已交卷</div></div>
              </div>
              <div className="mt-4 text-[11px] leading-relaxed text-ink-2">距考试结束 <span className="num font-medium text-ink">{meta.countdownLabel}</span>；结束后请核对监考动态、导出记录与账单。</div>
              <div className="mt-3 flex items-center gap-3">
                <button type="button" onClick={() => navigate('/records')} className="link text-xs">监考动态</button>
                <button type="button" onClick={() => navigate('/exports')} className="link text-xs">导出</button>
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><CheckCircle2 size={15} className="text-brand" /> 考试结果</div>
                <Badge tone="neutral" dot>已归档</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.total}</div><div className="mt-1.5 text-[11px] text-ink-3">应到</div></div>
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.ended}</div><div className="mt-1.5 text-[11px] text-ink-3">已结束</div></div>
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.banned}</div><div className="mt-1.5 text-[11px] text-ink-3">已禁用</div></div>
              </div>
              <div className="mt-4"><ProgressBar value={summary.ended} max={summary.total} /></div>
              <div className="mt-2 text-[11px] text-ink-3">提前交卷 {examinees.filter(row => row.endedReason === '提前交卷').length} · 缺考 {examinees.filter(row => row.endedReason === '缺考').length}</div>
            </section>
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><ListChecks size={15} className="text-brand" /> 答题结果</div>
                <Badge tone="neutral">已交卷 {summary.answersSubmitted}</Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.avgScore}</div><div className="mt-1.5 text-[11px] text-ink-3">平均得分</div></div>
                <div><div className="num text-[28px] font-semibold leading-none text-ink">{summary.answersSubmitted}</div><div className="mt-1.5 text-[11px] text-ink-3">已交卷</div></div>
              </div>
              <button type="button" onClick={() => navigate('/invigilation/answer-info')} className="link mt-4 text-xs">查看答题情况 <ArrowRight size={13} /></button>
            </section>
            <section className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><Download size={15} className="text-brand" /> 收尾状态</div>
                <Badge tone="success" dot>可导出</Badge>
              </div>
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between"><span className="text-ink-2">监考动态</span><span className="text-ink">共 {summary.total > 0 ? '15' : '0'} 条 · 0 条待处理</span></div>
                <div className="flex items-center justify-between"><span className="text-ink-2">导出任务</span><span className="text-ink">3 个已完成</span></div>
                <div className="flex items-center justify-between"><span className="text-ink-2">账单</span><span className="text-ink">已出账</span></div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <button type="button" onClick={() => navigate('/exports')} className="link text-xs">去导出</button>
                <button type="button" onClick={() => navigate('/bills')} className="link text-xs">核对账单</button>
              </div>
            </section>
          </>
        )}
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-4">
          <div>
            <h2 className="section-heading">考场列表</h2>
            <p className="card-desc mt-1">
              {prep ? '点击考场查看座位与客户端准备情况。' : live ? '点击考场或“进入实时监考”直接处理对应考生。' : '点击考场查看归档记录或回放。'}
            </p>
          </div>
          {live && <span className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-ink-3"><span className="live-dot" /> 实时更新中</span>}
        </div>

        {/* Desktop table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="table table-compact">
            <thead>
              <tr>
                <th>考场</th>
                <th className="text-center">应到</th>
                {prep ? (
                  <>
                    <th className="text-center">已排座</th>
                    <th className="text-center">待分配</th>
                    <th className="text-center">监考员</th>
                    <th className="text-center">客户端绑定</th>
                  </>
                ) : live ? (
                  <>
                    <th className="text-center">已登录</th>
                    <th className="text-center">未登录</th>
                    <th className="text-center">待处理</th>
                    <th className="text-center">离线</th>
                    <th className="text-center">已结束</th>
                    <th className="text-center">已禁用</th>
                  </>
                ) : (
                  <>
                    <th className="text-center">已结束</th>
                    <th className="text-center">已禁用</th>
                    <th className="text-center">缺考</th>
                    <th className="text-center">提前交卷</th>
                    <th className="text-center">平均分</th>
                  </>
                )}
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {roomStats.map(stat => {
                const { room, rows, base, pending, offline: roomOffline, endedCount, banned, assigned, loggedIn } = stat
                return (
                  <tr key={room.id}>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[9px] bg-surface-2 text-ink-2"><Map size={15} /></span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-ink">{room.name}</div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-3">{room.locationName} · {room.mode}</div>
                        </div>
                      </div>
                    </td>
                    <td className="num text-center font-medium">{prep ? room.capacity : rows.length}</td>
                    {prep ? (
                      <>
                        <td className="num text-center">{assigned}<span className="text-ink-3"> / {room.capacity}</span></td>
                        <td className="num text-center">{room.capacity - assigned}</td>
                        <td className="text-center text-xs text-ink-2">{room.id === 'r1' ? '3 人' : '2 人'}</td>
                        <td className="text-center"><Badge tone={assigned < room.capacity ? 'warning' : 'success'}>{assigned < room.capacity ? `${room.capacity - assigned} 个待绑定` : '已绑定'}</Badge></td>
                      </>
                    ) : live ? (
                      <>
                        <td className="num text-center">{loggedIn}</td>
                        <td className="num text-center">{rows.filter(row => row.loginStatus === '未登录').length}</td>
                        <td className="text-center">
                          {pending > 0 ? <Badge tone="warning">{pending}</Badge> : <span className="text-ink-3">0</span>}
                        </td>
                        <td className="num text-center">{roomOffline}</td>
                        <td className="num text-center">{endedCount}</td>
                        <td className="num text-center">{banned}</td>
                      </>
                    ) : (
                      <>
                        <td className="num text-center">{endedCount}</td>
                        <td className="num text-center">{banned}</td>
                        <td className="num text-center">{rows.filter(row => row.endedReason === '缺考').length}</td>
                        <td className="num text-center">{rows.filter(row => row.endedReason === '提前交卷').length}</td>
                        <td className="num text-center">{rows.filter(row => row.answerState !== '未开考' && row.score > 0).length ? Math.round(rows.filter(row => row.score > 0).reduce((sum, row) => sum + row.score, 0) / rows.filter(row => row.score > 0).length) : '-'}</td>
                      </>
                    )}
                    <td className="text-right">
                      {prep ? (
                        <Button variant="secondary" size="sm" onClick={() => navigate('/manage')}>查看座位</Button>
                      ) : (
                        <Button variant={live ? 'primary' : 'secondary'} size="sm" onClick={() => openRoom(room.id)}>
                          {live ? '进入实时监考' : '查看归档'}
                        </Button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="space-y-3 p-4 md:hidden">
          {roomStats.map(stat => {
            const { room, rows, base, pending, offline: roomOffline, endedCount, banned, assigned, loggedIn } = stat
            return (
              <div key={room.id} className="rounded-xl border border-line p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[13px] font-semibold text-ink">{room.name}</div>
                    <div className="mt-0.5 text-[11px] text-ink-3">{room.locationName} · {room.mode}</div>
                  </div>
                  <Badge tone={prep ? 'warning' : live ? 'success' : 'neutral'} dot>{prep ? '待开考' : live ? '进行中' : '已结束'}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-surface-2 p-2.5 text-center">
                  <div><div className="num text-lg font-semibold text-ink">{prep ? room.capacity : rows.length}</div><div className="text-[10px] text-ink-3">应到</div></div>
                  {prep ? (
                    <>
                      <div><div className="num text-lg font-semibold text-ink">{assigned}</div><div className="text-[10px] text-ink-3">已排座</div></div>
                      <div><div className={cn('num text-lg font-semibold', room.capacity - assigned > 0 ? 'text-amber-ink' : 'text-ink')}>{room.capacity - assigned}</div><div className="text-[10px] text-ink-3">待分配</div></div>
                    </>
                  ) : live ? (
                    <>
                      <div><div className="num text-lg font-semibold text-ink">{loggedIn}</div><div className="text-[10px] text-ink-3">已登录</div></div>
                      <div><div className={cn('num text-lg font-semibold', pending > 0 ? 'text-amber-ink' : 'text-ink')}>{pending}</div><div className="text-[10px] text-ink-3">待处理</div></div>
                    </>
                  ) : (
                    <>
                      <div><div className="num text-lg font-semibold text-ink">{endedCount}</div><div className="text-[10px] text-ink-3">已结束</div></div>
                      <div><div className="num text-lg font-semibold text-ink">{banned}</div><div className="text-[10px] text-ink-3">已禁用</div></div>
                    </>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-ink-3">{prep ? `监考员 ${room.id === 'r1' ? 3 : 2} 人` : live ? `离线 ${roomOffline} · 已结束 ${endedCount}` : `缺考 ${rows.filter(row => row.endedReason === '缺考').length} · 提前交卷 ${rows.filter(row => row.endedReason === '提前交卷').length}`}</span>
                  <Button variant={live ? 'primary' : 'secondary'} size="sm" onClick={() => (prep ? navigate('/manage') : openRoom(room.id))}>{prep ? '查看座位' : live ? '进入监考' : '查看归档'}</Button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {canManage && stage !== 'ended' && <NotifyModal open={notifyOpen} onClose={() => setNotifyOpen(false)} />}
    </>
  )
}

function MonitorPlayIcon(props: React.ComponentProps<typeof Map>) {
  return <svg xmlns="http://www.w3.org/2000/svg" width={props.size || 15} height={props.size || 15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /><path d="m10 8 5 3-5 3Z" /></svg>
}

/* ------------------------------------------------------------------ */
/* Supervisors mode                                                    */
/* ------------------------------------------------------------------ */
const EXTRA_TEACHERS = ['钱明', '孙晓', '吴桐', '郑凯']

function SupervisorsMode() {
  const { stage, role, pushToast } = useApp()
  const meta = STAGE_META[stage]
  const editable = (role === 'admin' || role === 'owner') && stage !== 'ended'
  const [supervisors, setSupervisors] = useState<Supervisor[]>(SUPERVISORS)
  const [checkIn, setCheckIn] = useState(DEFAULT_CHECK_IN)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [draftEnable, setDraftEnable] = useState(true)
  const [draftMinutes, setDraftMinutes] = useState(30)
  const [addOpen, setAddOpen] = useState(false)
  const [addRoom, setAddRoom] = useState<RoomId | 'all'>('r1')
  const [selectedTeachers, setSelectedTeachers] = useState<string[]>([])
  const [addRole, setAddRole] = useState<'主监考' | '监考员'>('监考员')
  const [removeTarget, setRemoveTarget] = useState<Supervisor | null>(null)

  const openSettings = () => {
    setDraftEnable(checkIn.enable)
    setDraftMinutes(checkIn.beforeMinutes)
    setSettingsOpen(true)
  }
  const saveSettings = () => {
    const minutes = Number(draftMinutes)
    if (draftEnable && (!Number.isFinite(minutes) || minutes < 5 || minutes > 120)) {
      pushToast({ title: '请输入 5–120 之间的分钟数', tone: 'warning' })
      return
    }
    setCheckIn({ enable: draftEnable, beforeMinutes: draftEnable ? Math.round(minutes) : checkIn.beforeMinutes })
    setSettingsOpen(false)
    pushToast({ title: '签到设置已保存', description: draftEnable ? `签到将在考试开始前 ${Math.round(minutes)} 分钟开放。` : '本场考试已关闭签到。', tone: 'success' })
  }
  const openAdd = (room: RoomId) => {
    setAddRoom(room)
    setSelectedTeachers([])
    setAddRole('监考员')
    setAddOpen(true)
  }
  const confirmAdd = () => {
    if (selectedTeachers.length === 0) {
      pushToast({ title: '请至少选择 1 名教师', tone: 'warning' })
      return
    }
    const next: Supervisor[] = selectedTeachers.map((name, index) => ({
      id: `s-${Date.now()}-${index}`,
      name,
      role: addRole,
      rooms: addRoom === 'all' ? ['r1', 'r2'] : [addRoom],
      phone: '138****' + String(1000 + Math.floor(Math.random() * 8999)),
      checkedIn: false,
    }))
    setSupervisors(prev => [...prev, ...next])
    setAddOpen(false)
    pushToast({ title: `已添加 ${next.length} 名监考员`, description: addRoom === 'all' ? '已分配到两个考场。' : `已分配到${addRoom === 'r1' ? '第一' : '第二'}考场。`, tone: 'success' })
  }
  const removeSupervisor = () => {
    if (!removeTarget) return
    const target = removeTarget
    setSupervisors(prev => prev.filter(item => item.id !== target.id))
    setRemoveTarget(null)
    pushToast({ title: `已移除监考员 ${target.name}`, description: '可继续添加或重新分配。', tone: 'default' })
  }
  const checkInState = (supervisor: Supervisor) => {
    if (!checkIn.enable) return { label: '签到未启用', tone: 'neutral' as const, icon: X }
    if (stage === 'prep') return { label: '签到未开始', tone: 'neutral' as const, icon: Clock }
    if (stage === 'ended') return { label: supervisor.checkedIn ? '已签到' : '未签到', tone: supervisor.checkedIn ? 'success' as const : 'warning' as const, icon: supervisor.checkedIn ? Check : AlertTriangle }
    return supervisor.checkedIn ? { label: '已签到', tone: 'success' as const, icon: Check } : { label: '未签到', tone: 'warning' as const, icon: AlertTriangle }
  }
  const roomSupervisors = (roomId: RoomId) => supervisors.filter(item => item.rooms.includes(roomId))
  const checkedCount = supervisors.filter(item => item.checkedIn).length

  return (
    <>
      <PageHeader
        eyebrow="考前准备"
        title="监考员"
        description="按考场指派主监考与监考员，并查看签到状态。主监考负责多个考场，普通监考员负责单一考场。"
        actions={editable ? (
          <>
            <Button variant="secondary" icon={Clock} onClick={openSettings}>签到设置</Button>
            <Button variant="secondary" icon={Download} onClick={() => pushToast({ title: '监考员名单已导出', description: '已生成 Excel 文件（原型演示）。', tone: 'success' })}>导出名单</Button>
            <Button variant="primary" icon={UserPlus} onClick={() => openAdd('r1')}>添加监考员</Button>
          </>
        ) : (
          <Badge tone="neutral" icon={Clock}>当前为只读视图</Badge>
        )}
      />
      <DashboardTabs mode="supervisors" />

      {role === 'supervisor' && (
        <Banner className="mb-5" tone="info" title="监考员视角">
          可查看本场监考安排；添加、移除监考员和签到设置由考试负责人或管理员操作。
        </Banner>
      )}

      {stage === 'prep' && (
        <Banner className="mb-5" tone="info" title="签到尚未开始">
          {checkIn.enable ? `签到将于 18:30 开放（考试开始前 ${checkIn.beforeMinutes} 分钟），持续至考试开始。` : '本场考试未启用签到；监考员无需签到即可进入现场。'}
        </Banner>
      )}
      {stage === 'live' && checkIn.enable && (
        <Banner className="mb-5" tone="success" title={`签到已开启 · ${checkedCount} / ${supervisors.length} 人已签到`}>
          如有监考员未签到，可在对应考场卡片中补签。
        </Banner>
      )}

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><UserRoundCheck size={15} className="text-brand" /> 监考员总数</div>
            <Badge tone="brand">2 个考场</Badge>
          </div>
          <div className="mt-4 flex items-end gap-2">
            <div className="num text-[30px] font-semibold leading-none text-ink">{supervisors.length}</div>
            <div className="pb-0.5 text-[11px] text-ink-3">名监考员</div>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <Badge tone="neutral">主监考 {supervisors.filter(item => item.role === '主监考').length}</Badge>
            <Badge tone="neutral">普通监考员 {supervisors.filter(item => item.role === '监考员').length}</Badge>
          </div>
        </section>
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><CheckCircle2 size={15} className="text-brand" /> 签到情况</div>
            <Badge tone={checkIn.enable ? (stage === 'prep' ? 'neutral' : 'success') : 'neutral'} dot>
              {!checkIn.enable ? '未启用' : stage === 'prep' ? '未开始' : stage === 'ended' ? '已截止' : '进行中'}
            </Badge>
          </div>
          <div className="mt-4 flex items-end gap-2">
            <div className="num text-[30px] font-semibold leading-none text-ink">{stage === 'prep' ? '—' : checkedCount}</div>
            <div className="pb-0.5 text-[11px] text-ink-3">{stage === 'prep' ? '签到尚未开始' : `/ ${supervisors.length} 人已签到`}</div>
          </div>
          <div className="mt-4 text-[11px] leading-relaxed text-ink-2">
            {checkIn.enable ? `签到窗口：考试开始前 ${checkIn.beforeMinutes} 分钟至考试开始。` : '签到未启用，所有监考员可直接进入现场。'}
          </div>
        </section>
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-2"><Map size={15} className="text-brand" /> 考场覆盖</div>
            <Badge tone="success" dot>已覆盖</Badge>
          </div>
          <div className="mt-4 space-y-2.5">
            {ROOMS.map(room => (
              <div key={room.id} className="flex items-center justify-between text-xs">
                <span className="text-ink-2">{room.name}</span>
                <span className="num text-ink">{roomSupervisors(room.id).length} 人</span>
              </div>
            ))}
          </div>
          <div className="mt-4 text-[11px] leading-relaxed text-ink-2">每个考场已至少指派 1 名监考员；主监考覆盖两个考场。</div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {ROOMS.map(room => {
          const roomSups = roomSupervisors(room.id)
          return (
            <section key={room.id} className="card overflow-hidden">
              <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="section-heading">{room.name}</h2>
                    <Badge tone="neutral">{room.mode}</Badge>
                  </div>
                  <div className="mt-1 text-[11px] text-ink-3">{room.locationName} · {roomSupervisors(room.id).length} 名监考员</div>
                </div>
                {editable ? (
                  <Button variant="secondary" size="sm" icon={Plus} onClick={() => openAdd(room.id)}>添加</Button>
                ) : null}
              </div>
              <div className="divide-y divide-line">
                {roomSups.map(supervisor => {
                  const state = checkInState(supervisor)
                  const StateIcon = state.icon
                  return (
                    <div key={supervisor.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                      <Avatar name={supervisor.name} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-medium text-ink">{supervisor.name}</span>
                          <Badge tone={supervisor.role === '主监考' ? 'brand' : 'neutral'}>{supervisor.role}</Badge>
                          {supervisor.rooms.length > 1 ? <span className="text-[10px] text-ink-3">覆盖 2 个考场</span> : null}
                        </div>
                        <div className="mt-0.5 text-[11px] text-ink-3">{supervisor.phone}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={state.tone}><StateIcon size={12} /> {state.label}</Badge>
                        {editable && supervisor.role !== '主监考' && stage === 'live' && checkIn.enable && !supervisor.checkedIn ? (
                          <Button
                            variant="secondary"
                            size="xs"
                            onClick={() => {
                              setSupervisors(prev => prev.map(item => item.id === supervisor.id ? { ...item, checkedIn: true } : item))
                              pushToast({ title: `已为 ${supervisor.name} 补签`, tone: 'success' })
                            }}
                          >
                            补签
                          </Button>
                        ) : null}
                        {editable && supervisor.role !== '主监考' ? (
                          <button
                            type="button"
                            aria-label={`移除监考员 ${supervisor.name}`}
                            title="移除监考员"
                            onClick={() => setRemoveTarget(supervisor)}
                            className="icon-btn h-7 w-7 hover:!bg-danger-soft hover:!text-danger"
                          >
                            <X size={14} />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
              {editable ? (
                <div className="border-t border-line bg-surface-2 px-5 py-2.5 text-[11px] text-ink-3">
                  移除监考员前会二次确认；考生与监考员的最终范围以保存后的考试安排为准。
                </div>
              ) : null}
            </section>
          )
        })}
      </div>

      <Modal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="监考员签到设置"
        description="签到仅用于提醒监考员按时到场，不影响考生入场。"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setSettingsOpen(false)}>取消</Button>
            <Button variant="primary" onClick={saveSettings}>保存设置</Button>
          </>
        )}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-line p-4">
            <Switch
              id="enable-check-in"
              checked={draftEnable}
              onChange={setDraftEnable}
              label="启用签到"
              description="启用后，监考员需在考试开始前完成签到；未签到会在看板中提示。"
            />
          </div>
          <Field label="签到开放时间" hint="建议设置为考试开始前 15–60 分钟；超出范围将无法保存。">
            <div className="flex items-center gap-2">
              <span className="text-xs text-ink-2">考试开始前</span>
              <input
                type="number"
                className="input w-24"
                min={5}
                max={120}
                disabled={!draftEnable}
                value={draftMinutes}
                onChange={event => setDraftMinutes(Number(event.target.value))}
                aria-label="签到提前分钟数"
              />
              <span className="text-xs text-ink-2">分钟</span>
            </div>
          </Field>
          <div className="rounded-lg bg-surface-2 px-3 py-2.5 text-[11px] leading-relaxed text-ink-2">
            当前模拟时间 {meta.nowLabel}。{stage === 'prep' ? '签到将在 18:30 自动开放。' : stage === 'live' ? '本场考试签到窗口已开放，修改设置将影响未签到提醒。' : '考试已结束，签到记录已归档。'}
          </div>
        </div>
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="添加监考员"
        description="从教师列表中选择并分配到考场；添加后可在卡片中查看签到状态。"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>取消</Button>
            <Button variant="primary" icon={Plus} onClick={confirmAdd}>添加 {selectedTeachers.length > 0 ? `${selectedTeachers.length} 人` : ''}</Button>
          </>
        )}
      >
        <div className="space-y-4">
          <Field label="分配考场">
            <select className="select" value={addRoom} onChange={event => setAddRoom(event.target.value as RoomId | 'all')}>
              <option value="r1">第一考场</option>
              <option value="r2">第二考场</option>
              <option value="all">两个考场（主监考）</option>
            </select>
          </Field>
          <Field label="监考角色">
            <div className="flex gap-2">
              {(['监考员', '主监考'] as const).map(item => (
                <button key={item} type="button" onClick={() => setAddRole(item)} aria-pressed={addRole === item} className={cn('chip', addRole === item && 'chip-active')}>{item}</button>
              ))}
            </div>
          </Field>
          <div>
            <div className="label">选择教师</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {EXTRA_TEACHERS.map(name => {
                const active = selectedTeachers.includes(name)
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedTeachers(prev => active ? prev.filter(item => item !== name) : [...prev, name])}
                    className={cn('flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors', active ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:bg-surface-2')}
                  >
                    <Avatar name={name} size="sm" />
                    <span className="flex-1 text-xs font-medium text-ink">{name}</span>
                    <span className={cn('inline-flex h-4 w-4 items-center justify-center rounded border', active ? 'border-brand bg-brand text-white' : 'border-line-strong bg-surface')}>
                      {active ? <Check size={11} strokeWidth={3} /> : null}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
          <p className="text-[11px] leading-relaxed text-ink-2">若新增主监考，需要自行确认其考场覆盖范围；普通监考员仅负责所选考场。</p>
        </div>
      </Modal>

      <Modal
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        title="移除监考员"
        size="sm"
        footer={(
          <>
            <Button variant="secondary" data-autofocus onClick={() => setRemoveTarget(null)}>取消</Button>
            <Button variant="danger" onClick={removeSupervisor}>确认移除</Button>
          </>
        )}
      >
        <p className="text-[13px] leading-relaxed text-ink-2">
          确认将 <strong className="text-ink">{removeTarget?.name}</strong> 从{removeTarget?.rooms.map(id => id === 'r1' ? '第一考场' : '第二考场').join('、')}移除？移除后该考场可能没有监考员，请确认后再操作。
        </p>
      </Modal>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Location configs mode                                               */
/* ------------------------------------------------------------------ */
function LocationConfigsMode() {
  const { stage, role, pushToast } = useApp()
  const prep = stage === 'prep'
  const editable = prep && (role === 'admin' || role === 'owner')
  const [versions, setVersions] = useState<Record<RoomId, string[]>>(() => ({ r1: [...ROOMS[0].allowedVersions], r2: [...ROOMS[1].allowedVersions] }))
  const [modalOpen, setModalOpen] = useState(false)
  const [scope, setScope] = useState<'all' | 'online' | 'offline' | 'room'>('all')
  const [roomScope, setRoomScope] = useState<RoomId>('r1')
  const [draftVersions, setDraftVersions] = useState<string[]>(['2.4.1', '2.3.0'])
  const [error, setError] = useState('')

  const ALL_VERSIONS = [
    { id: '2.4.1', label: '2.4.1', hint: '当前推荐版本' },
    { id: '2.3.0', label: '2.3.0', hint: '兼容版本' },
    { id: '2.2.0', label: '2.2.0', hint: '旧版本，可能缺少检测能力' },
    { id: '1.9.3', label: '1.9.3', hint: '已停止维护，不建议允许登录' },
  ]

  const openBulk = () => {
    setScope('all')
    setDraftVersions(['2.4.1', '2.3.0'])
    setError('')
    setModalOpen(true)
  }
  const openRoom = (roomId: RoomId) => {
    setScope('room')
    setRoomScope(roomId)
    setDraftVersions([...versions[roomId]])
    setError('')
    setModalOpen(true)
  }
  const targetRooms = () => {
    if (scope === 'room') return ROOMS.filter(room => room.id === roomScope)
    if (scope === 'online') return ROOMS.filter(room => room.mode === '线上')
    if (scope === 'offline') return ROOMS.filter(room => room.mode === '线下')
    return ROOMS
  }
  const save = () => {
    if (draftVersions.length === 0) {
      setError('至少保留 1 个允许登录的客户端版本')
      return
    }
    const targets = targetRooms()
    setVersions(prev => {
      const next = { ...prev }
      targets.forEach(room => { next[room.id] = [...draftVersions] })
      return next
    })
    setModalOpen(false)
    pushToast({ title: '客户端版本设置已保存', description: `已更新 ${targets.length} 个考场的允许登录版本。`, tone: 'success' })
  }

  return (
    <>
      <PageHeader
        eyebrow="考前准备"
        title="考场设置"
        description="管理每个考场允许登录的 OMS 客户端版本。修改后，考生需使用允许版本才能登录该考场。"
        actions={editable ? (
          <Button variant="primary" icon={Settings2} onClick={openBulk}>统一设置</Button>
        ) : (
          <Badge tone="neutral" icon={Settings2}>{stage === 'prep' ? '当前为只读视图' : '考试中/结束后不可修改'}</Badge>
        )}
      />
      <DashboardTabs mode="location-configs" />

      {!prep && (
        <Banner className="mb-5" tone="info" title={stage === 'live' ? '考试进行中，客户端版本已锁定' : '考试已结束，客户端版本仅查看'}>
          为避免影响正在登录的考生，开考后不再修改允许登录的客户端版本；如需调整请等待考试结束后处理。
        </Banner>
      )}
      {role === 'supervisor' && (
        <Banner className="mb-5" tone="info" title="监考员视角">可查看各考场允许登录的客户端版本；修改由考试负责人或管理员操作。</Banner>
      )}

      <div className="mb-5 grid gap-4 lg:grid-cols-3">
        <section className="card p-5">
          <div className="text-xs font-medium text-ink-2">考场数量</div>
          <div className="mt-3 flex items-end gap-2"><span className="num text-[30px] font-semibold leading-none text-ink">2</span><span className="pb-0.5 text-[11px] text-ink-3">个考场</span></div>
          <div className="mt-3 flex gap-1.5"><Badge tone="neutral">线下 1</Badge><Badge tone="neutral">线上 1</Badge></div>
        </section>
        <section className="card p-5">
          <div className="text-xs font-medium text-ink-2">允许登录版本</div>
          <div className="mt-3 flex flex-wrap gap-1.5"><Badge tone="brand">2.4.1</Badge><Badge tone="neutral">2.3.0</Badge></div>
          <div className="mt-3 text-[11px] leading-relaxed text-ink-3">建议仅允许当前推荐版本与最近兼容版本。</div>
        </section>
        <section className="card p-5">
          <div className="text-xs font-medium text-ink-2">版本策略提示</div>
          <div className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-ink-2"><AlertTriangle size={14} className="mt-0.5 flex-none text-amber" /> 若允许过旧版本，可能缺少随机截图、分屏器检测等能力，影响监考效果。</div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-4">
          <div>
            <h2 className="section-heading">考场列表</h2>
            <p className="card-desc mt-1">每个考场的允许登录版本可单独设置，也可按线上/线下批量设置。</p>
          </div>
          <span className="mt-1 text-[11px] text-ink-3">共 2 个考场</span>
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="table table-compact">
            <thead>
              <tr>
                <th>考场</th>
                <th>线上 / 线下</th>
                <th>允许登录客户端版本</th>
                <th>客户端绑定</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {ROOMS.map(room => {
                const roomVersions = versions[room.id]
                return (
                  <tr key={room.id}>
                    <td>
                      <div className="text-[13px] font-medium text-ink">{room.name}</div>
                      <div className="mt-0.5 text-[11px] text-ink-3">{room.locationName}</div>
                    </td>
                    <td><Badge tone="neutral">{room.mode}</Badge></td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        {roomVersions.map(version => <Badge key={version} tone={version === '2.4.1' ? 'brand' : 'neutral'}>{version}</Badge>)}
                      </div>
                    </td>
                    <td className="text-xs text-ink-2">{room.id === 'r1' ? '16 / 16 已绑定' : '14 / 14 已绑定'}</td>
                    <td className="text-right">
                      <Button variant={editable ? 'secondary' : 'ghost'} size="sm" disabled={!editable} onClick={() => openRoom(room.id)}>设置</Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div className="space-y-3 p-4 md:hidden">
          {ROOMS.map(room => (
            <div key={room.id} className="rounded-xl border border-line p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold text-ink">{room.name}</div>
                  <div className="mt-0.5 text-[11px] text-ink-3">{room.locationName} · {room.mode}</div>
                </div>
                <Badge tone="neutral">{room.mode}</Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">{versions[room.id].map(version => <Badge key={version} tone={version === '2.4.1' ? 'brand' : 'neutral'}>{version}</Badge>)}</div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[11px] text-ink-3">{room.id === 'r1' ? '16 / 16 已绑定' : '14 / 14 已绑定'}</span>
                <Button variant="secondary" size="sm" disabled={!editable} onClick={() => openRoom(room.id)}>设置</Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={scope === 'room' ? '设置考场允许登录的客户端版本' : '统一设置客户端版本'}
        description="选择允许登录本考场的 OMS 客户端版本；保存后立即生效。"
        footer={(
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
            <Button variant="primary" onClick={save}>保存设置</Button>
          </>
        )}
      >
        <div className="space-y-4">
          {scope !== 'room' ? (
            <div>
              <div className="label">作用范围</div>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { value: 'all' as const, label: '全部考场', hint: '2 个考场' },
                  { value: 'online' as const, label: '全部线上考场', hint: '1 个考场' },
                  { value: 'offline' as const, label: '全部线下考场', hint: '1 个考场' },
                ].map(item => {
                  const active = scope === item.value
                  return (
                    <button key={item.value} type="button" aria-pressed={active} onClick={() => setScope(item.value)} className={cn('rounded-xl border px-3 py-2.5 text-left transition-colors', active ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:bg-surface-2')}>
                      <div className="flex items-center justify-between"><span className={cn('text-xs font-medium', active ? 'text-brand-ink' : 'text-ink')}>{item.label}</span>{active ? <Check size={14} className="text-brand" /> : null}</div>
                      <div className="mt-1 text-[11px] text-ink-3">{item.hint}</div>
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-xs text-ink-2">
              当前设置：{ROOMS.find(room => room.id === roomScope)?.name}
            </div>
          )}

          <div>
            <div className="label">允许登录的客户端版本</div>
            <div className="space-y-2">
              {ALL_VERSIONS.map(version => {
                const active = draftVersions.includes(version.id)
                return (
                  <button
                    key={version.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setError('')
                      setDraftVersions(prev => active ? prev.filter(item => item !== version.id) : [...prev, version.id])
                    }}
                    className={cn('flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors', active ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:bg-surface-2')}
                  >
                    <span className={cn('inline-flex h-4 w-4 flex-none items-center justify-center rounded border', active ? 'border-brand bg-brand text-white' : 'border-line-strong bg-surface')}>
                      {active ? <Check size={11} strokeWidth={3} /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-ink">{version.label}</span>
                      <span className="mt-0.5 block text-[11px] text-ink-3">{version.hint}</span>
                    </span>
                    {version.id === '1.9.3' && active ? <Badge tone="warning">不建议</Badge> : null}
                  </button>
                )
              })}
            </div>
            {error ? <div className="mt-1.5 text-xs text-danger">{error}</div> : null}
          </div>

          <div className="rounded-xl border border-amber-border bg-amber-soft px-3 py-2.5 text-[11px] leading-relaxed text-amber-ink">
            <strong>影响范围：</strong>将更新 {targetRooms().map(room => room.name).join('、')}，共 {targetRooms().length} 个考场。移除某个版本后，使用该版本客户端的考生将无法登录对应考场。
          </div>
        </div>
      </Modal>
    </>
  )
}

export default function DashboardPage({ mode }: { mode: DashboardMode }) {
  return (
    <div className="page-wrap">
      {mode === 'examinees' && <ExamineesMode />}
      {mode === 'supervisors' && <SupervisorsMode />}
      {mode === 'location-configs' && <LocationConfigsMode />}
    </div>
  )
}
