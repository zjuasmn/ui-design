import {
  type ExamineeRow,
  type MonitorConfig,
  type Stage,
} from '@/lib/data'
import type { Tone } from '@/components/ui'

/* ------------------------------------------------------------------ */
/* Config rule draft & diff helpers                                    */
/* ------------------------------------------------------------------ */

export type VideoRole = MonitorConfig['videoRoles'][number]

export interface RuleDraft {
  landingPage: string
  allowedDomainsText: string
  recording: boolean
  videoRoles: VideoRole[]
  topmostClient: boolean
  restrictNetwork: boolean
  processBlacklist: string
  keywordBlacklist: string
  keywordWhitelist: string
}

export interface RuleChange {
  key: string
  label: string
  from: string
  to: string
}

export const VIDEO_ROLE_OPTIONS: { value: VideoRole; label: string; desc: string }[] = [
  { value: '电脑摄像头', label: '电脑摄像头', desc: '主机位：拍摄考生正面与桌面环境。' },
  { value: '手机摄像头', label: '手机摄像头', desc: '第二机位：拍摄考生侧后方与周围环境。' },
  { value: '电脑屏幕', label: '电脑屏幕', desc: '录制考试电脑的屏幕画面。' },
]

const VIDEO_ROLE_ORDER: VideoRole[] = ['电脑摄像头', '手机摄像头', '电脑屏幕']

export function parseListLines(text: string): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  text.split(/\r?\n/).forEach(raw => {
    const value = raw.trim()
    if (!value || seen.has(value)) return
    seen.add(value)
    result.push(value)
  })
  return result
}

export function normalizeRuleDraft(draft: RuleDraft): RuleDraft {
  return {
    ...draft,
    landingPage: draft.landingPage.trim(),
    allowedDomainsText: parseListLines(draft.allowedDomainsText).join('\n'),
    videoRoles: VIDEO_ROLE_ORDER.filter(role => draft.videoRoles.includes(role)),
  }
}

export function ruleDraftFromConfig(config: MonitorConfig): RuleDraft {
  return {
    landingPage: config.landingPage,
    allowedDomainsText: config.allowedDomains.join('\n'),
    recording: config.recording,
    videoRoles: VIDEO_ROLE_ORDER.filter(role => config.videoRoles.includes(role)),
    topmostClient: config.topmostClient,
    restrictNetwork: config.restrictNetwork,
    processBlacklist: config.processBlacklist,
    keywordBlacklist: config.keywordBlacklist,
    keywordWhitelist: config.keywordWhitelist,
  }
}

export function configWithRuleDraft(config: MonitorConfig, draft: RuleDraft): MonitorConfig {
  const normalized = normalizeRuleDraft(draft)
  return {
    ...config,
    landingPage: normalized.landingPage,
    allowedDomains: parseListLines(normalized.allowedDomainsText),
    recording: normalized.recording,
    videoRoles: normalized.videoRoles,
    topmostClient: normalized.topmostClient,
    restrictNetwork: normalized.restrictNetwork,
    processBlacklist: normalized.processBlacklist,
    keywordBlacklist: normalized.keywordBlacklist,
    keywordWhitelist: normalized.keywordWhitelist,
  }
}

function sameTextList(text: string, list: string[]): boolean {
  const parsed = parseListLines(text)
  if (parsed.length !== list.length) return false
  return parsed.every((item, index) => item === list[index])
}

function listChange(label: string, key: string, before: string[], after: string[]): RuleChange | null {
  const added = after.filter(item => !before.includes(item))
  const removed = before.filter(item => !after.includes(item))
  if (added.length === 0 && removed.length === 0) return null
  const describe = (items: string[]) => (items.length > 2 ? `${items.slice(0, 2).join('、')} 等 ${items.length} 项` : items.join('、'))
  const parts: string[] = []
  if (added.length > 0) parts.push(`新增 ${describe(added)}`)
  if (removed.length > 0) parts.push(`移除 ${describe(removed)}`)
  return {
    key,
    label,
    from: `${before.length} 项`,
    to: `${after.length} 项（${parts.join('；')}）`,
  }
}

export function diffRuleDrafts(config: MonitorConfig, draft: RuleDraft): RuleChange[] {
  const changes: RuleChange[] = []
  const next = normalizeRuleDraft(draft)

  if (next.landingPage !== config.landingPage.trim()) {
    changes.push({
      key: 'landingPage',
      label: '登录落地页',
      from: config.landingPage || '未设置',
      to: next.landingPage || '未设置',
    })
  }

  const domains = listChange('域名白名单', 'allowedDomains', config.allowedDomains, parseListLines(next.allowedDomainsText))
  if (domains) changes.push(domains)

  if (next.recording !== config.recording) {
    changes.push({
      key: 'recording',
      label: '录制开关',
      from: config.recording ? '开启' : '关闭',
      to: next.recording ? '开启' : '关闭',
    })
  }

  const rolesChanged = next.videoRoles.length !== config.videoRoles.length || next.videoRoles.some(role => !config.videoRoles.includes(role))
  if (rolesChanged) {
    changes.push({
      key: 'videoRoles',
      label: '视频角色',
      from: config.videoRoles.length ? config.videoRoles.join('、') : '未选择',
      to: next.videoRoles.length ? next.videoRoles.join('、') : '未选择',
    })
  }

  if (next.topmostClient !== config.topmostClient) {
    changes.push({
      key: 'topmostClient',
      label: '独占模式',
      from: config.topmostClient ? '开启' : '关闭',
      to: next.topmostClient ? '开启' : '关闭',
    })
  }

  if (next.restrictNetwork !== config.restrictNetwork) {
    changes.push({
      key: 'restrictNetwork',
      label: '限制网络访问',
      from: config.restrictNetwork ? '开启' : '关闭',
      to: next.restrictNetwork ? '开启' : '关闭',
    })
  }

  const process = listChange('进程黑名单', 'processBlacklist', parseListLines(config.processBlacklist), parseListLines(next.processBlacklist))
  if (process) changes.push(process)
  const keyword = listChange('关键词黑名单', 'keywordBlacklist', parseListLines(config.keywordBlacklist), parseListLines(next.keywordBlacklist))
  if (keyword) changes.push(keyword)
  const whitelist = listChange('关键词白名单', 'keywordWhitelist', parseListLines(config.keywordWhitelist), parseListLines(next.keywordWhitelist))
  if (whitelist) changes.push(whitelist)

  return changes
}

export interface RuleValidation {
  landing: string | null
  roles: string | null
  domains: string | null
  blocking: string | null
}

export function validateRuleDraft(draft: RuleDraft): RuleValidation {
  const landing = draft.landingPage.trim() ? null : '请填写登录落地页地址。'
  const roles = draft.recording && draft.videoRoles.length === 0 ? '录制开启时，至少选择一种视频角色。' : null
  const domains = draft.restrictNetwork && parseListLines(draft.allowedDomainsText).length === 0
    ? '限制网络访问开启时，请至少填写一个允许访问的域名。'
    : null
  return { landing, roles, domains, blocking: landing || roles || domains || null }
}

/* ------------------------------------------------------------------ */
/* Capability tags / examinee status                                   */
/* ------------------------------------------------------------------ */

export interface CapabilityTag {
  label: string
  tone: Tone
}

export function getConfigCapabilityTags(config: MonitorConfig): CapabilityTag[] {
  const tags: CapabilityTag[] = []
  tags.push(config.recording ? { label: '录制开启', tone: 'success' } : { label: '录制关闭', tone: 'neutral' })
  if (config.recording) {
    if (config.videoRoles.length === 0) {
      tags.push({ label: '未选机位', tone: 'warning' })
    } else if (config.videoRoles.includes('电脑摄像头') && config.videoRoles.includes('手机摄像头')) {
      tags.push({ label: '双机位', tone: 'brand' })
    } else {
      tags.push({ label: config.videoRoles.length === 1 ? '单机位' : `${config.videoRoles.length} 机位`, tone: 'brand' })
    }
    if (config.videoRoles.includes('电脑屏幕')) tags.push({ label: '屏幕录制', tone: 'brand' })
  }
  tags.push(config.topmostClient ? { label: '独占模式', tone: 'brand' } : { label: '非独占', tone: 'neutral' })
  tags.push(config.restrictNetwork ? { label: '限制网络', tone: 'warning' } : { label: '不限制网络', tone: 'neutral' })
  return tags
}

export interface ExamineeStatus {
  label: string
  tone: Tone
}

export function getExamineeStatus(row: ExamineeRow, stage: Stage): ExamineeStatus {
  if (stage === 'ended') {
    const reason = row.endedReason || '正常交卷'
    if (reason === '违规禁用') return { label: '违规禁用', tone: 'danger' }
    if (reason === '缺考' || reason === '标记缺考') return { label: '缺考', tone: 'warning' }
    if (reason === '提前交卷') return { label: '提前交卷', tone: 'neutral' }
    return { label: '已交卷', tone: 'neutral' }
  }
  if (row.eligibility === '已禁用') return { label: '已禁用', tone: 'danger' }
  if (row.ended) return { label: row.endedReason === '提前交卷' ? '提前交卷' : '已结束', tone: 'neutral' }
  if (row.pendingLogin) return { label: '待审核登录', tone: 'warning' }
  if (row.calling) return { label: '呼叫中', tone: 'warning' }
  if (row.warning) return { label: '有报警', tone: 'danger' }
  if (row.loginStatus === '已登录') return row.online ? { label: '在线', tone: 'success' } : { label: '离线', tone: 'warning' }
  if (stage === 'prep') return { label: '未开考', tone: 'neutral' }
  return { label: row.connected ? '未登录' : '未连接', tone: 'neutral' }
}

/* ------------------------------------------------------------------ */
/* Update time placeholder (in-memory, shared across page mounts)      */
/* ------------------------------------------------------------------ */

const updatedAtMap = new Map<string, string>([
  ['default', '17:40'],
  ['online-dual', '16:55'],
])

export function markConfigUpdated(configId: string, label?: string): void {
  if (label) {
    updatedAtMap.set(configId, label)
    return
  }
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  updatedAtMap.set(configId, `${hh}:${mm}`)
}

export function getConfigUpdatedAt(configId: string): string {
  return updatedAtMap.get(configId) || '—'
}

/* ------------------------------------------------------------------ */
/* Add-examinee billing (prototype pricing)                            */
/* ------------------------------------------------------------------ */

export const ADD_EXAMINEE_UNIT_PRICE = 4
export const PACKAGE_REMAINING_QUOTA = 20

export const PAY_ACCOUNTS = [
  { id: 'org', label: '单位账户', detail: '示例大学 · 单位账户（默认）' },
  { id: 'personal', label: '个人账户', detail: '李敏 · 个人账户' },
] as const

export type PayAccountId = typeof PAY_ACCOUNTS[number]['id']

export interface AddCharge {
  count: number
  unitPrice: number
  subtotal: number
  packageRemaining: number
  deductedCount: number
  deductedAmount: number
  beyondQuota: number
  payable: number
}

export function calcAddCharge(count: number): AddCharge {
  const unitPrice = ADD_EXAMINEE_UNIT_PRICE
  const subtotal = count * unitPrice
  const deductedCount = Math.min(count, PACKAGE_REMAINING_QUOTA)
  const deductedAmount = deductedCount * unitPrice
  return {
    count,
    unitPrice,
    subtotal,
    packageRemaining: PACKAGE_REMAINING_QUOTA,
    deductedCount,
    deductedAmount,
    beyondQuota: Math.max(0, count - PACKAGE_REMAINING_QUOTA),
    payable: subtotal - deductedAmount,
  }
}

export function formatYuan(amount: number): string {
  return `¥${amount.toFixed(2)}`
}


