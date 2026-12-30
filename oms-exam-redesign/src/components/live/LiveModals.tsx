import React, { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Ban, CheckCircle2, Clock, Info, LogOut, Send, UserRoundCheck } from 'lucide-react'
import { useApp } from '@/lib/app'
import {
  EXAM,
  LOGIN_REQUESTS,
  ROOMS,
  type ExamineeRow,
  type LoginRequest,
  type RequestDecision,
} from '@/lib/data'
import { Avatar, Badge, Button, Field, Modal, cn } from '@/components/ui'

const TEMPLATES = [
  '请正对电脑摄像头，保持人脸清晰',
  '考试结束前 10 分钟，请检查答题是否已保存',
  '请勿触碰键盘鼠标以外的设备',
]

export type NotifyTarget = { type: 'room'; roomId: 'r1' | 'r2' } | { type: 'examinee'; examineeId: string }

export function LiveNotifyModal({ open, onClose, target }: { open: boolean; onClose: () => void; target: NotifyTarget | null }) {
  const { examinees, pushToast } = useApp()
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const recipients = target?.type === 'room'
    ? examinees.filter(row => row.roomId === target.roomId)
    : target?.type === 'examinee'
      ? examinees.filter(row => row.id === target.examineeId)
      : []
  const scopeLabel = target?.type === 'room'
    ? `${ROOMS.find(room => room.id === target.roomId)?.name || ''}全部考生`
    : recipients[0]
      ? `${recipients[0].name}（座位 #${recipients[0].seat ?? '-'}）`
      : '考生'

  useEffect(() => {
    if (open) {
      setContent('')
      setError('')
    }
  }, [open])

  const submit = () => {
    if (!content.trim()) {
      setError('请填写通知内容')
      return
    }
    pushToast({
      title: target?.type === 'room' ? '已通知本考场' : '已通知考生',
      description: `已向${scopeLabel}发送通知（原型演示）。`,
      tone: 'success',
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={target?.type === 'room' ? '通知本考场考生' : '通知考生'}
      description="通知会以客户端弹窗形式展示；请确认接收对象与文案。"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" icon={Send} onClick={submit}>发送通知</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-3">
          <div>
            <div className="text-[11px] text-ink-3">接收对象</div>
            <div className="mt-0.5 text-[13px] font-medium text-ink">{scopeLabel}</div>
          </div>
          <Badge tone="neutral">{recipients.length} 人</Badge>
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="live-notify-content" className="label !mb-0">通知内容</label>
            <span className="text-[11px] text-ink-3">{content.length} / 200</span>
          </div>
          <textarea
            id="live-notify-content"
            data-autofocus
            className="textarea"
            maxLength={200}
            placeholder="请输入要发送给考生的通知内容…"
            value={content}
            onChange={event => { setContent(event.target.value); setError('') }}
          />
          {error ? <div className="mt-1.5 text-xs text-danger">{error}</div> : null}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {TEMPLATES.map(template => (
              <button key={template} type="button" onClick={() => { setContent(template); setError('') }} className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink">
                {template}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-2">
          <Info size={14} className="mt-0.5 flex-none text-ink-3" />
          离线考生不会立即收到弹窗；客户端恢复连接后仍会展示最近通知。
        </div>
      </div>
    </Modal>
  )
}

const DENY_REASONS = ['证件照片不清晰', '人脸比对不通过', '环境视频不符合要求', '非本人申请']

export function DenyLoginModal({
  open,
  onClose,
  request,
  examinee,
}: {
  open: boolean
  onClose: () => void
  request: LoginRequest | null
  examinee: ExamineeRow | null
}) {
  const { approveRequest, pushToast } = useApp()
  const [reason, setReason] = useState('')
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setReason('')
      setComment('')
      setError('')
    }
  }, [open])

  const submit = () => {
    if (!request) return
    if (!reason && !comment.trim()) {
      setError('请选择或填写拒绝原因，便于考生重新提交')
      return
    }
    approveRequest(request.id, 'denied')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="拒绝登录申请"
      description="拒绝原因会展示给考生；考生可修正后重新提交申请。"
      footer={(
        <>
          <Button variant="secondary" data-autofocus onClick={onClose}>取消</Button>
          <Button variant="danger" onClick={submit}>拒绝登录</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 px-3.5 py-3">
          <Avatar name={examinee?.name || ''} />
          <div>
            <div className="text-[13px] font-medium text-ink">{examinee?.name} <span className="ml-1 font-normal text-ink-3">{examinee?.username}</span></div>
            <div className="mt-0.5 text-[11px] text-ink-3">座位 #{examinee?.seat ?? '-'} · 申请时间 {request?.submittedAt}</div>
          </div>
        </div>
        <div>
          <div className="label">常见原因</div>
          <div className="flex flex-wrap gap-1.5">
            {DENY_REASONS.map(item => (
              <button
                key={item}
                type="button"
                aria-pressed={reason === item}
                onClick={() => { setReason(reason === item ? '' : item); setError('') }}
                className={cn('chip', reason === item && 'chip-active')}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <Field label="补充说明" hint="选填；如果选择了常见原因，可补充更具体的说明。">
          <textarea
            className="textarea"
            placeholder="例如：第二机位照片中未露出完整桌面，请重新拍摄。"
            value={comment}
            onChange={event => { setComment(event.target.value); setError('') }}
          />
        </Field>
        {error ? <div className="text-xs text-danger">{error}</div> : null}
      </div>
    </Modal>
  )
}

export function DangerActionModal({
  open,
  onClose,
  type,
  examinee,
}: {
  open: boolean
  onClose: () => void
  type: 'disable' | 'end' | null
  examinee: ExamineeRow | null
}) {
  const { pushToast } = useApp()
  if (!type || !examinee) return null
  const isDisable = type === 'disable'
  const confirm = () => {
    pushToast({
      title: isDisable ? `已禁用 ${examinee.name}` : `已结束 ${examinee.name} 的考试`,
      description: '处置已记录到监考动态（原型演示，不写入真实后端）。',
      tone: 'success',
    })
    onClose()
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isDisable ? '禁用考生' : '结束考试'}
      size="sm"
      footer={(
        <>
          <Button variant="secondary" data-autofocus onClick={onClose}>取消</Button>
          <Button variant="danger" icon={isDisable ? Ban : LogOut} onClick={confirm}>{isDisable ? '确认禁用' : '确认结束'}</Button>
        </>
      )}
    >
      <div className="space-y-3 text-[13px] leading-relaxed text-ink-2">
        <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
          <div className="font-medium text-ink">{examinee.name} <span className="ml-1 font-normal text-ink-3">{examinee.username}</span></div>
          <div className="mt-0.5 text-[11px] text-ink-3">{ROOMS.find(room => room.id === examinee.roomId)?.locationName || ''} · 座位 #{examinee.seat ?? '-'}</div>
        </div>
        <p>
          {isDisable
            ? '禁用后，该考生将无法继续登录或重新进入本场考试，资格会标记为“已禁用”。'
            : '结束考试后，考生客户端会强制交卷并退出，无法再次登录本场考试。'}
        </p>
        <div className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-soft px-3 py-2.5 text-[12px] text-danger">
          <AlertTriangle size={14} className="mt-0.5 flex-none" />
          <span>该操作不可在考生端撤回；如为误操作，需要监考员重新处理。{isDisable ? '' : '请确认考生已完成作答或存在明确违规。'}</span>
        </div>
      </div>
    </Modal>
  )
}

export function NoteModal({
  open,
  onClose,
  examinee,
  initialValue,
  onSave,
}: {
  open: boolean
  onClose: () => void
  examinee: ExamineeRow | null
  initialValue: string
  onSave: (value: string) => void
}) {
  const [value, setValue] = useState(initialValue)
  useEffect(() => {
    if (open) setValue(initialValue)
  }, [open, initialValue])
  if (!examinee) return null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="考生备注"
      description={`记录 ${examinee.name}（座位 #${examinee.seat ?? '-'}）的现场观察，保存后会显示在考生详情与列表中。`}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" onClick={() => { onSave(value.trim()); onClose() }}>保存备注</Button>
        </>
      )}
    >
      <Field label="备注内容" hint="最多 100 字。备注仅监考人员可见，不会展示给考生。">
        <textarea data-autofocus className="textarea" maxLength={100} placeholder="例如：鼠标异常，已提醒考生重新连接。" value={value} onChange={event => setValue(event.target.value)} />
      </Field>
    </Modal>
  )
}

export function LoginAllModal({
  open,
  onClose,
  rows,
  roomName,
}: {
  open: boolean
  onClose: () => void
  rows: ExamineeRow[]
  roomName: string
}) {
  const { pushToast } = useApp()
  const targets = rows.filter(row => row.loginStatus === '未登录' && !row.pendingLogin && !row.ended && row.eligibility === '正常')
  const pending = rows.filter(row => row.pendingLogin).length
  const confirm = () => {
    if (targets.length === 0) return
    pushToast({
      title: `已向 ${targets.length} 个座位发送一键登录指令`,
      description: `${roomName}：${targets.map(row => `#${row.seat} ${row.name}`).join('、')}（原型演示）。`,
      tone: 'success',
    })
    onClose()
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="一键登录本考场"
      description="为尚未登录且未提交登录申请的座位发起一键登录；已有登录申请或已登录的座位会被跳过。"
      footer={(
        <>
          <Button variant="secondary" data-autofocus onClick={onClose}>取消</Button>
          <Button variant="primary" icon={UserRoundCheck} disabled={targets.length === 0} onClick={confirm}>
            {targets.length > 0 ? `一键登录 ${targets.length} 个座位` : '没有可登录座位'}
          </Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-line bg-surface-2 px-3 py-2.5">
            <div className="text-[11px] text-ink-3">将发起登录</div>
            <div className="num mt-1 text-xl font-semibold text-ink">{targets.length} 人</div>
          </div>
          <div className="rounded-xl border border-amber-border bg-amber-soft px-3 py-2.5">
            <div className="text-[11px] text-amber-ink">将跳过（待审核申请）</div>
            <div className="num mt-1 text-xl font-semibold text-amber-ink">{pending} 人</div>
          </div>
        </div>
        {targets.length > 0 ? (
          <div>
            <div className="label">将登录的座位</div>
            <div className="space-y-1.5">
              {targets.map(row => (
                <div key={row.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-xs">
                  <span className="flex items-center gap-2"><span className="num inline-flex h-5 w-5 items-center justify-center rounded bg-surface-2 text-[10px] font-semibold text-ink-2">{row.seat}</span>{row.name}<span className="text-ink-3">{row.username}</span></span>
                  <Badge tone="neutral">客户端已连接</Badge>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-line bg-surface-2 px-4 py-5 text-center text-xs text-ink-2">当前没有可直接一键登录的座位。待审核的登录申请请在上方队列中逐个审核。</div>
        )}
        {pending > 0 ? <p className="text-[11px] leading-relaxed text-ink-2">另有 {pending} 条登录申请处于待审核状态，不会被一键登录覆盖；请逐个通过或拒绝。</p> : null}
      </div>
    </Modal>
  )
}

export function MarkNoShowModal({
  open,
  onClose,
  rows,
  roomName,
}: {
  open: boolean
  onClose: () => void
  rows: ExamineeRow[]
  roomName: string
}) {
  const { markNoShow } = useApp()
  const targets = rows.filter(row => row.loginStatus === '未登录' && !row.pendingLogin && !row.ended && row.eligibility === '正常')
  const confirm = () => {
    if (targets.length === 0) return
    markNoShow(targets.map(row => row.id))
    onClose()
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="标记缺考"
      description={`仅可对开考 10 分钟后仍未登录、且未提交登录申请的考生标记缺考。${roomName}当前已满足时间条件。`}
      footer={(
        <>
          <Button variant="secondary" data-autofocus onClick={onClose}>取消</Button>
          <Button variant="danger" icon={AlertTriangle} disabled={targets.length === 0} onClick={confirm}>
            {targets.length > 0 ? `标记 ${targets.length} 人缺考` : '没有需标记的考生'}
          </Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-xl border border-amber-border bg-amber-soft px-3.5 py-3 text-[12px] leading-relaxed text-amber-ink">
          <Clock size={15} className="mt-0.5 flex-none" />
          <span>当前时间 {EXAM.dateLabel} 20:18，已开考 68 分钟，满足“开考 10 分钟后”条件。标记后考生将结束考试且无法重新登录。</span>
        </div>
        {targets.length > 0 ? (
          <div>
            <div className="label">将被标记为缺考的考生</div>
            <div className="space-y-1.5">
              {targets.map(row => (
                <div key={row.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-xs">
                  <span className="flex items-center gap-2"><span className="num inline-flex h-5 w-5 items-center justify-center rounded bg-surface-2 text-[10px] font-semibold text-ink-2">{row.seat}</span>{row.name}<span className="text-ink-3">{row.username}</span></span>
                  <Badge tone="neutral">未登录 · 未申请</Badge>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-line bg-surface-2 px-4 py-5 text-center text-xs text-ink-2">当前没有需要标记缺考的考生。待审核登录申请不会被标记缺考，请先审核。</div>
        )}
        <div className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-2">
          <Info size={14} className="mt-0.5 flex-none text-ink-3" />
          如为误操作，可在操作后的提示条中撤销；超过撤销时间后需逐个联系考生处理。
        </div>
      </div>
    </Modal>
  )
}

export { LOGIN_REQUESTS }
