import React, { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Info,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { Avatar, Badge, Banner, Button, Field, Modal, cn } from '@/components/ui'
import { ROOMS, type ExamineeRow, type MonitorConfig, type Stage } from '@/lib/data'
import {
  PAY_ACCOUNTS,
  calcAddCharge,
  formatYuan,
  type PayAccountId,
  type RuleChange,
} from './config-helpers'
import { ConfigTypeBadge } from './ConfigBits'

function FieldError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <div id={id} role="alert" className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-danger">
      <CircleAlert size={12} className="mt-0.5 flex-none" />
      <span>{children}</span>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Create config                                                       */
/* ------------------------------------------------------------------ */

export function NewConfigModal({
  configs,
  onClose,
  onCreate,
}: {
  configs: MonitorConfig[]
  onClose: () => void
  onCreate: (name: string, templateId: string) => void
}) {
  const defaultTemplate = configs.find(config => config.isDefault) || configs[0]
  const [name, setName] = useState('')
  const [templateId, setTemplateId] = useState(defaultTemplate?.id || '')
  const [error, setError] = useState<string | null>(null)
  const template = configs.find(config => config.id === templateId) || defaultTemplate

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) {
      setError('请输入配置名称。')
      return
    }
    if (trimmed.length > 24) {
      setError('配置名称最多 24 个字符。')
      return
    }
    onCreate(trimmed, templateId)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="新建配置单"
      description="选择模板创建配置；创建后可继续编辑规则并分配考生。"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" onClick={submit}>创建并继续编辑</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div>
          <Field label="配置名称" required htmlFor="new-config-name" hint="名称会显示在配置列表与监考端；创建后可重命名。">
            <input
              id="new-config-name"
              type="text"
              className="input"
              value={name}
              maxLength={24}
              placeholder="例如：线上单机位"
              aria-invalid={!!error}
              aria-describedby={error ? 'new-config-name-error' : undefined}
              onChange={event => {
                setName(event.target.value)
                if (error) setError(null)
              }}
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  submit()
                }
              }}
            />
          </Field>
          {error ? <FieldError id="new-config-name-error">{error}</FieldError> : null}
        </div>

        <Field
          label="模板"
          htmlFor="new-config-template"
          hint="将复制模板的规则配置；不会复制考生分配。添加考生需在详情页完成收费确认。"
        >
          <select
            id="new-config-template"
            className="select"
            value={templateId}
            onChange={event => setTemplateId(event.target.value)}
          >
            {configs.map(config => (
              <option key={config.id} value={config.id}>
                {config.name}
                {config.isDefault ? '（默认配置）' : '（自定义配置）'}
              </option>
            ))}
          </select>
        </Field>

        {template ? (
          <div className="rounded-xl border border-line bg-surface-2 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">模板规则预览</span>
              <ConfigTypeBadge isDefault={template.isDefault} />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {template.recording ? <Badge tone="success">录制开启</Badge> : <Badge tone="neutral">录制关闭</Badge>}
              <Badge tone="brand">{template.videoRoles.length > 0 ? template.videoRoles.join(' + ') : '未选择视频角色'}</Badge>
              <Badge tone={template.topmostClient ? 'brand' : 'neutral'}>{template.topmostClient ? '独占模式' : '非独占'}</Badge>
              <Badge tone={template.restrictNetwork ? 'warning' : 'neutral'}>{template.restrictNetwork ? '限制网络' : '不限制网络'}</Badge>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-ink-2">
              将复制：登录落地页、域名白名单、音视频与客户端能力、进程与关键词规则。模板的考生分配不会复制，新配置创建后默认没有适用考生。
            </p>
          </div>
        ) : null}
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Rename config                                                       */
/* ------------------------------------------------------------------ */

export function RenameConfigModal({
  config,
  stage,
  onClose,
  onSave,
}: {
  config: MonitorConfig
  stage: Stage
  onClose: () => void
  onSave: (name: string) => void
}) {
  const [value, setValue] = useState(config.name)
  const [error, setError] = useState<string | null>(null)
  const trimmed = value.trim()
  const unchanged = trimmed === config.name.trim()

  const submit = () => {
    if (!trimmed) {
      setError('请输入配置名称。')
      return
    }
    if (trimmed.length > 24) {
      setError('配置名称最多 24 个字符。')
      return
    }
    if (unchanged) {
      onClose()
      return
    }
    onSave(trimmed)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="重命名配置单"
      description={stage === 'live'
        ? '考试进行中：新名称将在下一次心跳后同步到监考端；规则配置不受影响。'
        : '重命名不会修改规则配置；保存后立即在配置列表与监考端生效。'}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" onClick={submit} disabled={!trimmed || unchanged}>保存名称</Button>
        </>
      )}
    >
      <Field
        label="配置名称"
        required
        htmlFor="rename-config-name"
        hint="名称不能为空，最多 24 个字符；保存后立即生效。"
      >
        <input
          id="rename-config-name"
          data-autofocus
          type="text"
          className="input"
          value={value}
          maxLength={24}
          aria-invalid={!!error}
          aria-describedby={error ? 'rename-config-name-error' : undefined}
          onChange={event => {
            setValue(event.target.value)
            if (error) setError(null)
          }}
          onBlur={() => {
            if (!value.trim()) setError('请输入配置名称。')
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') {
              event.preventDefault()
              submit()
            }
          }}
        />
      </Field>
      {error ? <FieldError id="rename-config-name-error">{error}</FieldError> : null}
      {unchanged ? <p className="mt-2 text-[11px] text-ink-3">名称未修改；输入新名称后可保存。</p> : null}
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Delete config                                                       */
/* ------------------------------------------------------------------ */

export function DeleteConfigModal({
  config,
  affectedCount,
  defaultConfigName,
  defaultBefore,
  defaultAfter,
  stage,
  onClose,
  onConfirm,
}: {
  config: MonitorConfig
  affectedCount: number
  defaultConfigName: string
  defaultBefore: number
  defaultAfter: number
  stage: Stage
  onClose: () => void
  onConfirm: () => void
}) {
  const timing = stage === 'live'
    ? `考试进行中：删除将在下一次心跳后生效，这 ${affectedCount} 名考生将按默认配置「${defaultConfigName}」的规则继续考试。`
    : stage === 'ended'
      ? '考试已结束：删除后配置不再出现在配置列表，已归档的监考记录与导出不受影响。'
      : `立即生效：这 ${affectedCount} 名考生将从下一次登录起使用默认配置「${defaultConfigName}」。`

  return (
    <Modal
      open
      onClose={onClose}
      title={`删除配置单「${config.name}」？`}
      description="仅平台管理员可执行删除；删除后不可恢复。"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="danger" icon={Trash2} onClick={onConfirm}>确认删除配置</Button>
        </>
      )}
    >
      <div className="space-y-3">
        <Banner
          tone="danger"
          icon={AlertTriangle}
          title={affectedCount > 0
            ? `删除后，使用该配置的 ${affectedCount} 名考生将自动回到默认配置，删除不可恢复。`
            : '当前没有考生使用该配置；删除不可恢复。'}
        >
          {affectedCount > 0
            ? `这 ${affectedCount} 名考生不会被移除出考试，而是自动改用默认配置「${defaultConfigName}」的规则。`
            : '删除后该配置单将从配置列表中移除，且无法恢复。'}
        </Banner>

        <dl className="rounded-xl border border-line bg-surface-2 px-4 py-2 text-[12px]">
          <div className="flex items-start justify-between gap-4 border-b border-line py-2">
            <dt className="flex-none text-ink-2">配置单</dt>
            <dd className="flex flex-wrap items-center justify-end gap-2 text-right font-medium text-ink">
              {config.name}
              <ConfigTypeBadge />
            </dd>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-line py-2">
            <dt className="flex-none text-ink-2">当前适用考生</dt>
            <dd className="num font-medium text-ink">{affectedCount} 人</dd>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-line py-2">
            <dt className="flex-none text-ink-2">删除后默认配置</dt>
            <dd className="num text-right font-medium text-ink">{defaultBefore} 人 → {defaultAfter} 人</dd>
          </div>
          <div className="flex items-start justify-between gap-4 py-2">
            <dt className="flex-none text-ink-2">生效时间</dt>
            <dd className="text-right font-medium text-ink">
              {stage === 'live' ? '下一次心跳后' : stage === 'ended' ? '立即生效（不影响归档）' : '立即生效'}
            </dd>
          </div>
        </dl>

        <div className="flex items-start gap-2 rounded-xl border border-amber-border bg-amber-soft px-3.5 py-3 text-[11px] leading-relaxed text-amber-ink">
          <Info size={14} className="mt-0.5 flex-none" />
          <span>{timing}</span>
        </div>

        <p className="text-[11px] leading-relaxed text-ink-3">
          如需继续使用类似规则，建议先新建配置并完成考生分配，再删除当前配置。删除操作不可撤销。
        </p>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Add examinees (step 1 select → step 2 billing confirmation)         */
/* ------------------------------------------------------------------ */

function StepIndicator({ step }: { step: 1 | 2 }) {
  return (
    <ol className="mb-4 flex items-center gap-2 text-[11px]" aria-label="添加考生步骤">
      <li className="flex items-center gap-1.5">
        <span className={cn('inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold', step === 1 ? 'bg-brand text-ink-inverse' : 'bg-brand-soft text-brand-ink')}>
          {step > 1 ? <Check size={11} /> : '1'}
        </span>
        <span className={cn('font-medium', step === 1 ? 'text-ink' : 'text-ink-2')}>选择考生</span>
      </li>
      <li aria-hidden className="h-px w-6 bg-line-strong" />
      <li className="flex items-center gap-1.5">
        <span className={cn('inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold', step === 2 ? 'bg-brand text-ink-inverse' : 'bg-surface-3 text-ink-2')}>2</span>
        <span className={cn('font-medium', step === 2 ? 'text-ink' : 'text-ink-2')}>收费确认</span>
      </li>
    </ol>
  )
}

export function AddExamineesModal({
  config,
  available,
  otherAssignedCount,
  defaultConfigName,
  stage,
  onClose,
  onConfirm,
}: {
  config: MonitorConfig
  available: ExamineeRow[]
  otherAssignedCount: number
  defaultConfigName: string
  stage: Stage
  onClose: () => void
  onConfirm: (examineeIds: string[], account: PayAccountId) => void
}) {
  const [step, setStep] = useState<1 | 2>(1)
  const [query, setQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [account, setAccount] = useState<PayAccountId>('org')

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = normalizedQuery
    ? available.filter(row => row.name.toLowerCase().includes(normalizedQuery) || row.username.toLowerCase().includes(normalizedQuery))
    : available
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])
  const selectedRows = available.filter(row => selectedSet.has(row.id))
  const allFilteredSelected = filtered.length > 0 && filtered.every(row => selectedSet.has(row.id))
  const charge = calcAddCharge(selectedIds.length)
  const selectedAccount = PAY_ACCOUNTS.find(item => item.id === account) || PAY_ACCOUNTS[0]
  const selectedNames = selectedRows.map(row => row.name)
  const namesSummary = selectedNames.length > 4
    ? `${selectedNames.slice(0, 4).join('、')} 等 ${selectedNames.length} 人`
    : selectedNames.join('、')

  const roomName = (roomId: ExamineeRow['roomId']) => (roomId ? ROOMS.find(room => room.id === roomId)?.name || '未知考场' : '未安排')
  const toggle = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]))
  }
  const toggleAllFiltered = () => {
    const ids = filtered.map(row => row.id)
    setSelectedIds(prev => (allFilteredSelected ? prev.filter(id => !ids.includes(id)) : Array.from(new Set([...prev, ...ids]))))
  }

  const title = `添加考生到「${config.name}」`
  const description = step === 1
    ? '搜索并勾选需要应用本配置的考生；仅列出当前使用默认配置的考生。'
    : '请核对本次调整的考生、费用与扣款账户；确认后才会写入配置并计费。'

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description={description}
      size="lg"
      footer={step === 1 ? (
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" iconRight={ArrowRight} disabled={selectedIds.length === 0} onClick={() => setStep(2)}>
            下一步：确认费用
          </Button>
        </>
      ) : (
        <>
          <Button variant="secondary" icon={ArrowLeft} onClick={() => setStep(1)}>上一步</Button>
          <Button variant="primary" icon={Check} onClick={() => onConfirm(selectedIds, account)}>
            {charge.payable > 0 ? `确认支付 ${formatYuan(charge.payable)} 并添加` : `确认添加（应付 ${formatYuan(charge.payable)}）`}
          </Button>
        </>
      )}
    >
      <StepIndicator step={step} />

      {step === 1 ? (
        <div>
          <Banner tone="brand" icon={Info}>
            添加后，入选考生将使用「{config.name}」的规则，并从默认配置「{defaultConfigName}」中移出。收费确认完成后才会写入配置。
          </Banner>

          <div className="relative mt-4">
            <label htmlFor="add-examinee-search" className="sr-only">搜索考生姓名或考号</label>
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              id="add-examinee-search"
              type="text"
              inputMode="search"
              className="input pl-9 pr-9"
              placeholder="搜索姓名或考号"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
            {query ? (
              <button
                type="button"
                aria-label="清除搜索"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink"
              >
                <X size={13} />
              </button>
            ) : null}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-3">
            可添加 {available.length} 人（当前使用默认配置）。{otherAssignedCount > 0 ? `另有 ${otherAssignedCount} 名考生已分配至具名配置（含本配置），不在本次可选择范围内。` : ''}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-2">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--brand)]"
                checked={allFilteredSelected}
                disabled={filtered.length === 0}
                onChange={toggleAllFiltered}
              />
              全选当前结果（{filtered.length} 人）
            </label>
            {query && filtered.length !== available.length ? (
              <span className="text-[11px] text-ink-3">筛选出 {filtered.length} / {available.length} 人</span>
            ) : null}
          </div>

          <div className="scroll-thin mt-2 max-h-[min(320px,40vh)] overflow-y-auto rounded-xl border border-line">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                <Search size={20} className="text-ink-3" />
                <div className="text-[13px] font-medium text-ink">{available.length === 0 ? '没有可添加的考生' : '没有匹配的考生'}</div>
                <p className="max-w-xs text-[11px] leading-relaxed text-ink-2">
                  {available.length === 0
                    ? '所有考生均已分配至具名配置；如需调整，请先从对应配置中移出考生。'
                    : `未找到姓名或考号包含「${query.trim()}」的考生。`}
                </p>
                {query.trim() ? (
                  <Button variant="secondary" size="xs" onClick={() => setQuery('')}>清除搜索</Button>
                ) : null}
              </div>
            ) : (
              <div className="divide-y divide-line" role="group" aria-label="可添加考生列表">
                {filtered.map(row => {
                  const checked = selectedSet.has(row.id)
                  return (
                    <label
                      key={row.id}
                      className={cn('flex cursor-pointer items-start gap-3 px-3 py-2.5 transition-colors', checked ? 'bg-brand-soft' : 'hover:bg-surface-2')}
                    >
                      <input
                        type="checkbox"
                        className="mt-1 h-4 w-4 flex-none accent-[var(--brand)]"
                        checked={checked}
                        onChange={() => toggle(row.id)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-[13px] font-medium text-ink">{row.name}</span>
                          <span className="mono text-[11px] text-ink-2">{row.username}</span>
                          <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[10px] text-ink-2">当前：{defaultConfigName}</span>
                        </span>
                        <span className="mt-0.5 block text-[11px] text-ink-3">
                          {roomName(row.roomId)}
                          {row.seat !== null ? ` · 座位 #${row.seat}` : ' · 未安排座位'}
                          {row.group ? ` · ${row.group}` : ''}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-ink-2">
                已选 <span className="num text-[14px] font-semibold text-ink">{selectedIds.length}</span> 人
              </span>
              {selectedIds.length > 0 ? (
                <span className="text-[11px] text-ink-3">{namesSummary}</span>
              ) : (
                <span className="text-[11px] text-ink-3">至少选择 1 名考生</span>
              )}
            </div>
            {selectedIds.length > 0 ? (
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-[11px] font-medium text-brand transition-colors hover:text-brand-hover"
              >
                清空已选
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-xl border border-line bg-surface-2 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-ink">本次调整考生（{selectedIds.length} 人）</span>
              <span className="text-[11px] text-ink-2">{defaultConfigName} → {config.name}</span>
            </div>
            <div className="scroll-thin mt-2 flex max-h-[92px] flex-wrap gap-1.5 overflow-y-auto">
              {selectedRows.map(row => (
                <span key={row.id} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] text-ink">
                  <span>{row.name}</span>
                  <span className="mono text-[10px] text-ink-3">{row.username}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-semibold text-ink">费用明细</h3>
              <Badge tone="brand">按人计费</Badge>
            </div>
            <dl className="mt-3 space-y-2 text-[12px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-2">监考服务费（{formatYuan(charge.unitPrice)} / 人 × {charge.count} 人）</dt>
                <dd className="num flex-none font-medium text-ink">{formatYuan(charge.subtotal)}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-ink-2">单位资源包抵扣（剩余 {charge.packageRemaining} 个名额，本次抵扣 {charge.deductedCount} 个）</dt>
                <dd className="num flex-none font-medium text-success">-{formatYuan(charge.deductedAmount)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
                <dt className="font-semibold text-ink">本次应付</dt>
                <dd className="num text-[16px] font-semibold text-ink">{formatYuan(charge.payable)}</dd>
              </div>
            </dl>
            {charge.payable === 0 ? (
              <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-success">
                <CheckCircle2 size={13} className="mt-0.5 flex-none" />
                <span>单位套餐覆盖，本次应付 ¥0.00；不会产生实际扣款。</span>
              </p>
            ) : (
              <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-ink">
                <Info size={13} className="mt-0.5 flex-none" />
                <span>超出资源包名额 {charge.beyondQuota} 人，超出部分 {formatYuan(charge.payable)} 将从所选账户扣款。</span>
              </p>
            )}
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-3">单价与资源包余额为原型演示数据；实际费用以账单页为准。</p>
          </div>

          <fieldset>
            <legend className="label">扣款账户</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {PAY_ACCOUNTS.map(item => {
                const active = account === item.id
                return (
                  <label
                    key={item.id}
                    className={cn(
                      'flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors',
                      active ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:border-line-strong',
                    )}
                  >
                    <input
                      type="radio"
                      name="pay-account"
                      value={item.id}
                      className="mt-0.5 h-4 w-4 flex-none accent-[var(--brand)]"
                      checked={active}
                      onChange={() => setAccount(item.id)}
                    />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-ink">{item.label}</span>
                      <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-2">{item.detail}</span>
                    </span>
                  </label>
                )
              })}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-3">
              {charge.payable === 0
                ? '本次应付 ¥0.00，账户仅作演示记录，不会实际扣款。'
                : `确认后将从「${selectedAccount.label}」扣款 ${formatYuan(charge.payable)}（原型演示，不会真实扣款）。`}
            </p>
          </fieldset>

          <Banner
            tone={stage === 'live' ? 'warning' : 'brand'}
            icon={stage === 'live' ? AlertTriangle : Info}
            title={stage === 'live' ? '考试进行中' : '确认后生效'}
          >
            {stage === 'live'
              ? `确认后，这 ${selectedIds.length} 名考生将在下一次心跳后切换为「${config.name}」规则，并从默认配置移出；请确认不影响其正在进行的考试。`
              : `确认后，这 ${selectedIds.length} 名考生将立即使用「${config.name}」规则，并从默认配置「${defaultConfigName}」移出。如需重新加入，需再次完成收费确认。`}
          </Banner>
        </div>
      )}
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Remove examinee                                                     */
/* ------------------------------------------------------------------ */

export function RemoveExamineeModal({
  examinee,
  config,
  defaultConfigName,
  stage,
  onClose,
  onConfirm,
}: {
  examinee: ExamineeRow
  config: MonitorConfig
  defaultConfigName: string
  stage: Stage
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title={`将「${examinee.name}」移出本配置？`}
      description="移出后，该考生将自动回到默认配置，并从本配置的适用名单中移除。"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="danger-soft" onClick={onConfirm}>确认移出</Button>
        </>
      )}
    >
      <div className="space-y-3">
        <Banner
          tone="info"
          icon={Info}
          title={`${examinee.name}（${examinee.username}）将回到默认配置「${defaultConfigName}」`}
        >
          {stage === 'live'
            ? '考试进行中：移出将在下一次心跳后生效，该考生随后按默认配置规则继续考试。'
            : stage === 'ended'
              ? '考试已结束：无法调整适用考生。'
              : '立即生效：该考生从下一次登录起按默认配置规则参加考试。'}
        </Banner>

        <dl className="rounded-xl border border-line bg-surface-2 px-4 py-2 text-[12px]">
          <div className="flex items-start justify-between gap-4 border-b border-line py-2">
            <dt className="flex-none text-ink-2">考生</dt>
            <dd className="flex items-center gap-2 font-medium text-ink">
              <Avatar name={examinee.name} size="sm" />
              <span>{examinee.name}</span>
              <span className="mono text-[11px] font-normal text-ink-3">{examinee.username}</span>
            </dd>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-line py-2">
            <dt className="flex-none text-ink-2">当前配置</dt>
            <dd className="text-right font-medium text-ink">{config.name}</dd>
          </div>
          <div className="flex items-start justify-between gap-4 border-b border-line py-2">
            <dt className="flex-none text-ink-2">移出后</dt>
            <dd className="text-right font-medium text-ink">默认配置「{defaultConfigName}」</dd>
          </div>
          <div className="flex items-start justify-between gap-4 py-2">
            <dt className="flex-none text-ink-2">生效时间</dt>
            <dd className="text-right font-medium text-ink">{stage === 'live' ? '下一次心跳后' : '立即生效'}</dd>
          </div>
        </dl>

        <p className="text-[11px] leading-relaxed text-ink-3">
          本次移出不产生新的费用；如需重新加入本配置，需再次添加并完成收费确认。移出不会影响该考生已产生的监考记录。
        </p>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Live save confirmation                                              */
/* ------------------------------------------------------------------ */

export function SaveRulesConfirmModal({
  configName,
  changes,
  affectedCount,
  onClose,
  onConfirm,
}: {
  configName: string
  changes: RuleChange[]
  affectedCount: number
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title="考试进行中，确认保存修改？"
      description={`保存后规则立即写入；修改将在下一次心跳后影响正在考试的 ${affectedCount} 名考生。`}
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" icon={Check} onClick={onConfirm} disabled={changes.length === 0}>确认保存修改</Button>
        </>
      )}
    >
      <div className="space-y-3">
        <Banner
          tone="warning"
          icon={AlertTriangle}
          title={`将影响正在考试的 ${affectedCount} 名考生`}
        >
          修改将在下一次心跳后生效，可能改变考生当前的录制、网络访问或客户端限制。若配置有误，需再次修改并保存，期间考生可能已按错误规则作答或录制。
        </Banner>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-ink">变更摘要（{changes.length} 项）</h3>
            <span className="truncate text-[11px] text-ink-3">{configName}</span>
          </div>
          <ul className="scroll-thin max-h-[240px] divide-y divide-line overflow-y-auto rounded-xl border border-line bg-surface">
            {changes.map(change => (
              <li key={change.key} className="px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-ink-2">{change.label}</div>
                <div className="mt-1 flex flex-wrap items-start gap-x-2 gap-y-1 text-[12.5px] leading-relaxed">
                  <span className="min-w-0 break-words text-ink-2 line-through decoration-ink-3">{change.from}</span>
                  <ArrowRight size={13} className="mt-0.5 flex-none text-ink-3" />
                  <span className="min-w-0 break-words font-medium text-ink">{change.to}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[11px] leading-relaxed text-ink-3">
          已交卷的考生不再受影响；尚未登录的考生在登录后将直接使用新规则。保存后如需回退，请重新编辑并保存。
        </p>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Leave page with unsaved changes                                     */
/* ------------------------------------------------------------------ */

export function LeaveConfirmModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="放弃未保存的更改？"
      description="当前配置有尚未保存的规则修改，离开后这些修改将丢失。"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>继续编辑</Button>
          <Button variant="danger-soft" onClick={onConfirm}>放弃并返回</Button>
        </>
      )}
    >
      <p className="text-[12px] leading-relaxed text-ink-2">
        已保存的规则不会受到影响；本次未保存的修改将不会生效。
      </p>
    </Modal>
  )
}
