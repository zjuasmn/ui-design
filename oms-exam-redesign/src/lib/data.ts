/* ------------------------------------------------------------------ */
/* Prototype domain data & pure helpers                                */
/* All data is synthetic and in-memory — it exists to exercise states  */
/* in the redesign proposal, not to mirror the production API.         */
/* ------------------------------------------------------------------ */

export type Stage = 'prep' | 'live' | 'ended'
export type Role = 'admin' | 'owner' | 'supervisor' | 'candidate'
export type Theme = 'light' | 'dark'
export type RoomId = 'r1' | 'r2'

export interface ExamInfo {
  id: string
  name: string
  code: string
  dateLabel: string
  timeRange: string
  timezone: string
  problemSet: string
  examGroup: string
  owner: string
  interfaceType: string
}

export const EXAM: ExamInfo = {
  id: 'oms-2026-fall',
  name: '2026 秋季 OMS 监考',
  code: 'OMSC-20261229',
  dateLabel: '2026 年 12 月 29 日（周二）',
  timeRange: '19:00 – 23:00',
  timezone: '北京时间（UTC+8）',
  problemSet: '2026 秋季程序设计考试',
  examGroup: '2026 秋季期末考试',
  owner: '李敏',
  interfaceType: 'NEW_PTA',
}

export interface StageMeta {
  label: string
  shortLabel: string
  nowLabel: string
  nowTime: string
  countdownLabel: string
  countdownHint: string
  heroTitle: string
  heroDesc: string
  nextEvent: string
  nextEventTime: string
  nextEventHint: string
}

export const STAGE_META: Record<Stage, StageMeta> = {
  prep: {
    label: '准备中',
    shortLabel: '准备中',
    nowLabel: '今天 17:45',
    nowTime: '17:45',
    countdownLabel: '01:15:00',
    countdownHint: '距监考开始',
    heroTitle: '距监考开始还有 01:15:00',
    heroDesc: '考试将于今天 19:00 开始。请先完成准备检查，确认考场、座位、监考员与考生端配置均已就绪。',
    nextEvent: '题目集开放',
    nextEventTime: '18:30',
    nextEventHint: '45 分钟后',
  },
  live: {
    label: '进行中',
    shortLabel: '进行中',
    nowLabel: '今天 20:18',
    nowTime: '20:18',
    countdownLabel: '02:41:32',
    countdownHint: '距考试结束',
    heroTitle: '考试进行中',
    heroDesc: '第一考场、第二考场正在进行。当前有 5 项待处理事项，其中 2 条登录申请需要尽快审核。',
    nextEvent: '考试结束',
    nextEventTime: '23:00',
    nextEventHint: '剩余 02:41:32',
  },
  ended: {
    label: '已结束',
    shortLabel: '已结束',
    nowLabel: '今天 23:08',
    nowTime: '23:08',
    countdownLabel: '已结束',
    countdownHint: '考试已归档',
    heroTitle: '考试已结束',
    heroDesc: '本场考试共 30 名考生参加，现场画面与监考记录已归档。建议核对未处理动态，并完成导出与账单确认。',
    nextEvent: '考试归档',
    nextEventTime: '已完成',
    nextEventHint: '记录已归档',
  },
}

export interface Room {
  id: RoomId
  name: string
  locationName: string
  shortLocation: string
  mode: '线下' | '线上'
  capacity: number
  allowedVersions: string[]
}

export const ROOMS: Room[] = [
  {
    id: 'r1',
    name: '第一考场',
    locationName: '杭州考点 · 第一考场',
    shortLocation: '杭州',
    mode: '线下',
    capacity: 16,
    allowedVersions: ['2.4.1', '2.3.0'],
  },
  {
    id: 'r2',
    name: '第二考场',
    locationName: '宁波考点 · 第二考场',
    shortLocation: '宁波',
    mode: '线上',
    capacity: 14,
    allowedVersions: ['2.4.1', '2.3.0'],
  },
]

export interface Supervisor {
  id: string
  name: string
  role: '主监考' | '监考员'
  rooms: RoomId[]
  phone: string
  checkedIn: boolean
}

export const SUPERVISORS: Supervisor[] = [
  { id: 's1', name: '李敏', role: '主监考', rooms: ['r1', 'r2'], phone: '138****2041', checkedIn: true },
  { id: 's2', name: '周航', role: '监考员', rooms: ['r1'], phone: '139****6820', checkedIn: true },
  { id: 's3', name: '陈悦', role: '监考员', rooms: ['r1'], phone: '137****9124', checkedIn: true },
  { id: 's4', name: '赵岚', role: '监考员', rooms: ['r2'], phone: '136****3087', checkedIn: true },
]

export const CURRENT_USERS: Record<Role, { name: string; label: string; initials: string; sub: string }> = {
  admin: { name: '管理员', label: '平台管理员', initials: '管', sub: '可管理全部页面与操作' },
  owner: { name: '李敏', label: '考试负责人', initials: '李', sub: '负责本场考试的编排与监考' },
  supervisor: { name: '周航', label: '监考员', initials: '周', sub: '第一考场监考员' },
  candidate: { name: '考生视角', label: '考生', initials: '考', sub: '查看考生入口' },
}

type RawTag =
  | 'normal'
  | 'calling'
  | 'warned-process'
  | 'warned-splitter'
  | 'offline'
  | 'pending'
  | 'ended'
  | 'banned'
  | 'not-login'

interface RawExaminee {
  id: string
  username: string
  name: string
  roomId: RoomId
  seat: number
  group: string
  tag: RawTag
  note: string
  score: number
  clientVersion: string
}

const ROOM1_NAMES = ['张三', '李四', '王五', '赵六', '陈七', '周八', '吴九', '郑十', '王十一', '冯十二', '陈十三', '褚十四', '卫十五', '蒋十六', '沈十七', '韩十八']
const ROOM2_NAMES = ['杨十九', '朱二十', '秦廿一', '尤廿二', '许廿三', '何廿四', '吕廿五', '施廿六', '张廿七', '孔廿八', '曹廿九', '严三十', '华卅一', '金卅二']

const RAW_TAGS: Record<string, RawTag> = {
  e02: 'calling',
  e03: 'warned-process',
  e05: 'offline',
  e06: 'pending',
  e07: 'ended',
  e12: 'not-login',
  e21: 'warned-splitter',
  e24: 'pending',
  e27: 'offline',
  e29: 'banned',
  e30: 'not-login',
}

const RAW_NOTES: Record<string, string> = {
  e05: '鼠标异常，已提醒考生',
  e03: '曾切换窗口，已口头警告',
  e06: '设备调试中，首次申请',
  e24: '请求登录',
  e29: '考场纪律处理',
  e12: '尚未到达考场',
}

const RAW_SCORES: Record<string, number> = {
  e01: 86, e02: 78, e03: 72, e04: 91, e05: 80, e06: 0, e07: 88, e08: 84, e09: 63, e10: 75,
  e11: 71, e12: 0, e13: 69, e14: 82, e15: 67, e16: 88, e17: 79, e18: 92, e19: 74, e20: 68,
  e21: 65, e22: 81, e23: 77, e24: 0, e25: 73, e26: 85, e27: 58, e28: 76, e29: 41, e30: 0,
}

function buildRawExaminees(): RawExaminee[] {
  const rows: RawExaminee[] = []
  ROOM1_NAMES.forEach((name, i) => {
    const id = `e${String(i + 1).padStart(2, '0')}`
    rows.push({
      id,
      username: `2026${String(i + 1).padStart(4, '0')}`,
      name,
      roomId: 'r1',
      seat: i + 1,
      group: i < 8 ? '计科2301' : '计科2302',
      tag: RAW_TAGS[id] || 'normal',
      note: RAW_NOTES[id] || '',
      score: RAW_SCORES[id] || 0,
      clientVersion: id === 'e15' ? '2.3.0' : '2.4.1',
    })
  })
  ROOM2_NAMES.forEach((name, i) => {
    const id = `e${String(i + 17).padStart(2, '0')}`
    rows.push({
      id,
      username: `2026${String(i + 17).padStart(4, '0')}`,
      name,
      roomId: 'r2',
      seat: i + 1,
      group: i < 7 ? '软工2301' : '网安2301',
      tag: RAW_TAGS[id] || 'normal',
      note: RAW_NOTES[id] || '',
      score: RAW_SCORES[id] || 0,
      clientVersion: id === 'e28' ? '2.3.0' : '2.4.1',
    })
  })
  return rows
}

export const RAW_EXAMINEES = buildRawExaminees()

export interface ExamineeRow {
  id: string
  username: string
  name: string
  roomId: RoomId | null
  seat: number | null
  group: string
  note: string
  clientVersion: string
  configId: string
  loginStatus: '已登录' | '未登录' | '已登出'
  online: boolean
  connected: boolean
  eligibility: '正常' | '已禁用'
  ended: boolean
  endedReason?: string
  warning?: { kind: 'process' | 'splitter'; title: string; description: string; at: string }
  pendingLogin: boolean
  calling: boolean
  cameraEnabled: boolean
  miniProgramConnected: boolean
  answerState: '已开考' | '未开考' | '已交卷'
  score: number
  startedAt?: string
  endedAt?: string
  tag: RawTag
}

export interface LoginRequest {
  id: string
  queueId: string
  examineeId: string
  submittedAt: string
  faceScore: number
  photoQuality: '正常' | '偏低'
  secondCamera: boolean
  envVideo: boolean
  note: string
}

export const LOGIN_REQUESTS: LoginRequest[] = [
  {
    id: 'lr-e06',
    queueId: 'q-login-e06',
    examineeId: 'e06',
    submittedAt: '20:16',
    faceScore: 62,
    photoQuality: '偏低',
    secondCamera: true,
    envVideo: true,
    note: '人脸比对相似度偏低，建议人工复核证件与本人。',
  },
  {
    id: 'lr-e24',
    queueId: 'q-login-e24',
    examineeId: 'e24',
    submittedAt: '20:14',
    faceScore: 91,
    photoQuality: '正常',
    secondCamera: true,
    envVideo: false,
    note: '第二机位照片正常，环境视频未上传。',
  },
]

export interface AlertItem {
  queueId: string
  examineeId: string
  kind: 'process' | 'splitter'
  title: string
  description: string
  at: string
  severity: 'high' | 'medium'
  evidence: string
}

export const ALERTS: AlertItem[] = [
  {
    queueId: 'q-alert-e03',
    examineeId: 'e03',
    kind: 'process',
    title: '检测到疑似作弊进程',
    description: '客户端上报进程 notepad.exe 在考试期间持续运行超过 30 秒。',
    at: '20:11',
    severity: 'high',
    evidence: '进程名 notepad.exe · PID 4821 · 首次出现 20:11:06',
  },
  {
    queueId: 'q-alert-e21',
    examineeId: 'e21',
    kind: 'splitter',
    title: '检测到分屏器接入',
    description: '客户端检测到外接显示扩展设备，可能用于分屏代考。',
    at: '20:08',
    severity: 'medium',
    evidence: '设备类型 DisplayLink · 接入时间 20:07:42',
  },
]

export interface QueueItem {
  id: string
  kind: 'login' | 'call' | 'alert'
  examineeId: string
  roomId: RoomId
  seat: number
  time: string
  title: string
  description: string
  severity: 'high' | 'medium' | 'normal'
  meta?: string
}

export interface RecordItem {
  id: string
  time: string
  queueId?: string
  kind: 'login' | 'alert' | 'call' | 'system' | 'manage' | 'offline' | 'end'
  examineeId?: string
  title: string
  description: string
  roomId?: RoomId
  handled: boolean
  severity?: 'high' | 'medium' | 'normal'
}

export interface EventItem {
  time: string
  title: string
  description: string
  state: 'done' | 'current' | 'upcoming'
}

export const LIVE_TIMELINE: EventItem[] = [
  { time: '18:30', title: '题目集开放', description: '考生可进入题目集查看考试说明', state: 'done' },
  { time: '19:00', title: '监考开始', description: '客户端开放登录，监考员进入现场', state: 'done' },
  { time: '19:10', title: '正式开考', description: '考试计时开始，开放答题', state: 'done' },
  { time: '19:30', title: '调试结束', description: '迟到考生不再允许入场', state: 'done' },
  { time: '23:00', title: '考试结束', description: '客户端强制交卷并关闭考试', state: 'upcoming' },
]

export const PREP_TIMELINE: EventItem[] = [
  { time: '18:30', title: '题目集开放', description: '考生可进入题目集查看考试说明', state: 'upcoming' },
  { time: '19:00', title: '监考开始', description: '客户端开放登录，监考员进入现场', state: 'upcoming' },
  { time: '19:10', title: '正式开考', description: '考试计时开始，开放答题', state: 'upcoming' },
  { time: '19:30', title: '调试结束', description: '迟到考生不再允许入场', state: 'upcoming' },
  { time: '23:00', title: '考试结束', description: '客户端强制交卷并关闭考试', state: 'upcoming' },
]

export const ENDED_TIMELINE: EventItem[] = LIVE_TIMELINE.map(item => ({ ...item, state: 'done' }))

export interface MonitorConfig {
  id: string
  name: string
  isDefault?: boolean
  description: string
  landingPage: string
  allowedDomains: string[]
  recording: boolean
  videoRoles: ('电脑摄像头' | '手机摄像头' | '电脑屏幕')[]
  topmostClient: boolean
  restrictNetwork: boolean
  processBlacklist: string
  keywordBlacklist: string
  keywordWhitelist: string
  assignedIds: string[]
}

export const DEFAULT_CONFIG_ID = 'default'
export const INITIAL_CONFIGS: MonitorConfig[] = [
  {
    id: 'default',
    name: '默认配置',
    isDefault: true,
    description: '未单独指定配置的考生默认使用本配置。',
    landingPage: 'https://oms.pintu.edu.cn/landing',
    allowedDomains: ['pintu.edu.cn', '*.pintu.edu.cn', 'cdn.pintu.edu.cn'],
    recording: true,
    videoRoles: ['电脑摄像头', '手机摄像头'],
    topmostClient: true,
    restrictNetwork: false,
    processBlacklist: 'notepad.exe\ncalc.exe\nobs64.exe',
    keywordBlacklist: '作弊\n答案\n代考',
    keywordWhitelist: 'pintu.edu.cn\npat-edu.org',
    assignedIds: [],
  },
  {
    id: 'online-dual',
    name: '线上双机位',
    description: '面向线上考试，开启双机位录制与网络访问限制。',
    landingPage: 'https://oms.pintu.edu.cn/landing',
    allowedDomains: ['pintu.edu.cn', '*.pintu.edu.cn'],
    recording: true,
    videoRoles: ['电脑摄像头', '手机摄像头'],
    topmostClient: false,
    restrictNetwork: true,
    processBlacklist: 'notepad.exe\ncalc.exe\nobs64.exe\ndiscord.exe',
    keywordBlacklist: '作弊\n答案\n代考',
    keywordWhitelist: 'pintu.edu.cn',
    assignedIds: ['e17', 'e18', 'e19', 'e20', 'e21', 'e22'],
  },
]

export const DEFAULT_CHECK_IN = { enable: true, beforeMinutes: 30 }

export type RequestDecision = 'approved' | 'denied'

export interface BuildOptions {
  requestDecisions?: Record<string, RequestDecision>
  endedOverrides?: Set<string>
  configs?: MonitorConfig[]
}

export function getDefaultConfigIdForExaminee(examineeId: string, configs: MonitorConfig[] = INITIAL_CONFIGS): string {
  const named = configs.find(cfg => !cfg.isDefault && cfg.assignedIds.includes(examineeId))
  return named ? named.id : DEFAULT_CONFIG_ID
}

export function buildExaminees(stage: Stage, scenario: string = 'ready', options: BuildOptions = {}): ExamineeRow[] {
  const { requestDecisions = {}, endedOverrides = new Set<string>(), configs = INITIAL_CONFIGS } = options

  return RAW_EXAMINEES.map(raw => {
    const configId = getDefaultConfigIdForExaminee(raw.id, configs)
    const unassigned = stage === 'prep' && (scenario === 'gaps' || scenario === 'unassigned') && (raw.id === 'e12' || raw.id === 'e30')
    const roomId = unassigned ? null : raw.roomId
    const seat = unassigned ? null : raw.seat

    const base: ExamineeRow = {
      id: raw.id,
      username: raw.username,
      name: raw.name,
      roomId,
      seat,
      group: raw.group,
      note: raw.note,
      clientVersion: raw.clientVersion,
      configId,
      loginStatus: '未登录',
      online: false,
      connected: !unassigned,
      eligibility: '正常',
      ended: false,
      pendingLogin: false,
      calling: false,
      cameraEnabled: false,
      miniProgramConnected: false,
      answerState: '未开考',
      score: 0,
      tag: raw.tag,
    }

    if (stage === 'prep') {
      return base
    }

    if (stage === 'ended') {
      return {
        ...base,
        loginStatus: '已登录',
        online: false,
        connected: false,
        eligibility: raw.id === 'e29' ? '已禁用' : '正常',
        ended: true,
        endedReason: raw.id === 'e29' ? '违规禁用' : raw.id === 'e07' ? '提前交卷' : raw.id === 'e12' || raw.id === 'e30' ? '缺考' : '正常交卷',
        answerState: '已交卷',
        score: raw.score,
        startedAt: raw.id === 'e12' || raw.id === 'e30' ? undefined : '19:10',
        endedAt: raw.id === 'e07' ? '20:02' : raw.id === 'e29' ? '19:42' : raw.id === 'e12' || raw.id === 'e30' ? undefined : '22:50',
      }
    }

    // Live stage
    if (raw.id === 'e06' || raw.id === 'e24') {
      const req = LOGIN_REQUESTS.find(item => item.examineeId === raw.id)
      const decision = req ? requestDecisions[req.id] : undefined
      if (decision === 'approved') {
        return {
          ...base,
          loginStatus: '已登录',
          online: true,
          connected: true,
          pendingLogin: false,
          cameraEnabled: true,
          miniProgramConnected: true,
          answerState: '已开考',
          score: 0,
          startedAt: '20:18',
        }
      }
      if (decision === 'denied') {
        return {
          ...base,
          loginStatus: '未登录',
          online: true,
          connected: true,
          pendingLogin: false,
          cameraEnabled: false,
          miniProgramConnected: true,
          answerState: '未开考',
        }
      }
      return {
        ...base,
        loginStatus: '未登录',
        online: true,
        connected: true,
        pendingLogin: true,
        cameraEnabled: false,
        miniProgramConnected: true,
        answerState: '未开考',
      }
    }

    if (endedOverrides.has(raw.id)) {
      return {
        ...base,
        loginStatus: '未登录',
        online: false,
        connected: false,
        cameraEnabled: false,
        miniProgramConnected: false,
        ended: true,
        endedReason: '标记缺考',
        answerState: '未开考',
        score: 0,
        startedAt: undefined,
        endedAt: '20:18',
      }
    }

    switch (raw.tag) {
      case 'calling':
        return { ...base, loginStatus: '已登录', online: true, connected: true, calling: true, cameraEnabled: true, miniProgramConnected: true, answerState: '已开考', score: raw.score, startedAt: '19:10', endedAt: '22:50' }
      case 'warned-process':
        return {
          ...base,
          loginStatus: '已登录',
          online: true,
          connected: true,
          cameraEnabled: true,
          miniProgramConnected: true,
          answerState: '已开考',
          score: raw.score,
          startedAt: '19:10',
          endedAt: '22:50',
          warning: {
            kind: 'process',
            title: '检测到疑似作弊进程',
            description: '客户端上报进程 notepad.exe 在考试期间持续运行超过 30 秒。',
            at: '20:11',
          },
        }
      case 'warned-splitter':
        return {
          ...base,
          loginStatus: '已登录',
          online: true,
          connected: true,
          cameraEnabled: true,
          miniProgramConnected: true,
          answerState: '已开考',
          score: raw.score,
          startedAt: '19:10',
          endedAt: '22:50',
          warning: {
            kind: 'splitter',
            title: '检测到分屏器接入',
            description: '客户端检测到外接显示扩展设备，可能用于分屏代考。',
            at: '20:08',
          },
        }
      case 'offline':
        return { ...base, loginStatus: '已登录', online: false, connected: false, cameraEnabled: true, miniProgramConnected: false, answerState: '已开考', score: raw.score, startedAt: '19:10', endedAt: '22:50' }
      case 'ended':
        return { ...base, loginStatus: '已登录', online: false, connected: false, cameraEnabled: false, miniProgramConnected: false, ended: true, endedReason: '提前交卷', answerState: '已交卷', score: raw.score, startedAt: '19:10', endedAt: '20:02' }
      case 'banned':
        return { ...base, loginStatus: '已登录', online: false, connected: false, cameraEnabled: false, miniProgramConnected: false, eligibility: '已禁用', ended: true, endedReason: '违规禁用', answerState: '已交卷', score: raw.score, startedAt: '19:10', endedAt: '19:42' }
      case 'not-login':
        return { ...base, loginStatus: '未登录', online: false, connected: true, answerState: '未开考' }
      default:
        return { ...base, loginStatus: '已登录', online: true, connected: true, cameraEnabled: true, miniProgramConnected: true, answerState: '已开考', score: raw.score, startedAt: '19:10', endedAt: '22:50' }
    }
  })
}

export interface Summary {
  total: number
  loggedIn: number
  notLoggedIn: number
  pendingLogin: number
  calling: number
  offline: number
  warnings: number
  ended: number
  banned: number
  answersStarted: number
  answersSubmitted: number
  avgScore: number
  pendingActions: number
}

export function summarize(rows: ExamineeRow[]): Summary {
  const total = rows.length
  const loggedIn = rows.filter(row => row.loginStatus === '已登录').length
  const notLoggedIn = rows.filter(row => row.loginStatus === '未登录').length
  const pendingLogin = rows.filter(row => row.pendingLogin).length
  const calling = rows.filter(row => row.calling && !row.ended).length
  const offline = rows.filter(row => row.loginStatus === '已登录' && !row.online && !row.ended && row.eligibility === '正常').length
  const warnings = rows.filter(row => !!row.warning && !row.ended).length
  const ended = rows.filter(row => row.ended && row.eligibility !== '已禁用').length
  const banned = rows.filter(row => row.eligibility === '已禁用').length
  const answersStarted = rows.filter(row => row.answerState === '已开考').length
  const answersSubmitted = rows.filter(row => row.answerState === '已交卷').length
  const scored = rows.filter(row => row.answerState !== '未开考' && row.score > 0)
  const avgScore = scored.length ? Math.round(scored.reduce((sum, row) => sum + row.score, 0) / scored.length) : 0
  return {
    total,
    loggedIn,
    notLoggedIn,
    pendingLogin,
    calling,
    offline,
    warnings,
    ended,
    banned,
    answersStarted,
    answersSubmitted,
    avgScore,
    pendingActions: pendingLogin + calling + warnings,
  }
}

export function getRoomStats(rows: ExamineeRow[]) {
  return ROOMS.map(room => {
    const roomRows = rows.filter(row => row.roomId === room.id)
    const summary = summarize(roomRows)
    return { room, rows: roomRows, summary }
  })
}

export function getQueue(stage: Stage, rows: ExamineeRow[], resolvedQueueIds: Set<string> = new Set()): QueueItem[] {
  if (stage !== 'live') return []
  const pendingLogin = rows.filter(row => row.pendingLogin)
  const items: QueueItem[] = []
  pendingLogin.forEach(row => {
    const req = LOGIN_REQUESTS.find(item => item.examineeId === row.id)
    if (!req || !row.roomId || row.seat === null) return
    if (resolvedQueueIds.has(req.queueId)) return
    items.push({
      id: req.queueId,
      kind: 'login',
      examineeId: row.id,
      roomId: row.roomId,
      seat: row.seat,
      time: req.submittedAt,
      title: `${row.name} 申请登录`,
      description: `人脸相似度 ${req.faceScore}%${req.photoQuality === '偏低' ? ' · 建议人工复核' : ' · 第二机位正常'}`,
      severity: req.photoQuality === '偏低' ? 'high' : 'normal',
      meta: req.note,
    })
  })
  const callingRow = rows.find(row => row.calling && !row.ended)
  if (callingRow && callingRow.roomId && callingRow.seat !== null) {
    if (!resolvedQueueIds.has(`q-call-${callingRow.id}`)) {
      items.push({
        id: `q-call-${callingRow.id}`,
      kind: 'call',
      examineeId: callingRow.id,
      roomId: callingRow.roomId,
      seat: callingRow.seat,
        time: '20:06',
        title: `${callingRow.name} 呼叫监考员`,
        description: '考生通过第二机位发起语音呼叫，等待监考员处理。',
        severity: 'high',
      })
    }
  }
  rows.forEach(row => {
    if (!row.warning || row.ended || !row.roomId || row.seat === null) return
    const alert = ALERTS.find(item => item.examineeId === row.id)
    if (!alert || resolvedQueueIds.has(alert.queueId)) return
    items.push({
      id: alert.queueId,
      kind: 'alert',
      examineeId: row.id,
      roomId: row.roomId,
      seat: row.seat,
      time: alert.at,
      title: `${row.name} · ${alert.title}`,
      description: alert.description,
      severity: alert.severity,
      meta: alert.evidence,
    })
  })
  return items
}

export function getAttentionRows(rows: ExamineeRow[]): ExamineeRow[] {
  return rows.filter(row => row.pendingLogin || row.calling || row.warning || (!row.online && row.loginStatus === '已登录' && !row.ended && row.eligibility === '正常') || row.eligibility === '已禁用')
}

export function buildRecords(
  stage: Stage,
  resolvedQueueIds: Set<string>,
  requestDecisions: Record<string, RequestDecision>,
  endedOverrides: Set<string>,
): RecordItem[] {
  if (stage === 'prep') {
    return [
      { id: 'prep-1', time: '17:20', kind: 'system', title: '监考员签到设置已保存', description: '签到开放时间：考试开始前 30 分钟', handled: true },
      { id: 'prep-2', time: '17:05', kind: 'manage', title: '第二考场客户端版本已更新', description: '允许登录版本：2.4.1、2.3.0', roomId: 'r2', handled: true },
      { id: 'prep-3', time: '16:40', kind: 'system', title: '准备检查已完成 4 / 6', description: '还有 2 项准备事项待确认', handled: true },
    ]
  }

  const pendingRecords: RecordItem[] = [
    {
      id: 'r-login-e06',
      time: '20:16',
      queueId: 'q-login-e06',
      kind: 'login',
      examineeId: 'e06',
      title: '周八 提交登录申请',
      description: '人脸相似度 62%，第二机位与环境视频已上传。',
      roomId: 'r1',
      handled: resolvedQueueIds.has('q-login-e06'),
      severity: 'high',
    },
    {
      id: 'r-login-e24',
      time: '20:14',
      queueId: 'q-login-e24',
      kind: 'login',
      examineeId: 'e24',
      title: '施廿六 提交登录申请',
      description: '人脸相似度 91%，环境视频未上传。',
      roomId: 'r2',
      handled: resolvedQueueIds.has('q-login-e24'),
      severity: 'normal',
    },
    {
      id: 'r-alert-e03',
      time: '20:11',
      queueId: 'q-alert-e03',
      kind: 'alert',
      examineeId: 'e03',
      title: '王五 检测到疑似作弊进程',
      description: '客户端上报进程 notepad.exe 持续运行超过 30 秒。',
      roomId: 'r1',
      handled: resolvedQueueIds.has('q-alert-e03'),
      severity: 'high',
    },
    {
      id: 'r-alert-e21',
      time: '20:08',
      queueId: 'q-alert-e21',
      kind: 'alert',
      examineeId: 'e21',
      title: '许廿三 检测到分屏器接入',
      description: '客户端检测到外接显示扩展设备。',
      roomId: 'r2',
      handled: resolvedQueueIds.has('q-alert-e21'),
      severity: 'medium',
    },
    {
      id: 'r-call-e02',
      time: '20:06',
      queueId: 'q-call-e02',
      kind: 'call',
      examineeId: 'e02',
      title: '李四 呼叫监考员',
      description: '考生通过第二机位发起语音呼叫。',
      roomId: 'r1',
      handled: resolvedQueueIds.has('q-call-e02'),
      severity: 'high',
    },
  ]

  const history: RecordItem[] = [
    { id: 'r-offline-e05', time: '20:04', kind: 'offline', examineeId: 'e05', title: '陈七 客户端离线', description: '最后心跳 20:04:12，已自动尝试重连。', roomId: 'r1', handled: true },
    { id: 'r-offline-e27', time: '20:01', kind: 'offline', examineeId: 'e27', title: '曹廿九 客户端离线', description: '最后心跳 20:01:36，等待监考员确认。', roomId: 'r2', handled: true },
    { id: 'r-end-e07', time: '20:02', kind: 'end', examineeId: 'e07', title: '吴九 提前交卷', description: '考生主动交卷，答题已保存。', roomId: 'r1', handled: true },
    { id: 'r-ban-e29', time: '19:42', kind: 'manage', examineeId: 'e29', title: '华卅一 因违规被禁用', description: '监考员执行禁用考生，原因：违规操作。', roomId: 'r2', handled: true, severity: 'high' },
    { id: 'r-deny-e12', time: '19:36', kind: 'login', examineeId: 'e12', title: '褚十四 登录申请被拒绝', description: '拒绝原因：证件照片不清晰，请重新拍摄。', roomId: 'r1', handled: true },
    { id: 'r-system-1930', time: '19:30', kind: 'system', title: '调试结束，正式开考', description: '迟到考生不再允许入场。', handled: true },
    { id: 'r-system-1910', time: '19:10', kind: 'system', title: '考试开始', description: '所有考场同步开始计时。', handled: true },
    { id: 'r-system-1900', time: '19:00', kind: 'system', title: '监考开始', description: '监考员进入现场，客户端开放登录。', handled: true },
  ]

  if (stage === 'ended') {
    return [
      { id: 'r-system-2300', time: '23:00', kind: 'system', title: '考试结束，现场归档', description: '客户端强制交卷，监考画面与记录已归档。', handled: true },
      { id: 'r-system-2301', time: '23:00', kind: 'system', title: '所有考生已结束考试', description: '共 30 名考生；1 人提前交卷，1 人被禁用，2 人缺考。', handled: true },
      ...pendingRecords.map(item => ({ ...item, handled: true })),
      ...history,
    ]
  }

  // Reflect runtime decisions in titles for clearer demo feedback
  const withDecisions = pendingRecords.map(item => {
    if (item.kind === 'login' && item.examineeId) {
      const req = LOGIN_REQUESTS.find(r => r.examineeId === item.examineeId)
      const decision = req ? requestDecisions[req.id] : undefined
      if (decision === 'approved') return { ...item, title: item.title.replace('提交登录申请', '登录申请已通过'), handled: true, severity: 'normal' as const }
      if (decision === 'denied') return { ...item, title: item.title.replace('提交登录申请', '登录申请已拒绝'), handled: true, severity: 'normal' as const }
    }
    return item
  })

  const extra = Array.from(endedOverrides).map(id => RAW_EXAMINEES.find(raw => raw.id === id)).filter(Boolean).map(raw => ({
    id: `r-noshow-${raw!.id}`,
    time: '20:18',
    kind: 'manage' as const,
    examineeId: raw!.id,
    title: `${raw!.name} 被标记为缺考`,
    description: '开考超过 10 分钟仍未登录，监考员批量标记缺考。',
    roomId: raw!.roomId,
    handled: true,
  }))

  return [...extra, ...withDecisions, ...history]
}

export function getTimeline(stage: Stage): EventItem[] {
  if (stage === 'prep') return PREP_TIMELINE
  if (stage === 'ended') return ENDED_TIMELINE
  return LIVE_TIMELINE
}

export function getChecks(stage: Stage, scenario: string) {
  const gaps = stage === 'prep' && scenario === 'gaps'
  return [
    {
      id: 'problem-set',
      label: '关联题目集',
      value: '1 个题目集已关联，登录方式为“监考”',
      ok: true,
      action: { label: '查看', to: '/settings' },
    },
    {
      id: 'seats',
      label: '考场与座位',
      value: gaps ? '2 名考生尚未安排座位，2 个座位未绑定客户端' : '2 个考场，30 名考生已全部排座',
      ok: !gaps,
      action: { label: gaps ? '去排座' : '查看', to: '/manage' },
    },
    {
      id: 'supervisors',
      label: '监考员',
      value: '4 名监考员已指派，1 名主监考',
      ok: true,
      action: { label: '查看', to: '/dashboard/supervisors' },
    },
    {
      id: 'configs',
      label: '监考配置',
      value: '默认配置 + 1 份自定义配置已生效',
      ok: true,
      action: { label: '管理', to: '/configs' },
    },
    {
      id: 'client',
      label: '客户端版本',
      value: gaps ? '2 个座位尚未绑定客户端' : '2 个考场允许 2.4.1 / 2.3.0 登录',
      ok: !gaps,
      action: { label: gaps ? '去处理' : '查看', to: '/manage' },
    },
    {
      id: 'login',
      label: '考生登录方式',
      value: '手机申请登录已启用，人脸比对已开启',
      ok: true,
      action: { label: '查看配置', to: '/configs' },
    },
  ]
}

export const CAPABILITY_ROWS = [
  { name: '弹窗通知', desc: '监考员可向单个考生或整个考场发送客户端弹窗通知', state: '默认开启' },
  { name: '虚拟机检测', desc: '检测到虚拟机环境时阻止考生开考', state: '默认开启' },
  { name: 'U 盘检测', desc: '考试期间插入 U 盘时发送报警信息', state: '默认开启' },
  { name: '剪切板检测', desc: '检测到敏感内容时发送报警信息', state: '默认开启' },
  { name: '网络环境变化检测', desc: '考生电脑网络环境变化时发送报警信息', state: '默认开启' },
  { name: '随机截图', desc: '作答期间随机截取考生电脑屏幕', state: '默认开启' },
  { name: '进程检测', desc: '监测系统进程，发现异常进程时发送报警', state: '默认开启' },
  { name: '分屏器检测', desc: '监测是否接入分屏设备，避免分屏代考', state: '默认开启' },
]

export const BILL_ITEMS = [
  { name: '监考服务', count: 30, deducted: 20, unitPrice: 4, unit: '人' },
  { name: '录像存储', count: 6, deducted: 0, unitPrice: 12, unit: '人·场' },
]

export const BILL_ACCOUNT = { name: '示例大学 · 单位账户', type: 'ORGANIZATION', updatedAt: '23:05' }

export const EXPORT_TYPES = [
  {
    id: 'OMS_EXAM_RECORD',
    name: '监考记录',
    desc: '导出本场考试全部监考动态、告警与处置结果，不含截图文件。',
    availableFrom: 'ended',
  },
  {
    id: 'OMS_EXAM_LOGIN_RECORD',
    name: '登录记录',
    desc: '导出所有考生的登录申请、审核结果与登录时间。',
    availableFrom: 'live',
  },
  {
    id: 'OMS_EXAMINEE_RECORD',
    name: '考生记录',
    desc: '按考号导出单个考生的监考记录、答题与告警信息。',
    availableFrom: 'live',
  },
] as const

export interface ExportTask {
  id: string
  name: string
  type: string
  createdAt: string
  status: 'generating' | 'ready' | 'failed'
  size?: string
  operator: string
}

export const INITIAL_EXPORTS: ExportTask[] = [
  { id: 'exp-3', name: '2026 秋季 OMS 监考-监考记录-202612292305', type: '监考记录', createdAt: '23:05', status: 'ready', size: '2.4 MB', operator: '平台管理员' },
  { id: 'exp-2', name: '2026 秋季 OMS 监考-登录记录-202612292308', type: '登录记录', createdAt: '20:32', status: 'ready', size: '186 KB', operator: '李敏' },
  { id: 'exp-1', name: '2026 秋季 OMS 监考-考生记录-张三-202612292020', type: '考生记录', createdAt: '20:20', status: 'ready', size: '42 KB', operator: '李敏' },
]

export const RECORD_KIND_META: Record<RecordItem['kind'], { label: string; tone: 'brand' | 'warning' | 'danger' | 'neutral' | 'info' }> = {
  login: { label: '登录', tone: 'info' },
  alert: { label: '报警', tone: 'danger' },
  call: { label: '呼叫', tone: 'warning' },
  system: { label: '系统', tone: 'neutral' },
  manage: { label: '管理', tone: 'brand' },
  offline: { label: '离线', tone: 'warning' },
  end: { label: '交卷', tone: 'brand' },
}

export function formatCount(n: number): string {
  return new Intl.NumberFormat('zh-CN').format(n)
}


export function getConfigUsage(rows: ExamineeRow[], configs: MonitorConfig[]) {
  const namedAssigned = new Set<string>()
  const counts: Record<string, number> = {}
  configs.forEach(cfg => {
    if (cfg.isDefault) return
    cfg.assignedIds.forEach(id => namedAssigned.add(id))
    counts[cfg.id] = cfg.assignedIds.length
  })
  const defaultCfg = configs.find(cfg => cfg.isDefault)
  if (defaultCfg) counts[defaultCfg.id] = rows.filter(row => !namedAssigned.has(row.id)).length
  return counts
}

export function getConfigExaminees(configs: MonitorConfig[], rows: ExamineeRow[], configId: string) {
  const cfg = configs.find(item => item.id === configId)
  if (!cfg) return []
  if (cfg.isDefault) {
    const namedAssigned = new Set<string>()
    configs.filter(item => !item.isDefault).forEach(item => item.assignedIds.forEach(id => namedAssigned.add(id)))
    return rows.filter(row => !namedAssigned.has(row.id))
  }
  return rows.filter(row => cfg.assignedIds.includes(row.id))
}
