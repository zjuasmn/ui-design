import type { LucideIcon } from 'lucide-react'
import {
  ClipboardList,
  Download,
  History,
  LayoutDashboard,
  LayoutGrid,
  ListChecks,
  Laptop,
  Map,
  Maximize2,
  MonitorCog,
  MonitorPlay,
  QrCode,
  ReceiptText,
  Settings,
  SlidersHorizontal,
  UserRoundCheck,
  Users,
  Video,
} from 'lucide-react'
import type { Role, Stage } from './data'

export type PageKey =
  | 'overview'
  | 'dashboard'
  | 'dashboard-supervisors'
  | 'dashboard-location-configs'
  | 'manage'
  | 'examinees'
  | 'records'
  | 'exports'
  | 'bills'
  | 'settings'
  | 'configs'
  | 'config-detail'
  | 'invigilation'
  | 'video-board'
  | 'answer-info'
  | 'monitor'
  | 'replay'
  | 'examinee-video'
  | 'landing'
  | 'not-found'

export interface NavItemDef {
  key: PageKey
  label: string
  path: string
  icon: LucideIcon
  badge?: 'pending'
}

export interface NavGroupDef {
  label: string
  items: NavItemDef[]
}

export const NAV_GROUPS: NavGroupDef[] = [
  {
    label: '总览',
    items: [{ key: 'overview', label: '考试总览', path: '/overview', icon: LayoutDashboard }],
  },
  {
    label: '考前准备',
    items: [
      { key: 'manage', label: '考场与座位', path: '/manage', icon: Map },
      { key: 'examinees', label: '考生名单', path: '/examinees', icon: Users },
      { key: 'dashboard-supervisors', label: '监考员', path: '/dashboard/supervisors', icon: UserRoundCheck },
      { key: 'dashboard-location-configs', label: '考场设置', path: '/dashboard/location-configs', icon: MonitorCog },
      { key: 'configs', label: '监考配置', path: '/configs', icon: SlidersHorizontal },
    ],
  },
  {
    label: '考试现场',
    items: [
      { key: 'dashboard', label: '考情看板', path: '/dashboard', icon: LayoutGrid },
      { key: 'invigilation', label: '实时监考', path: '/invigilation', icon: MonitorPlay, badge: 'pending' },
      { key: 'video-board', label: '视频监考', path: '/invigilation/video-board', icon: Video },
      { key: 'answer-info', label: '答题情况', path: '/invigilation/answer-info', icon: ListChecks },
      { key: 'monitor', label: '全屏监控', path: '/monitor', icon: Maximize2 },
      { key: 'replay', label: '录像回放', path: '/replay/e01', icon: History },
      { key: 'examinee-video', label: '实时桌面', path: '/examinee-video/e01', icon: Laptop },
    ],
  },
  {
    label: '记录与收尾',
    items: [
      { key: 'records', label: '监考动态', path: '/records', icon: ClipboardList, badge: 'pending' },
      { key: 'exports', label: '导出', path: '/exports', icon: Download },
      { key: 'bills', label: '账单', path: '/bills', icon: ReceiptText },
      { key: 'settings', label: '考试设置', path: '/settings', icon: Settings },
    ],
  },
]

export const CANDIDATE_LINK = { label: '考生入口预览', icon: QrCode }

export const PAGE_LABELS: Record<PageKey, string> = {
  overview: '考试总览',
  dashboard: '考情看板',
  'dashboard-supervisors': '监考员',
  'dashboard-location-configs': '考场设置',
  manage: '考场与座位',
  examinees: '考生名单',
  records: '监考动态',
  exports: '导出',
  bills: '账单',
  settings: '考试设置',
  configs: '监考配置',
  'config-detail': '配置详情',
  invigilation: '实时监考',
  'video-board': '视频监考',
  'answer-info': '答题情况',
  monitor: '全屏监控',
  replay: '录像回放',
  'examinee-video': '实时桌面',
  landing: '考生入口',
  'not-found': '页面不存在',
}

export const SUPERVISOR_PAGES: PageKey[] = [
  'overview',
  'dashboard',
  'dashboard-supervisors',
  'dashboard-location-configs',
  'examinees',
  'records',
  'invigilation',
  'video-board',
  'answer-info',
  'monitor',
  'replay',
  'examinee-video',
  'not-found',
]

export function canAccessPage(role: Role, page: PageKey): boolean {
  if (role === 'candidate') return page === 'landing'
  if (page === 'landing') return false
  if (role === 'supervisor') return SUPERVISOR_PAGES.includes(page)
  return true
}

export function roleFallbackPath(role: Role): string {
  if (role === 'candidate') return '/landing'
  if (role === 'supervisor') return '/invigilation'
  return '/overview'
}

export function activeNavKey(page: PageKey): PageKey {
  if (page === 'config-detail') return 'configs'
  return page
}

export interface ScenarioOption {
  id: string
  label: string
  hint?: string
}

export const LIVE_SCENARIO_EXAMINEE: Record<string, string> = {
  login: 'e06',
  alert: 'e03',
  offline: 'e05',
  normal: 'e01',
}

export function getScenarioOptions(page: PageKey, stage: Stage): ScenarioOption[] {
  if (page === 'overview') {
    return stage === 'prep'
      ? [
          { id: 'ready', label: '准备就绪', hint: '6 项准备检查全部通过' },
          { id: 'gaps', label: '2 项待处理', hint: '座位未排完 / 客户端未绑定' },
        ]
      : []
  }
  if (page === 'manage') {
    return stage === 'prep'
      ? [
          { id: 'ready', label: '已排座', hint: '全部考生已分配座位' },
          { id: 'unassigned', label: '2 人待分配', hint: '演示未分配考生与空座位' },
        ]
      : []
  }
  if (page === 'examinees') {
    return [
      { id: 'all', label: '全部考生', hint: '查看全部 30 名考生' },
      { id: 'attention', label: '只看需关注', hint: '待审核 / 离线 / 报警 / 禁用' },
    ]
  }
  if (page === 'invigilation' || page === 'video-board' || page === 'answer-info' || page === 'monitor') {
    if (stage !== 'live') return []
    return [
      { id: 'login', label: '待审核登录', hint: '选中周八，查看登录申请审核' },
      { id: 'alert', label: '报警处置', hint: '选中王五，查看疑似作弊进程' },
      { id: 'offline', label: '离线排查', hint: '选中陈七，查看客户端离线' },
      { id: 'normal', label: '正常巡检', hint: '选中张三，查看正常考生详情' },
    ]
  }
  if (page === 'exports') {
    return stage === 'prep'
      ? []
      : [
          { id: 'tasks', label: '有导出任务', hint: '查看生成中与已完成的导出' },
          { id: 'empty', label: '空状态', hint: '查看无任务时的引导' },
        ]
  }
  if (page === 'landing') {
    return [
      { id: 'off', label: '自主登录关闭', hint: '考生向监考老师获取凭证' },
      { id: 'on', label: '自主登录开启', hint: '考生可自助获取考号密码' },
    ]
  }
  return []
}

export function getDefaultScenario(page: PageKey, stage: Stage): string {
  const options = getScenarioOptions(page, stage)
  return options[0]?.id || 'default'
}

export interface ParsedRoute {
  page: PageKey
  params: Record<string, string>
}

export function parseRoute(path: string): ParsedRoute {
  const clean = (path || '/').split('?')[0].replace(/\/+$/, '') || '/'
  const segments = clean.split('/').filter(Boolean)
  if (segments.length === 0) return { page: 'overview', params: {} }
  const [a, b, c] = segments
  if (a === 'overview') return { page: 'overview', params: {} }
  if (a === 'dashboard') {
    if (b === 'supervisors') return { page: 'dashboard-supervisors', params: {} }
    if (b === 'location-configs') return { page: 'dashboard-location-configs', params: {} }
    return { page: 'dashboard', params: {} }
  }
  if (a === 'manage') return { page: 'manage', params: {} }
  if (a === 'examinees') return { page: 'examinees', params: {} }
  if (a === 'records') return { page: 'records', params: {} }
  if (a === 'exports') return { page: 'exports', params: {} }
  if (a === 'bills') return { page: 'bills', params: {} }
  if (a === 'settings') return { page: 'settings', params: {} }
  if (a === 'configs') {
    if (b) return { page: 'config-detail', params: { configId: b } }
    return { page: 'configs', params: {} }
  }
  if (a === 'invigilation') {
    if (b === 'video-board') return { page: 'video-board', params: {} }
    if (b === 'answer-info') return { page: 'answer-info', params: {} }
    return { page: 'invigilation', params: {} }
  }
  if (a === 'monitor') return { page: 'monitor', params: {} }
  if (a === 'replay') return { page: 'replay', params: { examineeId: b || 'e01' } }
  if (a === 'examinee-video') return { page: 'examinee-video', params: { examineeId: b || 'e01' } }
  if (a === 'landing') return { page: 'landing', params: {} }
  return { page: 'not-found', params: {} }
}

export const FULLSCREEN_PAGES: PageKey[] = ['monitor', 'examinee-video']

export const PAGE_META: Record<PageKey, { group: string; title: string }> = {
  overview: { group: '总览', title: '考试总览' },
  dashboard: { group: '考试现场', title: '考情看板' },
  'dashboard-supervisors': { group: '考前准备', title: '监考员' },
  'dashboard-location-configs': { group: '考前准备', title: '考场设置' },
  manage: { group: '考前准备', title: '考场与座位' },
  examinees: { group: '考前准备', title: '考生名单' },
  records: { group: '记录与收尾', title: '监考动态' },
  exports: { group: '记录与收尾', title: '导出' },
  bills: { group: '记录与收尾', title: '账单' },
  settings: { group: '记录与收尾', title: '考试设置' },
  configs: { group: '考前准备', title: '监考配置' },
  'config-detail': { group: '考前准备', title: '配置详情' },
  invigilation: { group: '考试现场', title: '实时监考' },
  'video-board': { group: '考试现场', title: '视频监考' },
  'answer-info': { group: '考试现场', title: '答题情况' },
  monitor: { group: '考试现场', title: '全屏监控' },
  replay: { group: '考试现场', title: '录像回放' },
  'examinee-video': { group: '考试现场', title: '实时桌面' },
  landing: { group: '考生', title: '考生入口' },
  'not-found': { group: '', title: '页面不存在' },
}
