import React, { useMemo, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock,
  Globe,
  Info,
  ListFilter,
  Lock,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserRoundCheck,
  Users,
  Video,
  X,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import {
  CAPABILITY_ROWS,
  CURRENT_USERS,
  DEFAULT_CONFIG_ID,
  EXAM,
  ROOMS,
  STAGE_META,
  getConfigExaminees,
  type ExamineeRow,
  type MonitorConfig,
  type Stage,
} from '@/lib/data'
import {
  Avatar,
  BackLink,
  Badge,
  Banner,
  Button,
  EmptyState,
  Field,
  PageHeader,
  Switch,
  Tabs,
  cn,
  type TabItem,
} from '@/components/ui'
import { ConfigTypeBadge, ExamineeStatusBadge } from '@/components/config-landing/ConfigBits'
import {
  AddExamineesModal,
  DeleteConfigModal,
  LeaveConfirmModal,
  RemoveExamineeModal,
  RenameConfigModal,
  SaveRulesConfirmModal,
} from '@/components/config-landing/ConfigDialogs'
import {
  PAY_ACCOUNTS,
  VIDEO_ROLE_OPTIONS,
  calcAddCharge,
  configWithRuleDraft,
  diffRuleDrafts,
  formatYuan,
  getConfigUpdatedAt,
  markConfigUpdated,
  parseListLines,
  ruleDraftFromConfig,
  validateRuleDraft,
  type PayAccountId,
  type RuleDraft,
  type VideoRole,
} from '@/components/config-landing/config-helpers'

/* ------------------------------------------------------------------ */
/* Local pieces                                                        */
/* ------------------------------------------------------------------ */

function FieldError({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <div id={id} role="alert" className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-danger">
      <CircleAlert size={12} className="mt-0.5 flex-none" />
      <span>{children}</span>
    </div>
  )
}

function RuleSection({
  id,
  icon: Icon,
  title,
  description,
  changed,
  children,
}: {
  id: string
  icon: LucideIcon
  title: string
  description?: string
  changed?: boolean
  children: React.ReactNode
}) {
  const headingId = `${id}-heading`
  return (
    <section className="card" aria-labelledby={headingId}>
      <div className="flex items-start gap-3 p-4 pb-0 sm:p-5 sm:pb-0">
        <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-brand-soft text-brand-ink">
          <Icon size={16} strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={headingId} className="card-title">{title}</h2>
            {changed ? <Badge tone="warning">已修改</Badge> : null}
          </div>
          {description ? <p className="card-desc">{description}</p> : null}
        </div>
      </div>
      <div className="p-4 pt-4 sm:p-5 sm:pt-4">{children}</div>
    </section>
  )
}

function CapabilityReadOnlyList() {
  const [expanded, setExpanded] = useState<string[]>([])
  const toggle = (name: string) => {
    setExpanded(prev => (prev.includes(name) ? prev.filter(item => item !== name) : [...prev, name]))
  }
  return (
    <div className="rounded-xl border border-line bg-surface-2 p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-ink">默认开启的检测能力</div>
          <div className="mt-0.5 text-[11px] leading-relaxed text-ink-2">由平台统一默认开启，本页仅展示，不可关闭。</div>
        </div>
        <Badge tone="neutral" icon={Lock}>只读</Badge>
      </div>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[10px] border border-line bg-surface">
        {CAPABILITY_ROWS.map((row, index) => {
          const open = expanded.includes(row.name)
          const descId = `capability-desc-${index}`
          return (
            <li key={row.name} className="px-3 py-2.5">
              <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                <div className="flex min-w-0 items-center gap-2">
                  <CheckCircle2 size={14} className="flex-none text-success" />
                  <span className="text-[12.5px] font-medium text-ink">{row.name}</span>
                </div>
                <div className="flex flex-none items-center gap-2">
                  <Badge tone="success">{row.state}</Badge>
                  <button
                    type="button"
                    onClick={() => toggle(row.name)}
                    aria-expanded={open}
                    aria-controls={descId}
                    className="inline-flex items-center gap-0.5 text-[11px] font-medium text-brand transition-colors hover:text-brand-hover"
                  >
                    {open ? '收起' : '查看说明'}
                    <ChevronDown size={11} className={cn('transition-transform', open && 'rotate-180')} />
                  </button>
                </div>
              </div>
              {open ? <p id={descId} className="mt-1.5 pl-6 text-[11px] leading-relaxed text-ink-2">{row.desc}</p> : null}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
        如需调整检测能力，请联系平台管理员；本场考试不提供关闭入口，避免误操作导致监考失效。
      </p>
    </div>
  )
}

function ExamineeRoster({
  rows,
  stage,
  isDefault,
  readOnly,
  onRemove,
}: {
  rows: ExamineeRow[]
  stage: Stage
  isDefault: boolean
  readOnly: boolean
  onRemove: (row: ExamineeRow) => void
}) {
  const roomName = (roomId: ExamineeRow['roomId']) => (roomId ? ROOMS.find(room => room.id === roomId)?.name || '未知考场' : '未安排')
  const removeButton = (row: ExamineeRow) => (
    <Button
      variant="ghost"
      size="xs"
      onClick={() => onRemove(row)}
      disabled={readOnly}
      title={readOnly ? '考试已结束，无法调整适用考生' : `将 ${row.name} 移出本配置`}
      aria-label={`将 ${row.name} 移出本配置`}
      className="text-danger hover:bg-danger-soft hover:text-danger"
    >
      移出
    </Button>
  )

  return (
    <>
      <div className="table-wrap hidden border-t border-line md:block">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">考生</th>
              <th scope="col">考号</th>
              <th scope="col">考场</th>
              <th scope="col">座位</th>
              <th scope="col">状态</th>
              {!isDefault ? <th scope="col" className="text-right">操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.id}>
                <td>
                  <div className="flex items-center gap-2.5">
                    <Avatar name={row.name} size="sm" />
                    <div className="min-w-0">
                      <div className="font-medium text-ink">{row.name}</div>
                      <div className="text-[11px] text-ink-3">{row.group}</div>
                    </div>
                  </div>
                </td>
                <td><span className="mono text-[12px] text-ink-2">{row.username}</span></td>
                <td>{row.roomId ? <span className="text-ink">{roomName(row.roomId)}</span> : <span className="text-amber-ink">未安排</span>}</td>
                <td><span className="num">{row.seat !== null ? `#${row.seat}` : '—'}</span></td>
                <td><ExamineeStatusBadge row={row} stage={stage} /></td>
                {!isDefault ? <td className="text-right">{removeButton(row)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line border-t border-line md:hidden" aria-label="适用考生列表">
        {rows.map(row => (
          <li key={row.id} className="flex items-start gap-3 px-4 py-3">
            <Avatar name={row.name} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[13px] font-medium text-ink">{row.name}</span>
                <span className="mono text-[11px] text-ink-2">{row.username}</span>
                <ExamineeStatusBadge row={row} stage={stage} />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-2">
                <span>{row.roomId ? roomName(row.roomId) : '未安排考场'}</span>
                <span className="text-ink-3">·</span>
                <span>{row.seat !== null ? `座位 #${row.seat}` : '未安排座位'}</span>
                {row.group ? (
                  <>
                    <span className="text-ink-3">·</span>
                    <span>{row.group}</span>
                  </>
                ) : null}
              </div>
            </div>
            {!isDefault ? <div className="flex-none">{removeButton(row)}</div> : null}
          </li>
        ))}
      </ul>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Page entry                                                          */
/* ------------------------------------------------------------------ */

export default function ConfigDetailPage({ configId }: { configId?: string }) {
  const { configs, navigate } = useApp()
  const config = configs.find(item => item.id === configId)

  if (!config) {
    return (
      <div className="page-wrap pb-24">
        <BackLink label="返回监考配置" onClick={() => navigate('/configs')} />
        <PageHeader
          eyebrow="监考配置"
          title="配置不存在"
          description={configId ? `未找到配置「${configId}」。该配置可能已被删除，或链接有误。` : '未指定配置单编号，请从监考配置列表进入。'}
        />
        <div className="card p-6 md:p-10">
          <EmptyState
            icon={SlidersHorizontal}
            title="未找到对应配置"
            description="该配置可能已被删除，或链接有误。请返回监考配置列表重新选择；删除配置不会影响已归档的监考记录。"
            action={<Button variant="primary" icon={ArrowLeft} onClick={() => navigate('/configs')}>返回监考配置</Button>}
          />
        </div>
      </div>
    )
  }

  return <ConfigDetailView config={config} />
}

function ConfigDetailView({ config }: { config: MonitorConfig }) {
  const {
    configs,
    examinees,
    role,
    stage,
    navigate,
    updateConfig,
    deleteConfig,
    addExamineesToConfig,
    removeExamineeFromConfig,
    pushToast,
  } = useApp()

  const [tab, setTab] = useState<'rules' | 'examinees'>('rules')
  const [draft, setDraft] = useState<RuleDraft>(() => ruleDraftFromConfig(config))
  const [renameOpen, setRenameOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<ExamineeRow | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const readOnly = stage === 'ended'
  const isDefault = !!config.isDefault
  const defaultConfig = configs.find(item => item.isDefault) || configs[0]
  const defaultConfigName = defaultConfig?.name || '默认配置'
  const defaultConfigId = defaultConfig?.id || DEFAULT_CONFIG_ID
  const roleLabel = CURRENT_USERS[role]?.label || '当前用户'
  const stageLabel = STAGE_META[stage]?.label || ''

  const examineesForConfig = useMemo(() => getConfigExaminees(configs, examinees, config.id), [configs, examinees, config.id])
  const defaultExaminees = useMemo(() => getConfigExaminees(configs, examinees, defaultConfigId), [configs, examinees, defaultConfigId])
  const affectedCount = examineesForConfig.length
  const defaultCount = defaultExaminees.length
  const availableExaminees = isDefault ? [] : defaultExaminees
  const otherAssignedCount = examinees.length - defaultExaminees.length

  const visibleExaminees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return examineesForConfig
    return examineesForConfig.filter(row => row.name.toLowerCase().includes(query) || row.username.toLowerCase().includes(query))
  }, [examineesForConfig, searchQuery])

  const changes = useMemo(() => diffRuleDrafts(config, draft), [config, draft])
  const dirty = changes.length > 0
  const validation = useMemo(() => validateRuleDraft(draft), [draft])
  const changedKeys = useMemo(() => new Set(changes.map(change => change.key)), [changes])
  const sectionChanged = (...keys: string[]) => keys.some(key => changedKeys.has(key))

  const domainCount = parseListLines(draft.allowedDomainsText).length
  const processCount = parseListLines(draft.processBlacklist).length
  const keywordBlacklistCount = parseListLines(draft.keywordBlacklist).length
  const keywordWhitelistCount = parseListLines(draft.keywordWhitelist).length

  const canRename = !readOnly
  const canDelete = !isDefault && role === 'admin'
  const canManageExaminees = !readOnly
  const updatedAt = getConfigUpdatedAt(config.id)
  const deleteNote = isDefault
    ? '默认配置始终保留，不可删除。'
    : role !== 'admin'
      ? '仅平台管理员可删除配置单。'
      : readOnly
        ? '考试已结束，仍可删除自定义配置单。'
        : null

  const tabItems: TabItem<'rules' | 'examinees'>[] = [
    { value: 'rules', label: '规则配置', icon: SlidersHorizontal },
    { value: 'examinees', label: '适用考生', icon: Users, count: affectedCount },
  ]

  const patchDraft = (patch: Partial<RuleDraft>) => {
    setDraft(prev => ({ ...prev, ...patch }))
  }

  const toggleVideoRole = (roleValue: VideoRole, checked: boolean) => {
    setDraft(prev => ({
      ...prev,
      videoRoles: checked
        ? Array.from(new Set([...prev.videoRoles, roleValue]))
        : prev.videoRoles.filter(item => item !== roleValue),
    }))
  }

  /* ----------------------------- navigation & header ----------------------------- */

  const handleBack = () => {
    if (dirty && !readOnly) setLeaveOpen(true)
    else navigate('/configs')
  }

  const handleLeaveConfirm = () => {
    setLeaveOpen(false)
    setDraft(ruleDraftFromConfig(config))
    navigate('/configs')
  }

  const handleRename = (name: string) => {
    updateConfig({ ...config, name })
    markConfigUpdated(config.id)
    setRenameOpen(false)
    pushToast({
      title: `已重命名为「${name}」`,
      description: stage === 'live'
        ? '考试进行中，新名称将在下一次心跳后同步显示；规则配置未变化。'
        : '新名称已生效；规则配置未发生变化。',
      tone: 'success',
    })
  }

  const handleDelete = () => {
    const count = examineesForConfig.length
    deleteConfig(config.id)
    setDeleteOpen(false)
    navigate('/configs')
    pushToast({
      title: `已删除配置单「${config.name}」`,
      description: count > 0 ? `${count} 名考生已自动回到默认配置「${defaultConfigName}」。` : '当前没有考生使用该配置。',
      tone: 'success',
    })
  }

  /* --------------------------------- saving --------------------------------- */

  const applySave = () => {
    const next = configWithRuleDraft(config, draft)
    updateConfig(next)
    markConfigUpdated(config.id)
    setDraft(ruleDraftFromConfig(next))
    setSaveConfirmOpen(false)
    pushToast({
      title: `已保存，将影响 ${affectedCount} 名考生`,
      description: stage === 'live'
        ? '修改将在下一次心跳后生效；请留意考生客户端的录制与网络状态。'
        : '新规则将在考生下一次心跳后生效。',
      tone: 'success',
    })
  }

  const handleSaveClick = () => {
    if (readOnly || !dirty || validation.blocking) return
    if (stage === 'live') {
      setSaveConfirmOpen(true)
      return
    }
    applySave()
  }

  const handleDiscard = () => {
    setDraft(ruleDraftFromConfig(config))
    pushToast({ title: '已放弃未保存的更改', description: '规则已恢复为上次保存的内容。', tone: 'default' })
  }

  /* ------------------------------- examinees ------------------------------- */

  const handleAddConfirm = (ids: string[], account: PayAccountId) => {
    const charge = calcAddCharge(ids.length)
    const accountMeta = PAY_ACCOUNTS.find(item => item.id === account) || PAY_ACCOUNTS[0]
    addExamineesToConfig(config.id, ids)
    markConfigUpdated(config.id)
    setAddOpen(false)
    const feeNote = charge.payable > 0
      ? `已从「${accountMeta.label}」扣款 ${formatYuan(charge.payable)}（原型演示）。`
      : '本次应付 ¥0.00（单位资源包抵扣，原型演示）。'
    const liveNote = stage === 'live' ? '考试进行中，新配置将在下一次心跳后生效。' : ''
    pushToast({
      title: `已添加 ${ids.length} 名考生并更新配置`,
      description: `${feeNote}考生已从默认配置「${defaultConfigName}」移出。${liveNote}`,
      tone: 'success',
    })
  }

  const handleRemoveConfirm = (row: ExamineeRow) => {
    removeExamineeFromConfig(config.id, row.id)
    markConfigUpdated(config.id)
    setRemoveTarget(null)
    pushToast({
      title: `已移出 ${row.name}`,
      description: `已自动回到默认配置「${defaultConfigName}」${stage === 'live' ? '，将在下一次心跳后生效' : ''}；如需重新加入需再次完成收费确认。`,
      tone: 'success',
    })
  }

  return (
    <div className="page-wrap pb-24">
      <BackLink label="返回监考配置" onClick={handleBack} />

      <PageHeader
        eyebrow="监考配置"
        title={config.name}
        meta={(
          <>
            <ConfigTypeBadge isDefault={isDefault} />
            {readOnly ? <Badge tone="neutral" icon={Lock}>只读</Badge> : null}
          </>
        )}
        description={<>{config.description} 保存后立即对适用考生产生影响。</>}
        actions={(
          <div className="flex flex-col items-start gap-1.5 md:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                icon={Pencil}
                onClick={() => setRenameOpen(true)}
                disabled={!canRename}
                title={canRename ? '重命名配置单' : '考试已结束，配置只读'}
              >
                重命名
              </Button>
              {!isDefault ? (
                <Button
                  variant="danger-soft"
                  icon={Trash2}
                  onClick={() => setDeleteOpen(true)}
                  disabled={!canDelete}
                  title={canDelete ? '删除配置单' : '仅平台管理员可删除配置单'}
                  aria-describedby={!canDelete ? 'delete-config-note' : undefined}
                >
                  删除配置
                </Button>
              ) : null}
            </div>
            {deleteNote ? (
              <span id="delete-config-note" className="inline-flex items-center gap-1 text-[11px] leading-relaxed text-ink-2">
                <Lock size={11} className="flex-none" />
                {deleteNote}
              </span>
            ) : null}
          </div>
        )}
      />

      {stage === 'live' ? (
        <Banner tone="warning" icon={AlertTriangle} title="考试进行中，配置变更将影响正在考试的考生" className="mb-4">
          规则修改保存前需二次确认；添加或移出考生将在下一次心跳后生效，添加考生需完成收费确认。本配置当前适用 <strong className="font-semibold">{affectedCount}</strong> 名考生。
        </Banner>
      ) : null}

      {stage === 'ended' ? (
        <Banner tone="neutral" icon={Lock} title="考试已结束，配置只读" className="mb-4">
          规则、名称与适用考生均不可修改。
          {isDefault
            ? '默认配置始终保留。'
            : role === 'admin'
              ? '平台管理员仍可删除本配置单；删除后适用考生将自动回到默认配置。'
              : '如需删除配置单，请联系平台管理员。'}
        </Banner>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="rounded-xl border border-line bg-surface-2 p-1">
          <Tabs<'rules' | 'examinees'> items={tabItems} value={tab} onChange={setTab} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <Users size={13} className="flex-none text-ink-3" />
            适用考生 <span className="num font-semibold text-ink">{affectedCount}</span> 人
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock size={13} className="flex-none text-ink-3" />
            更新于 <span className="num">{updatedAt}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <UserRoundCheck size={13} className="flex-none text-ink-3" />
            负责人 {EXAM.owner}
          </span>
        </div>
      </div>

      {tab === 'rules' ? (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_292px]">
          <div className="min-w-0 space-y-4">
            {/* 1. Access */}
            <RuleSection
              id="rules-access"
              icon={Globe}
              title="考生访问"
              description="控制考生登录后打开的页面，以及客户端可访问的网络范围。"
              changed={sectionChanged('landingPage', 'allowedDomains')}
            >
              <div className="space-y-4">
                <div>
                  <Field
                    label="登录落地页"
                    required
                    htmlFor="cfg-landing-page"
                    hint="考生在客户端登录后打开的页面地址；保存后立即对适用考生生效。"
                  >
                    <input
                      id="cfg-landing-page"
                      type="text"
                      inputMode="url"
                      spellCheck={false}
                      className="input"
                      value={draft.landingPage}
                      disabled={readOnly}
                      placeholder="https://oms.pintu.edu.cn/landing"
                      aria-invalid={!!validation.landing}
                      aria-describedby={validation.landing ? 'cfg-landing-page-error' : undefined}
                      onChange={event => patchDraft({ landingPage: event.target.value })}
                    />
                  </Field>
                  {validation.landing ? <FieldError id="cfg-landing-page-error">{validation.landing}</FieldError> : null}
                </div>

                <div>
                  <Field
                    label={(
                      <span className="flex items-center justify-between gap-2">
                        <span>域名白名单</span>
                        <span className="text-[11px] font-normal text-ink-3">已填 {domainCount} 个域名</span>
                      </span>
                    )}
                    htmlFor="cfg-allowed-domains"
                    hint={(
                      <>
                        每行一个域名，支持 <code className="rounded bg-surface-3 px-1 py-0.5 text-[10px]">*.pintu.edu.cn</code> 通配；开启“限制网络访问”后，仅允许访问列表中的域名。保存时自动去除空行与重复项。
                      </>
                    )}
                  >
                    <textarea
                      id="cfg-allowed-domains"
                      className="textarea font-mono text-[12px]"
                      rows={4}
                      spellCheck={false}
                      value={draft.allowedDomainsText}
                      disabled={readOnly}
                      placeholder={'pintu.edu.cn\n*.pintu.edu.cn'}
                      aria-invalid={!!validation.domains}
                      aria-describedby={validation.domains ? 'cfg-allowed-domains-error' : undefined}
                      onChange={event => patchDraft({ allowedDomainsText: event.target.value })}
                    />
                  </Field>
                  {validation.domains ? <FieldError id="cfg-allowed-domains-error">{validation.domains}</FieldError> : null}
                </div>
              </div>
            </RuleSection>

            {/* 2. Media */}
            <RuleSection
              id="rules-media"
              icon={Video}
              title="音视频监考"
              description="录制开启后，客户端将按所选机位采集画面；关闭后不采集音视频。"
              changed={sectionChanged('recording', 'videoRoles')}
            >
              <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                <Switch
                  id="cfg-recording"
                  checked={draft.recording}
                  onChange={value => patchDraft({ recording: value })}
                  disabled={readOnly}
                  label="开启录制"
                  description="开启后按所选视频角色录制并上报画面；关闭后不采集音视频，监考员仅能查看在线状态、报警与文字记录。"
                />
                {!draft.recording ? (
                  <p className="mt-2.5 flex items-start gap-1.5 border-t border-line pt-2.5 text-[11px] leading-relaxed text-amber-ink">
                    <AlertTriangle size={13} className="mt-0.5 flex-none" />
                    <span>保存后，本配置适用考生将不再录制音视频画面；{config.recording ? '当前已保存的配置仍为录制开启。' : '当前已保存的配置未开启录制。'}</span>
                  </p>
                ) : null}
              </div>

              <fieldset className="mt-4">
                <legend className="label">
                  视频角色
                  <span className="ml-1 font-normal text-ink-3">（{draft.recording ? '录制开启时至少选择 1 项' : '录制关闭时不生效'}）</span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-3">
                  {VIDEO_ROLE_OPTIONS.map(option => {
                    const checked = draft.videoRoles.includes(option.value)
                    const disabled = readOnly || !draft.recording
                    return (
                      <label
                        key={option.value}
                        className={cn(
                          'flex items-start gap-2.5 rounded-xl border p-3 transition-colors',
                          disabled
                            ? 'cursor-not-allowed border-line bg-surface-2 opacity-70'
                            : checked
                              ? 'cursor-pointer border-brand bg-brand-soft'
                              : 'cursor-pointer border-line bg-surface hover:border-line-strong',
                        )}
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5 h-4 w-4 flex-none accent-[var(--brand)]"
                          checked={checked}
                          disabled={disabled}
                          onChange={event => toggleVideoRole(option.value, event.target.checked)}
                        />
                        <span className="min-w-0">
                          <span className="block text-[13px] font-medium text-ink">{option.label}</span>
                          <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-2">{option.desc}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                {validation.roles ? <FieldError>{validation.roles}</FieldError> : null}
                <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
                  已选 {draft.videoRoles.length} / {VIDEO_ROLE_OPTIONS.length} 项
                  {draft.recording ? '' : '；录制关闭时不会采集画面，保存将保留当前选择供下次开启时使用'}。
                </p>
              </fieldset>
            </RuleSection>

            {/* 3. Client capabilities */}
            <RuleSection
              id="rules-client"
              icon={ShieldCheck}
              title="客户端能力"
              description="控制客户端窗口行为与网络限制；以下检测能力由平台统一默认开启。"
              changed={sectionChanged('topmostClient', 'restrictNetwork')}
            >
              <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <div className="space-y-2.5">
                  <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                    <Switch
                      id="cfg-topmost"
                      checked={draft.topmostClient}
                      onChange={value => patchDraft({ topmostClient: value })}
                      disabled={readOnly}
                      label="独占模式"
                      description="考试期间客户端置顶显示并限制切换到其他窗口；关闭后考生可切换到其他窗口。"
                    />
                  </div>
                  <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                    <Switch
                      id="cfg-network"
                      checked={draft.restrictNetwork}
                      onChange={value => patchDraft({ restrictNetwork: value })}
                      disabled={readOnly}
                      label="限制网络访问"
                      description="开启后仅允许访问域名白名单中的地址；关闭时不拦截其他网站访问。"
                    />
                    {validation.domains ? (
                      <p className="mt-2.5 flex items-start gap-1.5 border-t border-line pt-2.5 text-[11px] leading-relaxed text-danger" role="alert">
                        <CircleAlert size={13} className="mt-0.5 flex-none" />
                        <span>{validation.domains}</span>
                      </p>
                    ) : null}
                  </div>
                  <p className="text-[11px] leading-relaxed text-ink-3">
                    关闭独占模式或限制网络后，考生可切换窗口或访问其他网站；请结合考试纪律要求谨慎调整。
                  </p>
                </div>
                <CapabilityReadOnlyList />
              </div>
            </RuleSection>

            {/* 4. Process & keywords */}
            <RuleSection
              id="rules-keywords"
              icon={ListFilter}
              title="进程与关键词"
              description="命中黑名单的进程或关键词将向监考端发送报警；白名单中的内容不触发关键词报警。"
              changed={sectionChanged('processBlacklist', 'keywordBlacklist', 'keywordWhitelist')}
            >
              <div className="space-y-4">
                <Field
                  label={(
                    <span className="flex items-center justify-between gap-2">
                      <span>进程黑名单</span>
                      <span className="text-[11px] font-normal text-ink-3">已填 {processCount} 项</span>
                    </span>
                  )}
                  htmlFor="cfg-process-blacklist"
                  hint="每行一个进程名（如 notepad.exe）；考试期间检测到运行将向监考端发送报警。"
                >
                  <textarea
                    id="cfg-process-blacklist"
                    className="textarea font-mono text-[12px]"
                    rows={4}
                    spellCheck={false}
                    value={draft.processBlacklist}
                    disabled={readOnly}
                    placeholder={'notepad.exe\ncalc.exe'}
                    onChange={event => patchDraft({ processBlacklist: event.target.value })}
                  />
                </Field>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label={(
                      <span className="flex items-center justify-between gap-2">
                        <span>关键词黑名单</span>
                        <span className="text-[11px] font-normal text-ink-3">已填 {keywordBlacklistCount} 项</span>
                      </span>
                    )}
                    htmlFor="cfg-keyword-blacklist"
                    hint="每行一个关键词；客户端命中后触发关键词报警。"
                  >
                    <textarea
                      id="cfg-keyword-blacklist"
                      className="textarea"
                      rows={4}
                      spellCheck={false}
                      value={draft.keywordBlacklist}
                      disabled={readOnly}
                      placeholder={'作弊\n答案\n代考'}
                      onChange={event => patchDraft({ keywordBlacklist: event.target.value })}
                    />
                  </Field>
                  <Field
                    label={(
                      <span className="flex items-center justify-between gap-2">
                        <span>关键词白名单</span>
                        <span className="text-[11px] font-normal text-ink-3">已填 {keywordWhitelistCount} 项</span>
                      </span>
                    )}
                    htmlFor="cfg-keyword-whitelist"
                    hint="每行一个关键词；命中白名单的内容不触发关键词报警。"
                  >
                    <textarea
                      id="cfg-keyword-whitelist"
                      className="textarea"
                      rows={4}
                      spellCheck={false}
                      value={draft.keywordWhitelist}
                      disabled={readOnly}
                      placeholder={'pintu.edu.cn\npat-edu.org'}
                      onChange={event => patchDraft({ keywordWhitelist: event.target.value })}
                    />
                  </Field>
                </div>
              </div>
            </RuleSection>
          </div>

          <aside className="min-w-0 space-y-4 xl:sticky xl:top-[84px] xl:self-start" aria-label="配置作用域与权限">
            <section className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="section-heading">作用域</h2>
                <ConfigTypeBadge isDefault={isDefault} />
              </div>
              <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-ink-2">当前适用考生</span>
                  <span className="text-[11px] text-ink-3">共 {examinees.length} 人</span>
                </div>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="num text-[28px] font-semibold leading-none text-ink">{affectedCount}</span>
                  <span className="text-xs text-ink-2">人</span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-ink-2">
                  {isDefault
                    ? `未单独指定配置的考生自动使用默认配置；当前另有 ${otherAssignedCount} 名考生已分配至具名配置。`
                    : `这 ${affectedCount} 名考生使用「${config.name}」规则，不再使用默认配置「${defaultConfigName}」。`}
                </p>
              </div>
              <Button variant="secondary" size="sm" className="mt-3 w-full" iconRight={ArrowRight} onClick={() => setTab('examinees')}>
                查看适用考生
              </Button>
              <p className="mt-2.5 text-[11px] leading-relaxed text-ink-3">
                {isDefault
                  ? '默认配置始终保留，不能删除；可编辑规则以调整兜底行为。'
                  : `删除本配置后，这 ${affectedCount} 名考生将自动回到默认配置「${defaultConfigName}」。`}
              </p>
            </section>

            <section className="card p-5">
              <h2 className="section-heading">配置信息</h2>
              <dl className="mt-3 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <dt className="kv-label">负责人</dt>
                  <dd className="kv-value !mt-0 text-right">{EXAM.owner}（考试负责人）</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="kv-label">最近更新</dt>
                  <dd className="kv-value !mt-0 num text-right">{updatedAt}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="kv-label">当前身份</dt>
                  <dd className="kv-value !mt-0 text-right">{roleLabel}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="kv-label">考试阶段</dt>
                  <dd className="kv-value !mt-0 text-right">{stageLabel}</dd>
                </div>
              </dl>
              <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-ink-2">
                {role === 'admin'
                  ? '平台管理员：可修改规则、分配考生与删除自定义配置单。'
                  : '考试负责人：可新建、编辑并分配考生；删除配置单需平台管理员操作。'}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
                规则修改不会自动保存；进行中保存需二次确认，考试结束后配置只读。
              </p>
            </section>
          </aside>
        </div>
      ) : (
        <div className="space-y-4">
          {isDefault ? (
            <Banner tone="brand" icon={Info} title="默认配置自动适用于所有未单独指定的考生">
              当前有 <strong className="font-semibold">{affectedCount}</strong> 名考生未单独指定配置。为考生组应用具名配置后，这些考生会自动从默认配置中移出；默认配置不提供“添加考生”。
              {otherAssignedCount > 0 ? `另有 ${otherAssignedCount} 名考生已分配至具名配置。` : ''}
            </Banner>
          ) : (
            <Banner tone="brand" icon={Info} title={`本配置仅适用于以下 ${affectedCount} 名考生`}>
              添加考生需完成收费确认后才会生效，并从默认配置「{defaultConfigName}」中移出；移出考生后，该考生会自动回到默认配置，如需重新加入需再次完成收费确认。
            </Banner>
          )}

          <section className="card" aria-labelledby="config-examinees-heading">
            <div className="flex flex-col gap-3 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <h2 id="config-examinees-heading" className="section-heading">
                  适用考生 <span className="num text-ink-3">（{affectedCount}）</span>
                </h2>
                <p className="card-desc">
                  {isDefault
                    ? '未单独指定配置的考生；随具名配置的分配实时变化。'
                    : '已分配至本配置的考生；每名考生同一时间只适用一份配置。'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-[240px]">
                  <label htmlFor="examinee-search" className="sr-only">搜索考生姓名或考号</label>
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
                  <input
                    id="examinee-search"
                    type="text"
                    inputMode="search"
                    className="input pl-9 pr-9"
                    placeholder="搜索姓名或考号"
                    value={searchQuery}
                    onChange={event => setSearchQuery(event.target.value)}
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      aria-label="清除搜索"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink"
                    >
                      <X size={13} />
                    </button>
                  ) : null}
                </div>
                {!isDefault ? (
                  <Button
                    variant="primary"
                    icon={Plus}
                    onClick={() => setAddOpen(true)}
                    disabled={!canManageExaminees}
                    title={readOnly ? '考试已结束，无法调整适用考生' : '添加考生（需收费确认）'}
                  >
                    添加考生
                  </Button>
                ) : null}
              </div>
            </div>

            {searchQuery.trim() ? (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[11px] text-ink-2 sm:px-5">
                <span>
                  搜索「{searchQuery.trim()}」：找到 <span className="num font-semibold text-ink">{visibleExaminees.length}</span> / {affectedCount} 人
                </span>
                <button type="button" onClick={() => setSearchQuery('')} className="font-medium text-brand transition-colors hover:text-brand-hover">
                  清除搜索
                </button>
              </div>
            ) : null}

            {!isDefault && readOnly ? (
              <div className="mx-4 mb-3 flex items-start gap-1.5 rounded-lg border border-line bg-surface-2 px-3 py-2 text-[11px] leading-relaxed text-ink-2 sm:mx-5">
                <Lock size={12} className="mt-0.5 flex-none" />
                <span>考试已结束，无法添加或移出考生；如需调整请联系平台管理员。</span>
              </div>
            ) : null}

            {affectedCount === 0 ? (
              <div className="p-4 sm:p-5">
                <EmptyState
                  icon={Users}
                  title={isDefault ? '所有考生均已分配至具名配置' : '还没有考生使用本配置'}
                  description={isDefault
                    ? '没有被单独指定的考生，因此默认配置当前无适用考生。移出具名配置的考生会自动回到这里。'
                    : readOnly
                      ? '考试已结束，无法再调整适用考生。'
                      : '添加考生并完成收费确认后，他们将使用本配置规则，并从默认配置中移出。'}
                  action={!isDefault && !readOnly ? (
                    <Button variant="primary" icon={Plus} onClick={() => setAddOpen(true)}>添加考生</Button>
                  ) : undefined}
                />
              </div>
            ) : visibleExaminees.length === 0 ? (
              <div className="p-4 sm:p-5">
                <EmptyState
                  icon={Search}
                  title="没有匹配的考生"
                  description={`未找到姓名或考号包含「${searchQuery.trim()}」的考生。`}
                  action={<Button variant="secondary" onClick={() => setSearchQuery('')}>清除搜索</Button>}
                />
              </div>
            ) : (
              <ExamineeRoster
                rows={visibleExaminees}
                stage={stage}
                isDefault={isDefault}
                readOnly={readOnly}
                onRemove={row => setRemoveTarget(row)}
              />
            )}
          </section>

          <p className="px-1 text-[11px] leading-relaxed text-ink-3">
            名单按当前配置实时计算：默认配置显示未单独指定的考生，具名配置显示已添加的考生。考生状态随考试阶段与监考处理实时变化。
          </p>
        </div>
      )}

      {/* Save bar: explicit save model */}
      {!readOnly && dirty ? (
        <div className="sticky bottom-[60px] z-20 mt-4 lg:bottom-4 lg:mr-[148px]">
          <div className="card border-line-strong p-3.5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-6 w-6 flex-none items-center justify-center rounded-full bg-amber-soft text-amber-ink">
                  <CircleAlert size={14} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold text-ink">有未保存的更改</span>
                    <span className="text-[11px] text-ink-2">{changes.length} 项变更</span>
                  </div>
                  {validation.blocking ? (
                    <p className="mt-0.5 text-[11px] leading-relaxed text-danger" role="alert">{validation.blocking}</p>
                  ) : (
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {changes.slice(0, 4).map(change => (
                        <span key={change.key} className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] text-ink-2">{change.label}</span>
                      ))}
                      {changes.length > 4 ? <span className="text-[10px] text-ink-3">等 {changes.length} 项</span> : null}
                      <span className="ml-1 text-[10px] text-ink-3">· 保存后影响 {affectedCount} 名考生{stage === 'live' ? '，需二次确认' : ''}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-none items-center gap-2">
                <Button variant="secondary" size="sm" onClick={handleDiscard}>放弃更改</Button>
                <Button
                  variant="primary"
                  size="sm"
                  icon={Check}
                  onClick={handleSaveClick}
                  disabled={!!validation.blocking}
                  title={validation.blocking || (stage === 'live' ? '保存前将弹出确认' : '保存更改')}
                >
                  保存更改
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {!readOnly && !dirty ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-[11px] leading-relaxed text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 size={13} className="flex-none text-success" />
            所有更改已保存；当前没有未保存的修改。
          </span>
          <span>最近更新 {updatedAt} · 规则修改保存后立即对 {affectedCount} 名适用考生产生影响</span>
        </div>
      ) : null}

      {renameOpen ? (
        <RenameConfigModal config={config} stage={stage} onClose={() => setRenameOpen(false)} onSave={handleRename} />
      ) : null}

      {deleteOpen && !isDefault ? (
        <DeleteConfigModal
          config={config}
          affectedCount={affectedCount}
          defaultConfigName={defaultConfigName}
          defaultBefore={defaultCount}
          defaultAfter={defaultCount + affectedCount}
          stage={stage}
          onClose={() => setDeleteOpen(false)}
          onConfirm={handleDelete}
        />
      ) : null}

      {saveConfirmOpen ? (
        <SaveRulesConfirmModal
          configName={config.name}
          changes={changes}
          affectedCount={affectedCount}
          onClose={() => setSaveConfirmOpen(false)}
          onConfirm={applySave}
        />
      ) : null}

      {leaveOpen ? (
        <LeaveConfirmModal onClose={() => setLeaveOpen(false)} onConfirm={handleLeaveConfirm} />
      ) : null}

      {addOpen && !isDefault ? (
        <AddExamineesModal
          config={config}
          available={availableExaminees}
          otherAssignedCount={otherAssignedCount}
          defaultConfigName={defaultConfigName}
          stage={stage}
          onClose={() => setAddOpen(false)}
          onConfirm={handleAddConfirm}
        />
      ) : null}

      {removeTarget && !isDefault ? (
        <RemoveExamineeModal
          examinee={removeTarget}
          config={config}
          defaultConfigName={defaultConfigName}
          stage={stage}
          onClose={() => setRemoveTarget(null)}
          onConfirm={() => handleRemoveConfirm(removeTarget)}
        />
      ) : null}
    </div>
  )
}
