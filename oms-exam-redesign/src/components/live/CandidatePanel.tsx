import React, { useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Camera,
  CheckCircle2,
  ChevronLeft,
  Clock,
  History,
  Info,
  Laptop,
  ListChecks,
  LogOut,
  MessageSquare,
  PhoneCall,
  Play,
  ShieldAlert,
  Smartphone,
  UserRoundCheck,
  Video,
  WifiOff,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import {
  ALERTS,
  LOGIN_REQUESTS,
  ROOMS,
  STAGE_META,
  type ExamineeRow,
  type Room,
} from '@/lib/data'
import { Avatar, Badge, Banner, Button, cn } from '@/components/ui'
import {
  DangerActionModal,
  DenyLoginModal,
  LiveNotifyModal,
  NoteModal,
} from './LiveModals'

function SectionTitle({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between gap-2">
      <h3 className="text-[12px] font-semibold text-ink-2">{children}</h3>
      {right}
    </div>
  )
}

function EvidenceBox({ label, uploaded, kind }: { label: string; uploaded: boolean; kind: 'photo' | 'video' }) {
  return (
    <div className={cn('relative flex h-[88px] flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border', uploaded ? 'border-line bg-surface-2' : 'border-dashed border-line-strong bg-surface')}>
      {uploaded ? (
        <>
          <span className={cn('inline-flex h-8 w-8 items-center justify-center rounded-full', kind === 'photo' ? 'bg-brand-soft text-brand' : 'bg-info-soft text-info')}>
            {kind === 'photo' ? <Camera size={15} /> : <Play size={15} />}
          </span>
          <span className="text-[11px] font-medium text-ink">{label}</span>
          <span className="text-[10px] text-ink-3">已上传 · 原型占位</span>
        </>
      ) : (
        <>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-3 text-ink-3">
            {kind === 'photo' ? <Camera size={15} /> : <Video size={15} />}
          </span>
          <span className="text-[11px] font-medium text-ink-3">{label}</span>
          <span className="text-[10px] text-ink-3">未上传</span>
        </>
      )}
    </div>
  )
}

function QuickAction({
  icon: Icon,
  label,
  hint,
  enabled,
  onClick,
  tone = 'default',
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>
  label: string
  hint?: string
  enabled: boolean
  onClick: () => void
  tone?: 'default' | 'danger'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!enabled}
      title={!enabled ? hint || '当前不可用' : hint}
      className={cn(
        'flex flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left transition-colors',
        enabled ? 'border-line bg-surface hover:border-line-strong hover:bg-surface-2' : 'cursor-not-allowed border-line bg-surface-2 opacity-55',
        tone === 'danger' && enabled && 'border-danger-border bg-danger-soft/70 hover:bg-danger-soft',
      )}
    >
      <span className={cn('inline-flex h-7 w-7 items-center justify-center rounded-lg', tone === 'danger' && enabled ? 'bg-surface text-danger' : 'bg-surface-2 text-ink-2')}>
        <Icon size={14} />
      </span>
      <span className={cn('text-[11px] font-medium leading-tight', tone === 'danger' && enabled ? 'text-danger' : 'text-ink')}>{label}</span>
    </button>
  )
}

export function CandidatePanel({
  examinee,
  room,
  onBack,
}: {
  examinee: ExamineeRow
  room: Room
  onBack: () => void
}) {
  const {
    stage,
    requestDecisions,
    resolvedQueueIds,
    queue,
    approveRequest,
    resolveQueue,
    navigate,
    pushToast,
  } = useApp()
  const [denyOpen, setDenyOpen] = useState(false)
  const [notifyOpen, setNotifyOpen] = useState(false)
  const [dangerType, setDangerType] = useState<'disable' | 'end' | null>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const [notes, setNotes] = useState<Record<string, string>>({})

  const request = LOGIN_REQUESTS.find(item => item.examineeId === examinee.id)
  const decision = request ? requestDecisions[request.id] : undefined
  const pendingRequest = examinee.pendingLogin && request && !decision ? request : null
  const alert = ALERTS.find(item => item.examineeId === examinee.id)
  const alertQueueId = alert?.queueId || `q-alert-${examinee.id}`
  const alertHandled = alert ? resolvedQueueIds.has(alertQueueId) : false
  const activeAlert = !!(examinee.warning && !alertHandled)
  const note = notes[examinee.id] ?? examinee.note

  const endedOrBanned = examinee.ended || examinee.eligibility === '已禁用'
  const canRealtime = stage === 'live' && examinee.loginStatus === '已登录' && examinee.online && examinee.eligibility === '正常' && !examinee.ended
  const canNotify = stage === 'live' && examinee.eligibility === '正常' && !examinee.ended
  const canReplay = !!examinee.startedAt || !!examinee.ended
  const canViewAnswer = examinee.answerState !== '未开考'
  const canDanger = stage === 'live' && examinee.loginStatus === '已登录' && examinee.eligibility === '正常' && !examinee.ended
  const statusTone = examinee.eligibility === '已禁用' ? 'danger' : examinee.ended ? 'neutral' : examinee.warning ? 'warning' : examinee.pendingLogin ? 'info' : examinee.calling ? 'warning' : !examinee.online && examinee.loginStatus === '已登录' ? 'warning' : examinee.loginStatus === '已登录' ? 'success' : 'neutral'
  const statusLabel = examinee.eligibility === '已禁用' ? '已禁用' : examinee.ended ? (examinee.endedReason || '已结束') : examinee.pendingLogin ? '待审核登录' : examinee.calling ? '呼叫中' : examinee.warning ? '有报警' : examinee.loginStatus === '已登录' && !examinee.online ? '已离线' : examinee.loginStatus === '已登录' ? '已登录' : '未登录'

  const stageMessage = stage === 'prep'
    ? '考试尚未开始，当前仅可查看考生信息；实时操作将在开考后开放。'
    : stage === 'ended'
      ? '考试已结束，现场操作已关闭；可查看归档并前往回放。'
      : endedOrBanned
        ? examinee.eligibility === '已禁用' ? '该考生已被禁用，仅可查看归档信息。' : '该考生已结束考试，仅可查看归档信息。'
        : !canRealtime
          ? examinee.loginStatus === '未登录'
            ? pendingRequest ? '登录申请待审核，通过后即可进行实时操作。' : '考生尚未登录，仅可发送通知提醒。'
            : '客户端离线，无法执行截图、视频与实时桌面操作。'
          : null

  return (
    <div className="space-y-3">
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2/70 px-3 py-2">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-2 transition-colors hover:text-ink">
            <ChevronLeft size={14} />
            返回考场动态
          </button>
          <span className="text-[10px] text-ink-3">{room.name}</span>
        </div>

        <div className="p-4">
          <div className="flex items-start gap-3">
            <Avatar name={examinee.name} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-[17px] font-semibold tracking-[-0.02em] text-ink">{examinee.name}</h2>
                <Badge tone={statusTone} dot>{statusLabel}</Badge>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-3">
                <span className="mono">{examinee.username}</span>
                <span>·</span>
                <span>座位 #{examinee.seat ?? '-'}</span>
                <span>·</span>
                <span>{room.locationName}</span>
              </div>
            </div>
          </div>

          {stage === 'prep' && <Banner className="mt-4" tone="info" title="尚未开考">{stageMessage}</Banner>}
          {stage === 'ended' && <Banner className="mt-4" tone="neutral" title="考试已结束">{stageMessage}</Banner>}
          {stage === 'live' && endedOrBanned && <Banner className="mt-4" tone={examinee.eligibility === '已禁用' ? 'danger' : 'neutral'} title={examinee.eligibility === '已禁用' ? '已禁用' : '已结束'}>{stageMessage}</Banner>}
          {stage === 'live' && !endedOrBanned && !canRealtime && (
            <Banner className="mt-4" tone={pendingRequest ? 'info' : 'warning'} title={examinee.loginStatus === '未登录' ? (pendingRequest ? '登录申请待审核' : '尚未登录') : '客户端离线'}>
              {stageMessage}
            </Banner>
          )}

          {decision ? (
            <div className={cn('mt-4 flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px]', decision === 'approved' ? 'border-success-border bg-success-soft text-success' : 'border-line bg-surface-2 text-ink-2')}>
              {decision === 'approved' ? <CheckCircle2 size={14} /> : <Info size={14} />}
              {decision === 'approved' ? '登录申请已通过；如为误操作可在下方提示条中撤销。' : '登录申请已拒绝；考生可修正后重新提交。'}
            </div>
          ) : null}

          {pendingRequest ? (
            <div className="mt-4 rounded-xl border border-info-border bg-info-soft/60 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface text-info"><UserRoundCheck size={15} /></span>
                  <div>
                    <div className="text-[12px] font-semibold text-ink">登录申请 · 待审核</div>
                    <div className="mt-0.5 text-[10px] text-ink-3">提交时间 {pendingRequest.submittedAt} · 人脸比对 {pendingRequest.faceScore}%</div>
                  </div>
                </div>
                <Badge tone={pendingRequest.photoQuality === '偏低' ? 'warning' : 'info'}>{pendingRequest.photoQuality === '偏低' ? '建议人工复核' : '比对正常'}</Badge>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <EvidenceBox label="第二机位照片" uploaded={pendingRequest.secondCamera} kind="photo" />
                <EvidenceBox label="环境视频" uploaded={pendingRequest.envVideo} kind="video" />
              </div>
              <div className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-surface/70 px-2.5 py-2 text-[11px] leading-relaxed text-ink-2">
                <Info size={13} className="mt-0.5 flex-none text-ink-3" />
                {pendingRequest.note}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="primary" size="sm" icon={CheckCircle2} onClick={() => approveRequest(pendingRequest.id, 'approved')}>通过登录</Button>
                <Button variant="danger-soft" size="sm" icon={Ban} onClick={() => setDenyOpen(true)}>拒绝登录</Button>
                <span className="ml-auto self-center text-[10px] text-ink-3">可稍后处理，申请会保留在待处理队列</span>
              </div>
            </div>
          ) : null}

          {examinee.warning ? (
            <div className={cn('mt-4 rounded-xl border p-3.5', alertHandled ? 'border-line bg-surface-2' : 'border-danger-border bg-danger-soft/60')}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={cn('inline-flex h-7 w-7 items-center justify-center rounded-lg', alertHandled ? 'bg-surface text-ink-2' : 'bg-surface text-danger')}><AlertTriangle size={15} /></span>
                  <div>
                    <div className="text-[12px] font-semibold text-ink">{examinee.warning.title}</div>
                    <div className="mt-0.5 text-[10px] text-ink-3">发生时间 {examinee.warning.at} · {room.name}</div>
                  </div>
                </div>
                <Badge tone={alertHandled ? 'neutral' : 'danger'} dot>{alertHandled ? '已处理' : '待处理'}</Badge>
              </div>
              <p className="mt-2.5 text-[12px] leading-relaxed text-ink-2">{examinee.warning.description}</p>
              {alert ? <div className="mt-2 rounded-lg bg-surface/70 px-2.5 py-2 font-mono text-[10px] text-ink-3">{alert.evidence}</div> : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {!alertHandled ? (
                  <Button variant="primary" size="sm" icon={CheckCircle2} onClick={() => resolveQueue(alertQueueId)}>标记已处理</Button>
                ) : null}
                <Button variant="secondary" size="sm" icon={History} onClick={() => navigate(`/replay/${examinee.id}`)}>查看录像</Button>
                <Button variant="ghost" size="sm" icon={MessageSquare} disabled={!canNotify} onClick={() => setNotifyOpen(true)}>通知考生</Button>
              </div>
            </div>
          ) : null}

          {stage === 'live' && !endedOrBanned && examinee.loginStatus === '已登录' && !examinee.online ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-border bg-amber-soft px-3 py-2.5 text-[11px] leading-relaxed text-amber-ink">
              <WifiOff size={14} className="mt-0.5 flex-none" />
              <span>客户端离线，最后心跳 20:04；系统已自动重连。离线期间无法截图、查看实时视频或发起通知，请先提醒考生检查网络。</span>
            </div>
          ) : null}

          {stage === 'live' && examinee.loginStatus === '未登录' && !pendingRequest && !decision && examinee.eligibility === '正常' ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[11px] leading-relaxed text-ink-2">
              <Smartphone size={14} className="mt-0.5 flex-none text-ink-3" />
              <span>该考生尚未提交登录申请。可发送通知提醒其打开客户端并扫码；如客户端已绑定考号，也可在“考场操作”中使用一键登录。</span>
            </div>
          ) : null}
        </div>
      </section>

      <section className="card p-4">
        <SectionTitle right={<button type="button" onClick={() => navigate('/examinees')} className="text-[10px] text-ink-3 hover:text-ink">考生名单</button>}>考生状态</SectionTitle>
        <div className="grid grid-cols-2 gap-x-3 gap-y-3">
          <div>
            <div className="kv-label">登录状态</div>
            <div className="kv-value flex items-center gap-1.5">
              {examinee.loginStatus}
              {examinee.pendingLogin ? <span className="text-[10px] font-normal text-amber-ink">待审核</span> : null}
            </div>
          </div>
          <div>
            <div className="kv-label">在线状态</div>
            <div className="kv-value flex items-center gap-1.5">
              <span className={cn('h-1.5 w-1.5 rounded-full', examinee.online ? 'bg-success' : 'bg-ink-3')} />
              {examinee.online ? '在线' : '离线'}
            </div>
          </div>
          <div>
            <div className="kv-label">参与资格</div>
            <div className={cn('kv-value', examinee.eligibility === '已禁用' && 'text-danger')}>{examinee.eligibility}</div>
          </div>
          <div>
            <div className="kv-label">客户端版本</div>
            <div className="kv-value mono">{examinee.clientVersion}</div>
          </div>
          <div>
            <div className="kv-label">答题状态</div>
            <div className="kv-value">{examinee.answerState}</div>
          </div>
          <div>
            <div className="kv-label">得分</div>
            <div className="kv-value num">{examinee.answerState === '未开考' ? '-' : examinee.score}</div>
          </div>
          <div>
            <div className="kv-label">用户组</div>
            <div className="kv-value">{examinee.group}</div>
          </div>
          <div>
            <div className="kv-label">监考配置</div>
            <div className="kv-value">{examinee.configId === 'default' ? '默认配置' : '线上双机位'}</div>
          </div>
        </div>
        <div className="mt-3.5 border-t border-line pt-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="kv-label">备注</span>
            <button type="button" onClick={() => setNoteOpen(true)} className="text-[10px] font-medium text-brand hover:text-brand-hover">编辑</button>
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-surface-2 px-2.5 py-2 text-[11px] leading-relaxed text-ink-2">
            {note || <span className="text-ink-3">暂无备注，可记录现场观察。</span>}
          </div>
        </div>
      </section>

      <section className="card p-4">
        <SectionTitle right={!canRealtime && stage === 'live' ? <Badge tone="neutral">部分操作不可用</Badge> : undefined}>现场操作</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          <QuickAction icon={Camera} label="实时截图" hint="向考生客户端发送截图指令" enabled={canRealtime} onClick={() => pushToast({ title: '已发送截图指令', description: `正在获取 ${examinee.name} 的当前屏幕画面（原型演示）。`, tone: 'success' })} />
          <QuickAction icon={MessageSquare} label="通知考生" hint="向考生客户端发送弹窗通知" enabled={canNotify} onClick={() => setNotifyOpen(true)} />
          <QuickAction icon={Video} label="实时视频" hint="查看该考生的实时音视频画面" enabled={canRealtime} onClick={() => navigate(`/invigilation/video-board?seat=${examinee.id}`)} />
          <QuickAction icon={Laptop} label="实时桌面" hint="查看考生当前电脑桌面" enabled={canRealtime} onClick={() => navigate(`/examinee-video/${examinee.id}`)} />
          <QuickAction icon={History} label="查看录像" hint="查看该考生的多路回放" enabled={canReplay} onClick={() => navigate(`/replay/${examinee.id}`)} />
          <QuickAction icon={ListChecks} label="查看答题" hint="查看答题进度与得分" enabled={canViewAnswer} onClick={() => navigate('/invigilation/answer-info')} />
        </div>
        {stageMessage ? <p className="mt-2.5 text-[10px] leading-relaxed text-ink-3">{stageMessage}</p> : null}
      </section>

      {canDanger ? (
        <section className="card p-4">
          <SectionTitle right={<span className="text-[10px] text-ink-3">需二次确认</span>}>高风险处置</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            <QuickAction icon={Ban} label="禁用考生" hint="禁用后无法再次登录本场考试" enabled tone="danger" onClick={() => setDangerType('disable')} />
            <QuickAction icon={LogOut} label="结束考试" hint="强制交卷并结束本场考试" enabled tone="danger" onClick={() => setDangerType('end')} />
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-ink-3">操作前会显示姓名、座位、考号与后果；误操作需由监考员人工恢复。</p>
        </section>
      ) : null}

      <DenyLoginModal open={denyOpen} onClose={() => setDenyOpen(false)} request={pendingRequest} examinee={examinee} />
      <LiveNotifyModal open={notifyOpen} onClose={() => setNotifyOpen(false)} target={{ type: 'examinee', examineeId: examinee.id }} />
      <DangerActionModal open={!!dangerType} onClose={() => setDangerType(null)} type={dangerType} examinee={examinee} />
      <NoteModal
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        examinee={examinee}
        initialValue={note}
        onSave={value => {
          setNotes(prev => ({ ...prev, [examinee.id]: value }))
          pushToast({ title: '备注已保存', description: `已更新 ${examinee.name} 的现场备注。`, tone: 'success' })
        }}
      />
    </div>
  )
}
