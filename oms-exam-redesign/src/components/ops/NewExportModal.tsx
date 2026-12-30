import React, { useId, useMemo, useRef, useState } from 'react'
import {
  Check,
  CheckCircle2,
  CircleAlert,
  FileDown,
  ListChecks,
  Lock,
} from 'lucide-react'
import { EXPORT_TYPES, ROOMS, type ExamineeRow, type Stage } from '@/lib/data'
import { Avatar, Badge, Banner, Button, Field, Modal, cn } from '@/components/ui'
import {
  EXPORT_TYPE_META,
  getExportAvailabilityLabel,
  getExportStageLabel,
  getExportTypesForStage,
  isExportTypeAvailable,
  type ExportTypeDef,
} from './exportMeta'

export interface NewExportPayload {
  type: ExportTypeDef
  examinee?: ExamineeRow
}

/** 支持真实考号（如 20260001）与原型简写（e01 / e1），返回匹配到的考生。 */
function matchExaminee(input: string, examinees: ExamineeRow[]): ExamineeRow | undefined {
  const token = input.trim().split(/\s+/)[0] ?? ''
  if (!token) return undefined
  const idMatch = token.toLowerCase().match(/^e0*(\d{1,2})$/)
  if (idMatch) {
    const id = `e${idMatch[1].padStart(2, '0')}`
    return examinees.find(item => item.id === id)
  }
  return examinees.find(item => item.username === token)
}

export function NewExportModal({
  stage,
  examinees,
  onClose,
  onSubmit,
}: {
  stage: Stage
  examinees: ExamineeRow[]
  onClose: () => void
  onSubmit: (payload: NewExportPayload) => void
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const radioName = `export-type-${uid}`
  const formId = `export-form-${uid}`
  const examineeFieldId = `export-examinee-${uid}`
  const examineeErrorId = `export-examinee-error-${uid}`

  const availableTypes = useMemo(() => getExportTypesForStage(stage), [stage])
  const [typeId, setTypeId] = useState<string>(() => availableTypes[0]?.id ?? '')
  const [examineeInput, setExamineeInput] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [touched, setTouched] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const selectedType = availableTypes.find(type => type.id === typeId)
  const needsExaminee = selectedType?.id === 'OMS_EXAMINEE_RECORD'
  const matchedExaminee = matchExaminee(examineeInput, examinees)
  const examineeError = needsExaminee
    ? !examineeInput.trim()
      ? '请输入考生考号。'
      : !matchedExaminee
        ? '未找到对应考生，请输入 20260001–20260030 或 e01–e30（如 20260001 张三）。'
        : null
    : null
  const showExamineeError = !!examineeError && (submitted || touched)

  const matchedRoom = matchedExaminee?.roomId ? ROOMS.find(room => room.id === matchedExaminee.roomId) : undefined
  const matchedLocation = matchedExaminee
    ? matchedRoom
      ? `${matchedRoom.name}${matchedExaminee.seat ? ` · 座位 #${matchedExaminee.seat}` : ''}`
      : '未分配考场'
    : ''

  let rangeText = '请选择导出类型。'
  if (selectedType?.id === 'OMS_EXAM_RECORD') {
    rangeText = `导出本场全部 ${ROOMS.length} 个考场与 ${examinees.length} 名考生的监考动态、告警与处置结果，不含截图文件。`
  } else if (selectedType?.id === 'OMS_EXAM_LOGIN_RECORD') {
    rangeText = `导出全部 ${examinees.length} 名考生的登录申请、审核结果与登录时间。`
  } else if (selectedType?.id === 'OMS_EXAMINEE_RECORD') {
    rangeText = matchedExaminee
      ? `仅导出 ${matchedExaminee.name}（考号 ${matchedExaminee.username} · ${matchedLocation}）的监考记录、答题与告警信息。`
      : '仅导出 1 名指定考生的监考记录、答题与告警信息；请先填写正确的考号。'
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!selectedType || !isExportTypeAvailable(selectedType, stage)) return
    setSubmitted(true)
    if (needsExaminee && examineeError) {
      setTouched(true)
      inputRef.current?.focus()
      return
    }
    onSubmit({ type: selectedType, examinee: needsExaminee ? matchedExaminee : undefined })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="新建导出"
      description="选择导出类型并确认范围；任务生成后可在导出列表下载。"
      size="md"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" type="submit" form={formId} icon={FileDown} disabled={!selectedType}>
            开始导出
          </Button>
        </>
      )}
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        <fieldset>
          <legend className="label">导出类型</legend>
          <div className="space-y-2.5">
            {EXPORT_TYPES.map(type => {
              const available = isExportTypeAvailable(type, stage)
              const selected = type.id === typeId
              const meta = EXPORT_TYPE_META[type.id]
              const TypeIcon = meta.icon
              return (
                <label key={type.id} className={cn('block', available ? 'cursor-pointer' : 'cursor-not-allowed')}>
                  <input
                    type="radio"
                    name={radioName}
                    value={type.id}
                    checked={selected}
                    disabled={!available}
                    data-autofocus={selected ? '' : undefined}
                    onChange={() => {
                      setTypeId(type.id)
                      setSubmitted(false)
                      setTouched(false)
                    }}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-3.5 transition-colors',
                      'peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-surface',
                      selected
                        ? 'border-brand bg-brand-soft'
                        : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2',
                      !available && 'border-line bg-surface-2 opacity-60 hover:border-line hover:bg-surface-2',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-1 inline-flex h-4 w-4 flex-none items-center justify-center rounded-full border transition-colors',
                        selected ? 'border-brand bg-brand' : 'border-line-strong bg-surface',
                      )}
                    >
                      {selected ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                    </span>
                    <span
                      className={cn(
                        'inline-flex h-9 w-9 flex-none items-center justify-center rounded-[10px]',
                        selected ? 'bg-surface text-brand' : 'bg-surface-3 text-ink-2',
                      )}
                    >
                      <TypeIcon size={17} strokeWidth={1.9} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-ink">{type.name}</span>
                        <Badge tone={available ? 'neutral' : 'warning'} icon={available ? Check : Lock}>
                          {getExportAvailabilityLabel(type, stage)}
                        </Badge>
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-ink-2">{type.desc}</span>
                      <span className="mt-1.5 block text-[11px] text-ink-3">
                        可用阶段：{getExportStageLabel(type)}
                        {!available && type.availableFrom === 'ended' ? ' · 考试进行中暂不可导出' : ''}
                      </span>
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        {needsExaminee ? (
          <div>
            <Field
              label="考生考号"
              required
              htmlFor={examineeFieldId}
              hint="输入真实考号（如 20260001）或简写 e01，例如 20260001（张三）；仅支持单个考生。"
            >
              <div className="relative">
                <input
                  ref={inputRef}
                  id={examineeFieldId}
                  type="text"
                  inputMode="text"
                  autoComplete="off"
                  placeholder="例如 20260001 或 e01"
                  value={examineeInput}
                  onChange={event => setExamineeInput(event.target.value)}
                  onBlur={() => {
                    if (needsExaminee) setTouched(true)
                  }}
                  required
                  aria-invalid={showExamineeError || undefined}
                  aria-describedby={showExamineeError ? examineeErrorId : undefined}
                  className={cn('input pr-9', showExamineeError && 'border-danger focus:border-danger')}
                />
                {matchedExaminee && !showExamineeError ? (
                  <CheckCircle2 size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-success" />
                ) : null}
              </div>
            </Field>
            {showExamineeError ? (
              <p id={examineeErrorId} role="alert" className="mt-1.5 flex items-start gap-1 text-[11px] font-medium text-danger">
                <CircleAlert size={13} className="mt-px flex-none" />
                {examineeError}
              </p>
            ) : null}
            {matchedExaminee && !showExamineeError ? (
              <div className="mt-2 flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2 text-xs text-ink-2">
                <Avatar name={matchedExaminee.name} size="sm" />
                <span className="min-w-0">
                  将导出：<span className="font-semibold text-ink">{matchedExaminee.name}</span>
                  <span className="text-ink-3">（考号 {matchedExaminee.username} · {matchedLocation}）</span>
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        <Banner tone="neutral" icon={ListChecks} title="导出范围">
          <p>{rangeText}</p>
          <p className="mt-1 text-[11px] opacity-80">提交后任务会出现在导出列表中，生成约需 2 秒（原型演示）。</p>
        </Banner>
      </form>
    </Modal>
  )
}
