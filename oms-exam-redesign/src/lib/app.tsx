import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  buildExaminees,
  buildRecords,
  DEFAULT_CONFIG_ID,
  EXAM,
  getConfigUsage,
  getDefaultConfigIdForExaminee,
  getQueue,
  INITIAL_CONFIGS,
  summarize,
  type BuildOptions,
  type ExamineeRow,
  type MonitorConfig,
  type QueueItem,
  type RecordItem,
  type RequestDecision,
  type Role,
  type Stage,
  type Summary,
  type Theme,
} from './data'
import {
  canAccessPage,
  getDefaultScenario,
  getScenarioOptions,
  parseRoute,
  roleFallbackPath,
  type PageKey,
} from './navigation'

export interface AppState {
  role: Role
  stage: Stage
  theme: Theme
  scenario: string
  path: string
  params: Record<string, string>
  query: Record<string, string>
  page: PageKey
}

export interface ToastItem {
  id: number
  title: string
  description?: string
  tone?: 'default' | 'success' | 'warning' | 'danger'
  actionLabel?: string
  onAction?: () => void
}

interface AppContextValue extends AppState {
  navigate: (to: string, options?: { replace?: boolean }) => void
  setQuery: (patch: Record<string, string | undefined>, options?: { replace?: boolean }) => void
  setRole: (role: Role) => void
  setStage: (stage: Stage) => void
  setScenario: (scenario: string) => void
  setTheme: (theme: Theme) => void
  hrefFor: (to: string) => string
  examinees: ExamineeRow[]
  summary: Summary
  queue: QueueItem[]
  records: RecordItem[]
  configs: MonitorConfig[]
  configUsage: Record<string, number>
  resolvedQueueIds: Set<string>
  requestDecisions: Record<string, RequestDecision>
  endedOverrides: Set<string>
  resolveQueue: (queueId: string) => void
  approveRequest: (requestId: string, decision: RequestDecision) => void
  markAllHandled: () => void
  markNoShow: (examineeIds: string[]) => void
  resetRuntime: () => void
  updateConfig: (config: MonitorConfig) => void
  addConfig: (name: string, templateId: string) => string
  deleteConfig: (configId: string) => void
  addExamineesToConfig: (configId: string, examineeIds: string[]) => void
  removeExamineeFromConfig: (configId: string, examineeId: string) => void
  toasts: ToastItem[]
  pushToast: (toast: Omit<ToastItem, 'id'>) => void
  dismissToast: (id: number) => void
}

const AppContext = createContext<AppContextValue | null>(null)

const VALID_ROLES: Role[] = ['admin', 'owner', 'supervisor', 'candidate']
const VALID_STAGES: Stage[] = ['prep', 'live', 'ended']

function parseHash(): { path: string; query: Record<string, string> } {
  const raw = window.location.hash.replace(/^#/, '') || '/overview'
  const [pathPart, search = ''] = raw.split('?')
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`
  const query: Record<string, string> = {}
  new URLSearchParams(search).forEach((value, key) => {
    query[key] = value
  })
  return { path: path || '/overview', query }
}

function canonicalPath(path: string, page: PageKey, params: Record<string, string>): string {
  if (page === 'replay') return `/replay/${params.examineeId || 'e01'}`
  if (page === 'examinee-video') return `/examinee-video/${params.examineeId || 'e01'}`
  return path
}

function resolveInitial(): AppState {
  const { path: rawPath, query } = parseHash()
  const parsed = parseRoute(rawPath)
  let page = parsed.page
  let role: Role = VALID_ROLES.includes(query.role as Role) ? (query.role as Role) : 'admin'
  let stage: Stage = VALID_STAGES.includes(query.stage as Stage) ? (query.stage as Stage) : 'live'
  let theme: Theme = query.theme === 'dark' ? 'dark' : 'light'
  let path = canonicalPath(rawPath, page, parsed.params)

  if (page === 'landing') {
    role = 'candidate'
  }
  if (role === 'candidate') {
    page = 'landing'
    path = '/landing'
  } else if (!canAccessPage(role, page)) {
    path = roleFallbackPath(role)
    page = parseRoute(path).page
  }

  const scenarioOptions = getScenarioOptions(page, stage)
  const scenario = scenarioOptions.some(item => item.id === query.sc)
    ? query.sc
    : getDefaultScenario(page, stage)

  const nextQuery: Record<string, string> = {}
  if (query.seat && ['invigilation', 'video-board', 'answer-info', 'monitor'].includes(page)) nextQuery.seat = query.seat

  return {
    role,
    stage,
    theme,
    scenario,
    path,
    params: parseRoute(path).params,
    query: nextQuery,
    page,
  }
}

function liveFamily(page: PageKey): boolean {
  return ['invigilation', 'video-board', 'answer-info', 'monitor'].includes(page)
}

function buildHash(state: Pick<AppState, 'role' | 'stage' | 'theme' | 'scenario' | 'path' | 'page' | 'query'>): string {
  const params = new URLSearchParams()
  params.set('role', state.role)
  params.set('stage', state.stage)
  params.set('theme', state.theme)
  const options = getScenarioOptions(state.page, state.stage)
  if (options.length > 0) params.set('sc', state.scenario)
  Object.entries(state.query).forEach(([key, value]) => {
    if (value) params.set(key, value)
  })
  return `#${state.path}?${params.toString()}`
}

function hrefForState(to: string, state: AppState): string {
  const [pathPart, search = ''] = to.split('?')
  const parsedPath = pathPart.startsWith('/') ? pathPart : `/${pathPart}`
  let page = parseRoute(parsedPath).page
  let path = canonicalPath(parsedPath, page, parseRoute(parsedPath).params)
  let role = state.role
  if (page === 'landing') role = 'candidate'
  if (role === 'candidate') {
    page = 'landing'
    path = '/landing'
  } else if (!canAccessPage(role, page)) {
    path = roleFallbackPath(role)
    page = parseRoute(path).page
  }
  const extra: Record<string, string> = {}
  new URLSearchParams(search).forEach((value, key) => { extra[key] = value })
  const next: AppState = {
    ...state,
    role,
    page,
    path,
    params: parseRoute(path).params,
    query: extra,
    scenario: getDefaultScenario(page, state.stage),
  }
  return buildHash(next)
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => resolveInitial())
  const stateRef = useRef(state)
  stateRef.current = state

  const [resolvedQueueIds, setResolvedQueueIds] = useState<Set<string>>(new Set())
  const [requestDecisions, setRequestDecisions] = useState<Record<string, RequestDecision>>({})
  const [endedOverrides, setEndedOverrides] = useState<Set<string>>(new Set())
  const [configs, setConfigs] = useState<MonitorConfig[]>(() => INITIAL_CONFIGS.map(cfg => ({ ...cfg, allowedDomains: [...cfg.allowedDomains], videoRoles: [...cfg.videoRoles], assignedIds: [...cfg.assignedIds] })))
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const toastIdRef = useRef(1)

  const dismissToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(item => item.id !== id))
  }, [])

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = toastIdRef.current++
    setToasts(prev => [...prev.slice(-2), { ...toast, id }])
    window.setTimeout(() => {
      setToasts(prev => prev.filter(item => item.id !== id))
    }, toast.onAction ? 6500 : 4200)
  }, [])

  const syncUrl = useCallback((next: AppState, mode: 'push' | 'replace') => {
    const hash = buildHash(next)
    const url = `${window.location.pathname}${window.location.search}${hash}`
    if (mode === 'replace') window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
  }, [])

  const applyState = useCallback((next: AppState, mode: 'push' | 'replace' = 'push') => {
    setState(next)
    stateRef.current = next
    syncUrl(next, mode)
  }, [syncUrl])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
  }, [state.theme])

  useEffect(() => {
    // Canonicalise the address on first load (for example a candidate URL or a
    // supervisor deep link that had to be redirected) so reload/share stays in sync.
    const initial = stateRef.current
    const canonical = buildHash(initial)
    if (window.location.hash !== canonical) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${canonical}`)
    }
  }, [])

  useEffect(() => {
    const onPop = () => {
      const next = resolveInitial()
      setState(next)
      stateRef.current = next
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener('hashchange', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('hashchange', onPop)
    }
  }, [])

  useEffect(() => {
    document.title = `${state.page === 'landing' ? '考生入口' : 'OMS 单场考试'} · ${EXAM.name} · 产品原型`
  }, [state.page])

  const navigate = useCallback((to: string, options: { replace?: boolean } = {}) => {
    const current = stateRef.current
    const [pathPart, search = ''] = to.split('?')
    const rawPath = pathPart.startsWith('/') ? pathPart : `/${pathPart}`
    const parsedTarget = parseRoute(rawPath)
    let page = parsedTarget.page
    let role = current.role
    let path = canonicalPath(rawPath, page, parsedTarget.params)

    const extra: Record<string, string> = {}
    new URLSearchParams(search).forEach((value, key) => { extra[key] = value })

    if (page === 'landing') role = 'candidate'
    if (role === 'candidate') {
      page = 'landing'
      path = '/landing'
    } else if (!canAccessPage(role, page)) {
      path = roleFallbackPath(role)
      page = parseRoute(path).page
    }

    const options2 = getScenarioOptions(page, current.stage)
    let scenario = current.scenario
    if (extra.sc && options2.some(item => item.id === extra.sc)) {
      scenario = extra.sc
      delete extra.sc
    } else if (page !== current.page || !options2.some(item => item.id === scenario)) {
      scenario = getDefaultScenario(page, current.stage)
    }

    const nextQuery: Record<string, string> = { ...extra }
    if (liveFamily(page) && liveFamily(current.page) && !nextQuery.seat && current.query.seat && !extra.seat) {
      nextQuery.seat = current.query.seat
    }
    // Navigating to a live view with an explicit seat must preserve it; only stale
    // seat selections from an earlier live page are not carried across pages.
    if (liveFamily(page) && !liveFamily(current.page) && !extra.seat) {
      delete nextQuery.seat
    }

    const next: AppState = {
      ...current,
      role,
      page,
      path,
      params: parseRoute(path).params,
      query: nextQuery,
      scenario,
    }
    applyState(next, options.replace ? 'replace' : 'push')
  }, [applyState])

  const setQuery = useCallback((patch: Record<string, string | undefined>, options: { replace?: boolean } = {}) => {
    const current = stateRef.current
    const query = { ...current.query }
    Object.entries(patch).forEach(([key, value]) => {
      if (value === undefined || value === '') delete query[key]
      else query[key] = value
    })
    applyState({ ...current, query }, options.replace === false ? 'push' : 'replace')
  }, [applyState])

  const setScenario = useCallback((scenario: string) => {
    const current = stateRef.current
    const options = getScenarioOptions(current.page, current.stage)
    if (!options.some(item => item.id === scenario)) return
    const query = { ...current.query }
    delete query.seat
    applyState({ ...current, scenario, query }, 'replace')
  }, [applyState])

  const setStage = useCallback((stage: Stage) => {
    const current = stateRef.current
    const options = getScenarioOptions(current.page, stage)
    const scenario = options.some(item => item.id === current.scenario) ? current.scenario : getDefaultScenario(current.page, stage)
    const query = { ...current.query }
    delete query.seat
    applyState({ ...current, stage, scenario, query }, 'replace')
  }, [applyState])

  const setRole = useCallback((role: Role) => {
    const current = stateRef.current
    if (role === current.role) return
    let path = current.path
    let page = current.page
    let redirected = false

    if (role === 'candidate') {
      path = '/landing'
      page = 'landing'
      redirected = true
    } else if (current.role === 'candidate' || !canAccessPage(role, page)) {
      path = roleFallbackPath(role)
      page = parseRoute(path).page
      redirected = true
    }

    const query = { ...current.query }
    if (!liveFamily(page)) delete query.seat
    const options = getScenarioOptions(page, current.stage)
    const scenario = options.some(item => item.id === current.scenario) ? current.scenario : getDefaultScenario(page, current.stage)
    applyState({
      ...current,
      role,
      path,
      page,
      params: parseRoute(path).params,
      query,
      scenario,
    }, 'push')

    if (redirected) {
      if (role === 'candidate') {
        pushToast({ title: '已切换到考生视角', description: '当前展示考生入口页面；可通过右下角原型控制切回。', tone: 'default' })
      } else if (role === 'supervisor') {
        pushToast({ title: '已切换为监考员', description: '监考员不可访问考务配置页面，已返回实时监考。', tone: 'default' })
      } else {
        pushToast({ title: '已切换角色', description: '已返回当前角色可访问的页面。', tone: 'default' })
      }
    }
  }, [applyState, pushToast])

  const setTheme = useCallback((theme: Theme) => {
    const current = stateRef.current
    applyState({ ...current, theme }, 'replace')
  }, [applyState])

  const hrefFor = useCallback((to: string) => hrefForState(to, stateRef.current), [])

  const examinees = useMemo(() => buildExaminees(state.stage, state.scenario, { requestDecisions, endedOverrides, configs }), [state.stage, state.scenario, requestDecisions, endedOverrides, configs])
  const queue = useMemo(() => getQueue(state.stage, examinees, resolvedQueueIds), [state.stage, examinees, resolvedQueueIds])
  const summary = useMemo(() => {
    const base = summarize(examinees)
    return {
      ...base,
      pendingLogin: queue.filter(item => item.kind === 'login').length,
      calling: queue.filter(item => item.kind === 'call').length,
      warnings: queue.filter(item => item.kind === 'alert').length,
      pendingActions: queue.length,
    }
  }, [examinees, queue])
  const records = useMemo(() => buildRecords(state.stage, resolvedQueueIds, requestDecisions, endedOverrides), [state.stage, resolvedQueueIds, requestDecisions, endedOverrides])
  const configUsage = useMemo(() => getConfigUsage(examinees, configs), [examinees, configs])

  const resolveQueue = useCallback((queueId: string) => {
    if (queueId.startsWith('q-login')) {
      pushToast({ title: '登录申请需要审核', description: '请在实时监考中通过或拒绝登录申请，不能仅标记为已处理。', tone: 'warning' })
      return
    }
    setResolvedQueueIds(prev => new Set(prev).add(queueId))
    pushToast({
      title: '已标记为已处理',
      description: '对应动态状态已更新为“已处理”。',
      tone: 'success',
      actionLabel: '撤销',
      onAction: () => setResolvedQueueIds(prev => { const next = new Set(prev); next.delete(queueId); return next }),
    })
  }, [pushToast])

  const approveRequest = useCallback((requestId: string, decision: RequestDecision) => {
    const req = LOGIN_QUEUE_MAP[requestId]
    setRequestDecisions(prev => ({ ...prev, [requestId]: decision }))
    if (req) {
      setResolvedQueueIds(prev => new Set(prev).add(req))
    }
    pushToast({
      title: decision === 'approved' ? '已通过登录申请' : '已拒绝登录申请',
      description: decision === 'approved' ? '考生客户端将自动完成登录，异常情况可撤销。' : '考生端会收到拒绝提示，可重新提交申请。',
      tone: decision === 'approved' ? 'success' : 'default',
      actionLabel: '撤销',
      onAction: () => {
        setRequestDecisions(prev => {
          const next = { ...prev }
          delete next[requestId]
          return next
        })
        if (req) setResolvedQueueIds(prev => { const next = new Set(prev); next.delete(req); return next })
      },
    })
  }, [pushToast])

  const markAllHandled = useCallback(() => {
    const actionable = queue.filter(item => item.kind !== 'login')
    if (actionable.length === 0) {
      pushToast({ title: queue.length > 0 ? '还需在实时监考中审核登录申请' : '暂无需处理的动态', tone: 'default' })
      return
    }
    setResolvedQueueIds(prev => {
      const next = new Set(prev)
      actionable.forEach(item => next.add(item.id))
      return next
    })
    const loginCount = queue.filter(item => item.kind === 'login').length
    pushToast({
      title: `已处理 ${actionable.length} 条监控动态`,
      description: loginCount > 0 ? `还有 ${loginCount} 条登录申请，请在实时监考中审核。` : undefined,
      tone: 'success',
    })
  }, [queue, pushToast])

  const markNoShow = useCallback((examineeIds: string[]) => {
    setEndedOverrides(prev => {
      const next = new Set(prev)
      examineeIds.forEach(id => next.add(id))
      return next
    })
    pushToast({
      title: `已标记 ${examineeIds.length} 名考生缺考`,
      description: '考生已结束本场考试；如需恢复，可在 5 秒内撤销。',
      tone: 'success',
      actionLabel: '撤销',
      onAction: () => setEndedOverrides(prev => {
        const next = new Set(prev)
        examineeIds.forEach(id => next.delete(id))
        return next
      }),
    })
  }, [pushToast])

  const resetRuntime = useCallback(() => {
    setResolvedQueueIds(new Set())
    setRequestDecisions({})
    setEndedOverrides(new Set())
    setConfigs(INITIAL_CONFIGS.map(cfg => ({ ...cfg, allowedDomains: [...cfg.allowedDomains], videoRoles: [...cfg.videoRoles], assignedIds: [...cfg.assignedIds] })))
    pushToast({ title: '演示数据已重置', description: '已恢复未处理动态、登录申请与配置初始状态。', tone: 'default' })
  }, [pushToast])

  const updateConfig = useCallback((config: MonitorConfig) => {
    setConfigs(prev => prev.map(item => item.id === config.id ? config : item))
  }, [])

  const addConfig = useCallback((name: string, templateId: string) => {
    const template = configs.find(item => item.id === templateId) || configs[0]
    const id = `custom-${Date.now()}`
    const next: MonitorConfig = {
      ...template,
      id,
      name,
      isDefault: false,
      description: '基于模板创建的自定义配置。',
      allowedDomains: [...template.allowedDomains],
      videoRoles: [...template.videoRoles],
      assignedIds: [],
    }
    setConfigs(prev => [...prev, next])
    return id
  }, [configs])

  const deleteConfig = useCallback((configId: string) => {
    setConfigs(prev => prev.filter(item => item.id !== configId))
  }, [])

  const addExamineesToConfig = useCallback((configId: string, examineeIds: string[]) => {
    setConfigs(prev => prev.map(cfg => {
      if (cfg.id === configId) {
        return { ...cfg, assignedIds: Array.from(new Set([...cfg.assignedIds, ...examineeIds])) }
      }
      if (!cfg.isDefault) {
        return { ...cfg, assignedIds: cfg.assignedIds.filter(id => !examineeIds.includes(id)) }
      }
      return cfg
    }))
  }, [])

  const removeExamineeFromConfig = useCallback((configId: string, examineeId: string) => {
    setConfigs(prev => prev.map(cfg => cfg.id === configId ? { ...cfg, assignedIds: cfg.assignedIds.filter(id => id !== examineeId) } : cfg))
  }, [])

  // If configs are replaced, ensure caller pages recompute; examinee configIds derive from configs.
  useEffect(() => {
    // Keep assigned IDs coherent with duplicate selections across configs.
    setConfigs(prev => {
      const seen = new Set<string>()
      return prev.map(cfg => {
        if (cfg.isDefault) return cfg
        const assignedIds = cfg.assignedIds.filter(id => {
          if (seen.has(id)) return false
          seen.add(id)
          return true
        })
        return assignedIds.length === cfg.assignedIds.length ? cfg : { ...cfg, assignedIds }
      })
    })
  }, [configs.length])

  const value: AppContextValue = {
    ...state,
    navigate,
    setQuery,
    setRole,
    setStage,
    setScenario,
    setTheme,
    hrefFor,
    examinees,
    summary,
    queue,
    records,
    configs,
    configUsage,
    resolvedQueueIds,
    requestDecisions,
    endedOverrides,
    resolveQueue,
    approveRequest,
    markAllHandled,
    markNoShow,
    resetRuntime,
    updateConfig,
    addConfig,
    deleteConfig,
    addExamineesToConfig,
    removeExamineeFromConfig,
    toasts,
    pushToast,
    dismissToast,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

const LOGIN_QUEUE_MAP: Record<string, string> = {
  'lr-e06': 'q-login-e06',
  'lr-e24': 'q-login-e24',
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

export function Link({
  to,
  children,
  onClick,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const { navigate, hrefFor } = useApp()
  const href = hrefFor(to)
  return (
    <a
      href={href}
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
        event.preventDefault()
        onClick?.(event)
        navigate(to)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}

export { getDefaultConfigIdForExaminee }
