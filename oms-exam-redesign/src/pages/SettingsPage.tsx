import React, { useId, useRef, useState } from 'react'
import {
  ArrowRight,
  CircleAlert,
  ClipboardList,
  Link2,
  Map,
  MapPin,
  Pencil,
  Trash2,
  TriangleAlert,
  Users,
} from 'lucide-react'
import { Link, useApp } from '@/lib/app'
import {
  CURRENT_USERS,
  DEFAULT_CHECK_IN,
  EXAM,
  ROOMS,
  SUPERVISORS,
} from '@/lib/data'
import {
  Avatar,
  Badge,
  Banner,
  Button,
  CopyButton,
  Field,
  Modal,
  PageHeader,
  cn,
} from '@/components/ui'
import { DetailList } from '@/components/ops/DetailList'

function RenameExamModal({
  currentName,
  onClose,
  onSave,
}: {
  currentName: string
  onClose: () => void
  onSave: (name: string) => void
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const formId = `exam-name-form-${uid}`
  const inputId = `exam-name-${uid}`
  const errorId = `exam-name-error-${uid}`
  const [draft, setDraft] = useState(currentName)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const next = draft.trim()
    if (!next) {
      setError('考试名称不能为空。')
      inputRef.current?.focus()
      return
    }
    if (next.length > 40) {
      setError('考试名称不能超过 40 个字符。')
      inputRef.current?.focus()
      return
    }
    onSave(next)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="修改考试名称"
      description="修改后本页会立即更新；不会影响正在进行的考试。"
      size="sm"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" type="submit" form={formId}>保存</Button>
        </>
      )}
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-3">
        <Field
          label="考试名称"
          required
          htmlFor={inputId}
          hint="最多 40 个字符；仅更新当前页面展示（原型演示）。"
        >
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            value={draft}
            onChange={event => {
              setDraft(event.target.value)
              if (error) setError('')
            }}
            placeholder="请输入考试名称"
            autoComplete="off"
            data-autofocus
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={cn('input', error && 'border-danger focus:border-danger')}
          />
        </Field>
        {error ? (
          <p id={errorId} role="alert" className="flex items-start gap-1 text-[11px] font-medium text-danger">
            <CircleAlert size={13} className="mt-px flex-none" />
            {error}
          </p>
        ) : null}
        <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-[11px] leading-relaxed text-ink-2">
          修改仅作用于当前页面展示，不会改变平台中的考试数据；考试编号、考试时间与考场安排保持不变。
        </div>
      </form>
    </Modal>
  )
}

function DeleteExamModal({
  examineeCount,
  onClose,
  onConfirm,
}: {
  examineeCount: number
  onClose: () => void
  onConfirm: () => void
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const ackId = `delete-exam-ack-${uid}`
  const [acked, setAcked] = useState(false)
  const impacts = [
    `${examineeCount} 名考生的考生数据、答题与成绩记录`,
    '本场全部监考动态、登录记录与告警处置结果',
    '已生成的导出记录与账单记录',
    '关联的考场、座位与监考配置',
  ]

  return (
    <Modal
      open
      onClose={onClose}
      title="确认删除考试"
      description="此操作不可撤销，请确认影响范围后再执行。"
      size="md"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="danger" icon={Trash2} disabled={!acked} onClick={onConfirm}>确认删除考试</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <Banner tone="danger" icon={TriangleAlert} title="删除后无法恢复">
          本场考试的全部数据将被永久删除，考生将无法再进入考试，相关记录无法找回。
        </Banner>
        <div>
          <h3 className="text-xs font-semibold text-ink">将影响以下数据</h3>
          <ul className="mt-2 space-y-1.5">
            {impacts.map(item => (
              <li key={item} className="flex items-start gap-2 text-xs leading-relaxed text-ink-2">
                <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-[var(--danger)]" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <label
          htmlFor={ackId}
          className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-danger-border bg-danger-soft p-3.5"
        >
          <input
            id={ackId}
            type="checkbox"
            checked={acked}
            onChange={event => setAcked(event.target.checked)}
            className="mt-0.5 h-4 w-4 flex-none"
          />
          <span className="text-xs leading-relaxed text-ink">
            我已知晓：删除考试不可撤销，并影响 {examineeCount} 名考生数据与导出记录。
          </span>
        </label>
      </div>
    </Modal>
  )
}

export default function SettingsPage() {
  const { role, stage, records, examinees, configs, configUsage, navigate, pushToast } = useApp()
  const [examName, setExamName] = useState(EXAM.name)
  const [nameOpen, setNameOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const ownerSupervisor = SUPERVISORS.find(item => item.name === EXAM.owner)
  const ownerHint = ownerSupervisor
    ? `${ownerSupervisor.role} · ${CURRENT_USERS.owner.sub}`
    : CURRENT_USERS.owner.sub

  const defaultConfig = configs.find(item => item.isDefault) ?? configs[0]
  const configLine = configs.length > 0
    ? configs
        .map(cfg => `${cfg.name}（${configUsage[cfg.id] ?? cfg.assignedIds.length} 人）`)
        .join('、')
    : '暂无配置单'
  const recordingLine = defaultConfig
    ? `${defaultConfig.recording ? '开启录制' : '未开启录制'} · ${defaultConfig.videoRoles.join('、')}`
    : '—'
  const checkInLine = DEFAULT_CHECK_IN.enable
    ? `开考前 ${DEFAULT_CHECK_IN.beforeMinutes} 分钟开放签到`
    : '未开启签到'
  const allowedVersions = Array.from(new Set(ROOMS.flatMap(room => room.allowedVersions)))
  const versionSignatures = ROOMS.map(room => [...room.allowedVersions].sort().join('|'))
  const versionsUniform = new Set(versionSignatures).size <= 1
  const entranceUrl = `https://oms.pintu.edu.cn/exams/${EXAM.id}/landing`

  const isAdmin = role === 'admin'
  const roomCount = ROOMS.length
  const roomNames = ROOMS.map(room => room.name).join('、')
  const blockedBy: 'role' | 'stage' | 'rooms' | null = !isAdmin
    ? 'role'
    : stage === 'live'
      ? 'stage'
      : roomCount > 0
        ? 'rooms'
        : null
  const deleteReason = blockedBy === 'role'
    ? `仅平台管理员可删除考试；当前身份为${CURRENT_USERS[role].label}，如需删除请联系平台管理员。`
    : blockedBy === 'stage'
      ? '考试进行中不可删除；请等待考试结束后再操作。'
      : blockedBy === 'rooms'
        ? `当前仍有 ${roomCount} 个考场（${roomNames}）。需先在「考场与座位」中移除全部考场，才能删除考试。`
        : '当前没有关联考场，可删除本场考试。删除后不可恢复。'

  const handleSaveName = (name: string) => {
    setExamName(name)
    setNameOpen(false)
    pushToast({
      title: '考试名称已更新',
      description: `已更新为「${name}」；本次修改仅影响当前页面展示（原型演示）。`,
      tone: 'success',
    })
  }

  const handleConfirmDelete = () => {
    setConfirmOpen(false)
    pushToast({
      title: '删除考试为原型占位',
      description: '当前原型未接入考试列表，不会真正删除数据；正式版本将移除本场考试并返回考试列表。',
      tone: 'warning',
    })
  }

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="记录与收尾"
        title="考试设置"
        description="修改考试基础信息与危险操作；修改基础信息不会影响正在进行的考试。"
      />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="card self-start lg:col-start-1 lg:row-start-1" aria-labelledby="settings-basic-title">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
            <div>
              <h2 id="settings-basic-title" className="card-title">基本信息</h2>
              <p className="card-desc">考试基础信息；修改名称不会影响正在进行的考试。</p>
            </div>
            <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setNameOpen(true)}>
              编辑名称
            </Button>
          </div>
          <div className="p-5">
            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <div className="kv-label">考试名称</div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className="text-[17px] font-semibold tracking-[-0.01em] text-ink">{examName}</span>
                {examName !== EXAM.name ? <Badge tone="warning">仅本页生效</Badge> : null}
              </div>
              <div className="mt-1 text-[11px] leading-relaxed text-ink-3">
                名称用于本页展示；修改不会改变平台中的考试数据，也不会影响正在进行的考试。
              </div>
            </div>
            <DetailList
              columns={2}
              className="mt-5"
              items={[
                {
                  label: '考试编号',
                  value: (
                    <span className="inline-flex items-center gap-1">
                      <span className="mono text-[13px]">{EXAM.code}</span>
                      <CopyButton value={EXAM.code} label="复制考试编号" className="-my-1" />
                    </span>
                  ),
                  hint: '考试在平台中的唯一编号',
                },
                {
                  label: '考试时间',
                  value: `${EXAM.dateLabel} ${EXAM.timeRange}`,
                  hint: EXAM.timezone,
                },
                { label: '关联题目集', value: EXAM.problemSet },
                { label: '所属考试组', value: EXAM.examGroup },
                {
                  label: '考试负责人',
                  value: (
                    <span className="inline-flex items-center gap-2">
                      <Avatar name={EXAM.owner} size="sm" />
                      {EXAM.owner}
                    </span>
                  ),
                  hint: ownerHint,
                  full: true,
                },
              ]}
            />
          </div>
        </section>

        <section className="card self-start p-5 lg:col-start-2 lg:row-start-1" aria-labelledby="settings-config-title">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="settings-config-title" className="card-title">监考配置摘要</h2>
                <p className="card-desc">当前生效的配置单与客户端要求。</p>
              </div>
              <Link to="/configs" className="link flex-none text-xs">
                查看配置 <ArrowRight size={13} />
              </Link>
            </div>
            <DetailList
              columns={1}
              className="mt-4 gap-y-3.5"
              items={[
                { label: '配置单', value: configLine, hint: `共 ${configs.length} 份配置单生效` },
                { label: '录制与机位', value: recordingLine },
                { label: '签到设置', value: checkInLine },
                {
                  label: '客户端版本',
                  value: allowedVersions.length > 0 ? allowedVersions.join('、') : '—',
                  hint: versionsUniform ? `${ROOMS.length} 个考场允许版本一致` : '各考场允许版本不同，请分别确认',
                },
                {
                  label: '考生端接口',
                  value: <span className="mono text-xs">{EXAM.interfaceType}</span>,
                  hint: '由考试配置决定',
                },
              ]}
            />
        </section>

        <section className="card self-start p-5 lg:col-start-2 lg:row-start-2" aria-labelledby="settings-entry-title">
            <div>
              <h2 id="settings-entry-title" className="card-title">考生入口链接</h2>
              <p className="card-desc">复制后发送给考生；考生通过该地址进入考试入口。</p>
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface-2 p-3">
              <Link2 size={15} className="mt-0.5 flex-none text-ink-3" />
              <code className="mono min-w-0 flex-1 break-words text-[12px] leading-relaxed text-ink-2">
                https://oms.pintu.edu.cn/exams/<wbr />{EXAM.id}/<wbr />landing
              </code>
              <CopyButton value={entranceUrl} label="复制考生入口链接" className="-mr-1 -mt-1" />
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
              链接使用考试 ID（{EXAM.id}），请完整复制后再发送给考生。
            </p>
        </section>

        <section
        className="card self-start overflow-hidden border-danger-border lg:col-start-1 lg:row-start-2"
        aria-labelledby="settings-danger-title"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-[10px] bg-danger-soft text-danger">
              <TriangleAlert size={17} strokeWidth={1.9} />
            </span>
            <div>
              <h2 id="settings-danger-title" className="card-title">危险操作</h2>
              <p className="card-desc">删除考试会清除本场考试的全部数据，且不可撤销。请确认影响范围后再执行。</p>
            </div>
          </div>
          <Badge tone="danger" icon={TriangleAlert}>不可撤销</Badge>
        </div>
        <div className="p-5">
          <div className="rounded-xl border border-danger-border bg-danger-soft p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[13px] font-semibold text-ink">删除考试</h3>
                  <Badge tone="neutral">仅平台管理员可执行</Badge>
                </div>
                <p id="delete-exam-reason" className="mt-1 text-xs leading-relaxed text-ink-2">
                  {deleteReason}
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-3">
                  影响范围：{examinees.length} 名考生数据、本场全部监考动态与导出记录。
                </p>
              </div>
              <div className="flex flex-none flex-wrap items-center gap-2">
                {blockedBy === 'rooms' ? (
                  <Button variant="primary" icon={Map} onClick={() => navigate('/manage')}>
                    前往考场与座位
                  </Button>
                ) : null}
                <Button
                  variant="danger-soft"
                  icon={Trash2}
                  disabled={blockedBy !== null}
                  onClick={() => setConfirmOpen(true)}
                  title={blockedBy ? '暂不可删除考试' : '删除考试'}
                  aria-describedby={blockedBy ? 'delete-exam-reason' : undefined}
                >
                  删除考试
                </Button>
              </div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-3">
            <span className="inline-flex items-center gap-1">
              <Users size={12} />
              考生 {examinees.length} 名
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} />
              考场 {roomCount} 个
            </span>
            <span className="inline-flex items-center gap-1">
              <ClipboardList size={12} />
              监考动态 {records.length} 条
            </span>
          </div>
        </div>
        </section>
      </div>

      {nameOpen ? (
        <RenameExamModal
          currentName={examName}
          onClose={() => setNameOpen(false)}
          onSave={handleSaveName}
        />
      ) : null}
      {confirmOpen && blockedBy === null ? (
        <DeleteExamModal
          examineeCount={examinees.length}
          onClose={() => setConfirmOpen(false)}
          onConfirm={handleConfirmDelete}
        />
      ) : null}
    </div>
  )
}
