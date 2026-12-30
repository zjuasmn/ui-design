import React, { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Bell,
  ChevronDown,
  CircleAlert,
  ExternalLink,
  HelpCircle,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneCall,
  QrCode,
  ScanEye,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import { CURRENT_USERS, EXAM, ROOMS, STAGE_META, type Stage } from '@/lib/data'
import {
  activeNavKey,
  canAccessPage,
  CANDIDATE_LINK,
  NAV_GROUPS,
  PAGE_LABELS,
  roleFallbackPath,
  type PageKey,
} from '@/lib/navigation'
import { cn, Drawer, EmptyState, IconButton, Modal, Button, Badge } from './ui'

function StageBadge({ stage, compact = false }: { stage: Stage; compact?: boolean }) {
  const meta = STAGE_META[stage]
  if (stage === 'live') {
    return (
      <span className="inline-flex flex-none items-center gap-2 whitespace-nowrap rounded-full border border-success-border bg-success-soft px-2.5 py-1 text-[11px] font-semibold leading-none text-success">
        <span className="live-dot" />
        {compact ? '进行中' : meta.label}
      </span>
    )
  }
  if (stage === 'prep') {
    return (
      <span className="inline-flex flex-none items-center gap-2 whitespace-nowrap rounded-full border border-amber-border bg-amber-soft px-2.5 py-1 text-[11px] font-semibold leading-none text-amber-ink">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--amber)]" />
        {compact ? '准备中' : meta.label}
      </span>
    )
  }
  return (
    <span className="inline-flex flex-none items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-semibold leading-none text-ink-2">
      <span className="h-1.5 w-1.5 rounded-full bg-ink-3" />
      {compact ? '已结束' : meta.label}
    </span>
  )
}

function BrandMark() {
  return (
    <span className="relative inline-flex h-9 w-9 flex-none items-center justify-center overflow-hidden rounded-[11px] bg-[linear-gradient(145deg,#23b5a5,#0c6e63)] text-white shadow-[0_8px_18px_-10px_rgba(26,173,158,0.9)]">
      <ScanEye size={21} strokeWidth={2.1} />
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.35),transparent_55%)]" />
    </span>
  )
}

function SidebarContent({
  collapsed,
  onToggleCollapse,
  onOpenHelp,
  onNavigate,
}: {
  collapsed: boolean
  onToggleCollapse: () => void
  onOpenHelp: () => void
  onNavigate?: () => void
}) {
  const { role, page, queue, setRole, navigate } = useApp()
  const active = activeNavKey(page)
  const pendingCount = queue.length

  return (
    <>
      <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
        <div className="sidebar-brand flex min-w-0 items-center gap-2.5">
          <BrandMark />
          <div className="sidebar-brand-text min-w-0">
            <div className="text-[15px] font-semibold leading-tight tracking-[0.01em] text-sidebar-text">OMS 监考</div>
            <div className="mt-0.5 text-[10px] font-medium tracking-[0.12em] text-sidebar-muted">单场考试工作台</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? '展开导航' : '收起导航'}
          title={collapsed ? '展开导航' : '收起导航'}
          className="hidden h-7 w-7 flex-none items-center justify-center rounded-lg text-sidebar-muted transition-colors hover:bg-white/[0.07] hover:text-white lg:inline-flex"
        >
          {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
        </button>
      </div>

      <div className="sidebar-nav min-h-0 flex-1 overflow-y-auto px-3 pb-2">
        {NAV_GROUPS.map(group => {
          const items = group.items.filter(item => canAccessPage(role, item.key))
          if (items.length === 0) return null
          return (
            <div key={group.label} className="sidebar-group pb-1.5 pt-1.5">
              <div className="sidebar-section-label px-2.5 pb-1 text-[10px] font-semibold tracking-[0.14em] text-sidebar-muted/75">{group.label}</div>
              <div className="space-y-px">
                {items.map(item => {
                  const Icon = item.icon
                  const isActive = active === item.key
                  const showBadge = item.badge === 'pending' && pendingCount > 0
                  return (
                    <a
                      key={item.key}
                      href={`#${item.path}`}
                      title={collapsed ? item.label : undefined}
                      onClick={event => {
                        event.preventDefault()
                        onNavigate?.()
                        navigate(item.path)
                      }}
                      className={cn('sidebar-item', isActive && 'active')}
                    >
                      <Icon size={16} strokeWidth={1.9} className="flex-none" />
                      <span className="sidebar-label flex-1 truncate">{item.label}</span>
                      {showBadge ? (
                        <span className="sidebar-label inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#f2a44a] px-1 text-[10px] font-bold leading-none text-[#2b1a04]">
                          {pendingCount}
                        </span>
                      ) : null}
                    </a>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <div className="border-t border-sidebar-line px-3 pb-2.5 pt-2">
        <div className="sidebar-footer-card space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onNavigate?.()
              setRole('candidate')
            }}
            className="flex w-full items-center gap-2 rounded-[9px] px-2.5 py-1.5 text-left text-xs font-medium text-sidebar-text/90 transition-colors hover:bg-sidebar-hover hover:text-white"
          >
            <QrCode size={15} className="flex-none text-sidebar-accent" />
            <span className="flex-1">{CANDIDATE_LINK.label}</span>
            <ExternalLink size={12} className="opacity-55" />
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            className="flex w-full items-center gap-2 rounded-[9px] px-2.5 py-1.5 text-left text-xs text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-text"
          >
            <HelpCircle size={15} className="flex-none" />
            <span className="flex-1">原型说明</span>
          </button>
        </div>
        <div className="sidebar-side-note mt-1.5 px-2.5 pb-0.5 text-[10px] leading-relaxed text-sidebar-muted/60">
          交互原型 v0.1 · 数据与操作均为模拟
        </div>
      </div>
    </>
  )
}

export function AppShell({ children, onOpenHelp, onOpenQueue }: { children: React.ReactNode; onOpenHelp: () => void; onOpenQueue: () => void }) {
  const { role, stage, path, queue } = useApp()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const meta = STAGE_META[stage]
  const user = CURRENT_USERS[role]

  useEffect(() => {
    setMobileOpen(false)
  }, [path])

  return (
    <div className={cn('app-shell', collapsed && 'sidebar-collapsed')}>
      <aside className={cn('app-sidebar', mobileOpen && 'mobile-open')} aria-label="主导航">
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed(value => !value)}
          onOpenHelp={onOpenHelp}
          onNavigate={() => setMobileOpen(false)}
        />
      </aside>
      {mobileOpen ? (
        <button
          type="button"
          aria-label="关闭导航"
          className="fixed inset-0 z-30 bg-[rgba(4,18,16,0.48)] backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <div className="app-main">
        <header className="app-topbar px-4 md:px-7">
          <button type="button" aria-label="打开导航" onClick={() => setMobileOpen(true)} className="icon-btn -ml-1 lg:hidden">
            <Menu size={18} />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-[14px] font-semibold tracking-[-0.01em] text-ink md:text-[15px]">{EXAM.name}</span>
                <StageBadge stage={stage} compact />
              </div>
              <div className="mt-0.5 hidden items-center gap-2 text-[11px] text-ink-2 sm:flex">
                <span className="mono text-ink-3">{EXAM.code}</span>
                <span className="text-line-strong">·</span>
                <span>{meta.nowLabel}</span>
                <span className="text-line-strong">·</span>
                <span className="tabular-nums">{stage === 'live' ? `距结束 ${meta.countdownLabel}` : stage === 'prep' ? `距开始 ${meta.countdownLabel}` : '考试已归档'}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-none items-center gap-1 md:gap-2">
            <button
              type="button"
              onClick={onOpenQueue}
              className={cn(
                'relative inline-flex h-9 items-center gap-2 rounded-[10px] border px-3 text-xs font-medium transition-colors',
                queue.length > 0
                  ? 'border-amber-border bg-amber-soft text-amber-ink hover:brightness-[0.98]'
                  : 'border-line bg-surface text-ink-2 hover:bg-surface-2',
              )}
              aria-label={queue.length > 0 ? `待处理 ${queue.length} 项，打开列表` : '待处理事项'}
            >
              <Bell size={15} strokeWidth={2} />
              <span className="hidden sm:inline">待处理</span>
              <span className={cn('num inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold', queue.length > 0 ? 'bg-[var(--amber)] text-white' : 'bg-surface-3 text-ink-3')}>
                {queue.length}
              </span>
            </button>
            <IconButton icon={HelpCircle} label="原型说明" onClick={onOpenHelp} className="hidden sm:inline-flex" />
            <div className="mx-1 hidden h-6 w-px bg-line md:block" />
            <div className="flex items-center gap-2 rounded-[10px] px-1.5 py-1">
              <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-[var(--brand-soft)] text-xs font-semibold text-[var(--brand-ink)] ring-1 ring-[var(--seat-normal-border)]">
                {user.initials}
              </span>
              <div className="hidden leading-tight md:block">
                <div className="text-xs font-semibold text-ink">{user.name}</div>
                <div className="text-[10px] text-ink-3">{user.label}</div>
              </div>
            </div>
          </div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  )
}

export function PendingQueueDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { queue, navigate, stage } = useApp()
  const kindCounts = useMemo(() => ({
    login: queue.filter(item => item.kind === 'login').length,
    call: queue.filter(item => item.kind === 'call').length,
    alert: queue.filter(item => item.kind === 'alert').length,
  }), [queue])
  const roomName = (roomId: string) => ROOMS.find(room => room.id === roomId)?.locationName || ''

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={(
        <span className="flex items-center gap-2">
          待处理事项
          <span className="num inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-full bg-amber-soft px-1.5 text-[11px] font-bold text-amber-ink">{queue.length}</span>
        </span>
      )}
      description="全考场实时汇总。点击任意一项可进入对应考生的现场详情。"
      footer={(
        <>
          <Button variant="secondary" onClick={() => { onClose(); navigate('/records') }}>查看监考动态</Button>
          <Button variant="primary" iconRight={ArrowRight} onClick={() => { onClose(); navigate('/invigilation') }}>进入实时监考</Button>
        </>
      )}
    >
      {queue.length === 0 ? (
        <EmptyState
          icon={ShieldAlert}
          title={stage === 'live' ? '当前没有待处理事项' : '当前阶段暂无待处理事项'}
          description={stage === 'live' ? '登录申请、呼叫和报警都会汇总在这里。' : '考试开始后，登录申请、呼叫与报警会在这里汇总。'}
        />
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: '登录申请', value: kindCounts.login, tone: 'text-info', bg: 'bg-info-soft border-info-border' },
              { label: '考生呼叫', value: kindCounts.call, tone: 'text-amber-ink', bg: 'bg-amber-soft border-amber-border' },
              { label: '报警', value: kindCounts.alert, tone: 'text-danger', bg: 'bg-danger-soft border-danger-border' },
            ].map(item => (
              <div key={item.label} className={cn('rounded-xl border px-3 py-2.5', item.bg)}>
                <div className="text-[11px] text-ink-2">{item.label}</div>
                <div className={cn('num mt-1 text-xl font-semibold', item.tone)}>{item.value}</div>
              </div>
            ))}
          </div>
          <div className="space-y-2">
            {queue.map(item => {
              const Icon = item.kind === 'login' ? UserCheck : item.kind === 'call' ? PhoneCall : ShieldAlert
              const iconClass = item.kind === 'login' ? 'bg-info-soft text-info' : item.kind === 'call' ? 'bg-amber-soft text-amber-ink' : 'bg-danger-soft text-danger'
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onClose()
                    navigate(`/invigilation?seat=${item.examineeId}`)
                  }}
                  className="group flex w-full items-start gap-3 rounded-xl border border-line bg-surface p-3 text-left transition-all hover:border-line-strong hover:bg-surface-2"
                >
                  <span className={cn('mt-0.5 inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px]', iconClass)}>
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-semibold text-ink">{item.title}</span>
                      <span className="num flex-none text-[11px] text-ink-3">{item.time}</span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ink-2">{item.description}</span>
                    <span className="mt-1.5 flex items-center gap-2 text-[11px] text-ink-3">
                      <span>{roomName(item.roomId)}</span>
                      <span>·</span>
                      <span>座位 #{item.seat}</span>
                      <span className="ml-auto inline-flex items-center gap-0.5 font-medium text-brand opacity-0 transition-opacity group-hover:opacity-100">
                        去处理 <ArrowRight size={12} />
                      </span>
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
          <p className="px-1 text-[11px] leading-relaxed text-ink-3">离线考生不在“待处理”队列中统计，可通过实时监考的“离线”筛选查看。</p>
        </div>
      )}
    </Drawer>
  )
}

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { page } = useApp()
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="原型说明与使用指引"
      description="这是一版面向「单场考试工作台」的交互重构提案。"
      size="lg"
      footer={<Button variant="primary" onClick={onClose}>开始浏览</Button>}
    >
      <div className="space-y-4 text-[13px] leading-relaxed text-ink-2">
        <div className="rounded-xl border border-line bg-surface-2 p-4">
          <div className="mb-1 font-semibold text-ink">右下角「原型控制」</div>
          可切换<strong className="text-ink">角色</strong>（管理员 / 考试负责人 / 监考员 / 考生）、<strong className="text-ink">考试阶段</strong>（准备中 / 进行中 / 已结束）与<strong className="text-ink">当前页场景</strong>。切换结果会同步到地址栏，便于分享、刷新恢复。
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <div className="mb-1 font-semibold text-ink">建议优先体验</div>
            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed">
              <li>考试总览：阶段指挥卡与准备检查</li>
              <li>实时监考：待审核登录、报警处置、离线排查、正常巡检四种场景</li>
              <li>监考配置：显式保存、适用考生与收费确认</li>
              <li>考生入口：切换阶段与自主登录开关</li>
              <li>切到监考员 / 考生：观察权限与视角变化</li>
            </ul>
          </div>
          <div className="rounded-xl border border-line p-4">
            <div className="mb-1 font-semibold text-ink">边界说明</div>
            <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed">
              <li>所有数据均为前端模拟，不访问后端。</li>
              <li>视频画面、二维码为占位视觉，不提供真实音视频与扫码。</li>
              <li>操作会保留在内存中；刷新页面或点击“重置演示数据”可恢复初始状态。</li>
              <li>本原型覆盖单场考试内的全部页面；公开站、OMS 客户端、微信小程序与扫码降级页不在本轮范围。</li>
            </ul>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-ink-3">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface-3"><ScanEye size={15} /></span>
          当前页面：{PAGE_LABELS[page]} · 页面地图可在左侧导航查看
        </div>
      </div>
    </Modal>
  )
}

export function AccessDenied() {
  const { role, setRole, navigate } = useApp()
  const user = CURRENT_USERS[role]
  const fallback = roleFallbackPath(role)
  return (
    <div className="page-wrap">
      <div className="card mx-auto mt-10 max-w-xl p-8 text-center">
        <span className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-soft text-amber-ink">
          <CircleAlert size={23} />
        </span>
        <h1 className="text-xl font-semibold text-ink">当前角色无权访问该页面</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-2">
          当前身份为「{user.label}」。该页面属于考务准备或平台管理范围，监考员仅可进入与现场监考相关的页面。
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Button variant="primary" onClick={() => navigate(fallback)}>返回{fallback === '/invigilation' ? '实时监考' : '考试总览'}</Button>
          <Button variant="secondary" onClick={() => setRole('admin')}>切换为管理员</Button>
        </div>
      </div>
    </div>
  )
}

export function NotFound() {
  const { role, navigate } = useApp()
  const fallback = roleFallbackPath(role)
  return (
    <div className="page-wrap">
      <div className="card mx-auto mt-10 max-w-lg p-8 text-center">
        <span className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-surface-3 text-ink-2">
          <X size={22} />
        </span>
        <h1 className="text-xl font-semibold text-ink">页面不存在</h1>
        <p className="mt-2 text-sm text-ink-2">当前原型没有这个页面，请从左侧导航进入单场考试工作台。</p>
        <div className="mt-5">
          <Button variant="primary" onClick={() => navigate(fallback)}>返回工作台</Button>
        </div>
      </div>
    </div>
  )
}

export { StageBadge }
