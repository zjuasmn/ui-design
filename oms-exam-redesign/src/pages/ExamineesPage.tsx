import React, { useMemo, useState } from 'react'
import {
  Ban,
  CircleAlert,
  Download,
  History,
  Info,
  KeyRound,
  ListChecks,
  LogIn,
  LogOut,
  MonitorPlay,
  RotateCcw,
  Search,
  SearchX,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import { ROOMS, STAGE_META, type ExamineeRow, type RoomId } from '@/lib/data'
import { Avatar, Badge, Banner, Button, EmptyState, Field, PageHeader, Pager, Tabs } from '@/components/ui'
import { StatStrip, type StatItem, type StatTone } from '@/components/prep/StatStrip'
import {
  AnswerStatus,
  AttentionChips,
  ConnectionStatus,
  NoteTag,
  canReplay,
  needsAttention,
  roomNameOf,
} from '@/components/prep/examineeStatus'
import { formatSeatNo } from '@/components/prep/seatTypes'
import { ExamineeDetailModal } from '@/components/prep/ExamineeDetailModal'
import { ExportExamineesModal, ResetPasswordModal } from '@/components/prep/ExamineesModals'

const PAGE_SIZE = 10

type RoomFilter = 'all' | RoomId
type LoginFilter = 'all' | '已登录' | '未登录'
type SortKey = 'seat-asc' | 'seat-desc' | 'name-asc' | 'score-desc' | 'score-asc'
type ViewTab = 'all' | 'attention'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'seat-asc', label: '座位升序' },
  { value: 'seat-desc', label: '座位降序' },
  { value: 'name-asc', label: '姓名升序' },
  { value: 'score-desc', label: '得分从高到低' },
  { value: 'score-asc', label: '得分从低到高' },
]

const LOGIN_OPTIONS: { value: LoginFilter; label: string }[] = [
  { value: 'all', label: '全部状态' },
  { value: '已登录', label: '已登录' },
  { value: '未登录', label: '未登录' },
]

const ROOM_FILTERS: { value: RoomFilter; label: string }[] = [
  { value: 'all', label: '全部考场' },
  ...ROOMS.map(room => ({ value: room.id as RoomFilter, label: room.name })),
]

const ROOM_ORDER: Record<string, number> = { r1: 0, r2: 1 }

function seatPosition(row: ExamineeRow): number {
  if (!row.roomId || row.seat === null) return Number.MAX_SAFE_INTEGER
  return (ROOM_ORDER[row.roomId] ?? 9) * 1000 + row.seat
}

function sortRows(rows: ExamineeRow[], sortKey: SortKey): ExamineeRow[] {
  const copy = [...rows]
  switch (sortKey) {
    case 'seat-asc':
      return copy.sort((a, b) => seatPosition(a) - seatPosition(b))
    case 'seat-desc':
      return copy.sort((a, b) => {
        if (!a.roomId && !b.roomId) return 0
        if (!a.roomId) return 1
        if (!b.roomId) return -1
        return seatPosition(b) - seatPosition(a)
      })
    case 'name-asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN') || seatPosition(a) - seatPosition(b))
    case 'score-desc':
      return copy.sort((a, b) => b.score - a.score || seatPosition(a) - seatPosition(b))
    case 'score-asc':
      return copy.sort((a, b) => a.score - b.score || seatPosition(a) - seatPosition(b))
    default:
      return copy
  }
}

export default function ExamineesPage() {
  const { role, stage, scenario, examinees, summary, navigate, pushToast } = useApp()
  const canManage = role === 'admin' || role === 'owner'

  const [search, setSearch] = useState('')
  const [roomFilter, setRoomFilter] = useState<RoomFilter>('all')
  const [loginFilter, setLoginFilter] = useState<LoginFilter>('all')
  const [attentionOnly, setAttentionOnly] = useState(scenario === 'attention')
  const [sortKey, setSortKey] = useState<SortKey>('seat-asc')
  const [page, setPage] = useState(0)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)

  // 先按搜索 / 考场 / 登录状态收窄，再按“只看需关注”切换视图；Tabs 的计数基于前三个条件。
  const scopedRows = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return examinees.filter(row => {
      if (roomFilter !== 'all' && row.roomId !== roomFilter) return false
      if (loginFilter !== 'all' && row.loginStatus !== loginFilter) return false
      if (keyword && !row.name.toLowerCase().includes(keyword) && !row.username.toLowerCase().includes(keyword)) return false
      return true
    })
  }, [examinees, search, roomFilter, loginFilter])

  const attentionCount = useMemo(() => scopedRows.filter(needsAttention).length, [scopedRows])

  const filtered = useMemo(
    () => sortRows(attentionOnly ? scopedRows.filter(needsAttention) : scopedRows, sortKey),
    [scopedRows, attentionOnly, sortKey],
  )

  const stats = useMemo(() => {
    const loggedIn = filtered.filter(row => row.loginStatus === '已登录').length
    const notLoggedIn = filtered.filter(row => row.loginStatus !== '已登录').length
    const pendingLogin = filtered.filter(row => row.pendingLogin).length
    const attention = filtered.filter(needsAttention).length
    const banned = filtered.filter(row => row.eligibility === '已禁用').length
    // 与 summary.ended 口径一致：已禁用单独统计，不重复计入“已结束”。
    const ended = filtered.filter(row => row.ended && row.eligibility !== '已禁用').length
    const endedOrBanned = filtered.filter(row => row.ended || row.eligibility === '已禁用').length
    return { loggedIn, notLoggedIn, pendingLogin, attention, ended, banned, endedOrBanned }
  }, [filtered])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const pageRows = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE)

  const hasActiveFilters = search.trim() !== '' || roomFilter !== 'all' || loginFilter !== 'all' || attentionOnly
  const fullList = !hasActiveFilters
  const hasCustomView = hasActiveFilters || sortKey !== 'seat-asc'
  const sortLabel = SORT_OPTIONS.find(option => option.value === sortKey)?.label ?? '座位升序'
  const roomFilterLabel = ROOM_FILTERS.find(option => option.value === roomFilter)?.label ?? '全部考场'
  const filterChips: string[] = []
  if (attentionOnly) filterChips.push('只看需关注')
  if (roomFilter !== 'all') filterChips.push(roomFilterLabel)
  if (loginFilter !== 'all') filterChips.push(`登录：${loginFilter}`)
  if (search.trim()) filterChips.push(`搜索「${search.trim()}」`)

  const onlyAttentionFilter = attentionOnly && search.trim() === '' && roomFilter === 'all' && loginFilter === 'all'

  const resetPaging = () => setPage(0)
  const handleSearch = (value: string) => {
    setSearch(value)
    resetPaging()
  }
  const handleRoom = (value: RoomFilter) => {
    setRoomFilter(value)
    resetPaging()
  }
  const handleLogin = (value: LoginFilter) => {
    setLoginFilter(value)
    resetPaging()
  }
  const handleSort = (value: SortKey) => {
    setSortKey(value)
    resetPaging()
  }
  const handleTab = (value: ViewTab) => {
    setAttentionOnly(value === 'attention')
    resetPaging()
  }
  const clearFilters = () => {
    setSearch('')
    setRoomFilter('all')
    setLoginFilter('all')
    setAttentionOnly(false)
    setSortKey('seat-asc')
    resetPaging()
  }
  const showAllCandidates = () => {
    setAttentionOnly(false)
    resetPaging()
  }

  // 重置密码作用域只由“考场”筛选决定，不受搜索 / 登录状态 / 只看需关注 / 分页影响，并在弹窗中写明。
  const resetScope = useMemo(() => {
    const rows = roomFilter === 'all' ? examinees : examinees.filter(row => row.roomId === roomFilter)
    const roomNames = roomFilter === 'all'
      ? ROOMS.map(room => room.name).join(' + ')
      : ROOMS.find(room => room.id === roomFilter)?.name ?? '当前考场'
    const label: '本场全部考生' | '本考场' = roomFilter === 'all' ? '本场全部考生' : '本考场'
    return {
      label,
      detail: roomFilter === 'all' ? `${roomNames}（全部 ${ROOMS.length} 个考场）` : `${roomNames}（1 个考场）`,
      count: rows.length,
      sampleNames: rows.slice(0, 3).map(row => row.name),
    }
  }, [examinees, roomFilter])
  const resetButtonLabel = resetScope.label === '本场全部考生' ? '重置本场全部考生密码' : '重置本考场密码'

  const exportScopeText = [
    attentionOnly ? '只看需关注' : '全部考生',
    roomFilter === 'all' ? '全部考场' : roomFilterLabel,
    loginFilter === 'all' ? '全部登录状态' : `登录状态：${loginFilter}`,
    search.trim() ? `搜索“${search.trim()}”` : null,
    `排序：${sortLabel}`,
  ].filter(Boolean).join(' · ')

  const detailRow = detailId ? examinees.find(row => row.id === detailId) ?? null : null

  const loginRate = filtered.length ? Math.round((stats.loggedIn / filtered.length) * 100) : 0
  let notLoggedInHint = '当前筛选范围内没有未登录考生'
  let notLoggedInTone: StatTone = 'default'
  if (stage === 'prep') {
    notLoggedInHint = filtered.length > 0 ? '准备中阶段尚未开放登录' : '当前筛选范围内没有考生'
  } else if (stage === 'live') {
    if (stats.pendingLogin > 0) {
      notLoggedInHint = `含 ${stats.pendingLogin} 人登录申请待审核`
      notLoggedInTone = 'warning'
    } else if (stats.notLoggedIn > 0) {
      notLoggedInHint = '尚未登录，等待考生入场'
      notLoggedInTone = 'warning'
    } else {
      notLoggedInHint = '当前范围内全部考生已登录'
      notLoggedInTone = 'success'
    }
  } else {
    notLoggedInHint = '考试已结束，无未登录考生'
  }

  const statItems: StatItem[] = [
    {
      key: 'expected',
      label: '应到',
      value: filtered.length,
      hint: fullList ? `全名单 ${summary.total} 人` : `当前筛选 ${filtered.length} / 全名单 ${summary.total} 人`,
      icon: Users,
      tone: 'default',
    },
    {
      key: 'logged',
      label: '已登录',
      value: stats.loggedIn,
      hint: fullList ? `全名单已登录 ${summary.loggedIn} / ${summary.total} 人` : `当前筛选登录率 ${loginRate}%`,
      icon: LogIn,
      tone: stats.loggedIn > 0 ? 'success' : 'default',
    },
    {
      key: 'not-logged',
      label: '未登录',
      value: stats.notLoggedIn,
      hint: notLoggedInHint,
      icon: LogOut,
      tone: notLoggedInTone,
    },
    {
      key: 'attention',
      label: '需关注',
      value: stats.attention,
      hint: stats.attention > 0 ? '待审核 / 离线 / 报警 / 禁用 / 异常结束' : '当前没有需关注的考生',
      icon: CircleAlert,
      tone: stats.attention > 0 ? 'warning' : 'success',
    },
    {
      key: 'ended',
      label: '已结束 / 禁用',
      value: stats.endedOrBanned,
      hint: fullList
        ? `全名单已结束 ${summary.ended} · 已禁用 ${summary.banned}`
        : `当前筛选已结束 ${stats.ended} · 已禁用 ${stats.banned}`,
      icon: Ban,
      tone: stats.banned > 0 ? 'danger' : 'default',
    },
  ]

  const exportTooltip = !canManage
    ? '监考员为只读视图，无导出名单权限'
    : filtered.length === 0
      ? '当前筛选结果为空，无可导出考生'
      : '按当前筛选结果导出考生信息'
  const resetTooltip = !canManage
    ? '监考员为只读视图，无重置密码权限'
    : '仅重置当前“考场”筛选范围内的考生密码；点击查看影响范围'

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="考前准备"
        title="考生名单"
        description="查看全部考生状态、登录情况与答题进度；需关注考生已汇总筛选。"
        meta={<Badge tone={attentionOnly ? 'warning' : 'neutral'} dot>{attentionOnly ? '只看需关注' : '全部考生'}</Badge>}
        actions={(
          <>
            <span title={exportTooltip} className="inline-flex">
              <Button
                variant="secondary"
                icon={Download}
                disabled={!canManage || filtered.length === 0}
                onClick={() => setExportOpen(true)}
              >
                导出考生信息
              </Button>
            </span>
            <span title={resetTooltip} className="inline-flex">
              <Button
                variant="danger-soft"
                icon={KeyRound}
                disabled={!canManage}
                onClick={() => setResetOpen(true)}
              >
                {resetButtonLabel}
              </Button>
            </span>
          </>
        )}
      />

      {!canManage ? (
        <Banner tone="info" icon={Info} title="当前为监考员只读视图" className="mb-4 md:mb-5">
          你可以查看考生状态并进入实时监考、答题情况与录像回放；导出名单与重置密码仅对平台管理员和考试负责人开放。
        </Banner>
      ) : null}

      <div className="mb-4 md:mb-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-2">
            <span className="font-medium text-ink">名单概览</span>
            <span className="text-ink-3">·</span>
            <span>按当前筛选实时计算</span>
          </div>
          <span className="text-[11px] text-ink-3">
            更新于 {STAGE_META[stage].nowTime} · {STAGE_META[stage].label} · 全名单 {summary.total} 人
          </span>
        </div>
        <StatStrip items={statItems} columns={5} />
      </div>

      <section className="card mb-4 p-4 md:mb-5 md:p-5" aria-label="筛选考生">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-line bg-surface-2 p-1">
            <Tabs
              items={[
                { value: 'all', label: '全部考生', count: scopedRows.length },
                { value: 'attention', label: '只看需关注', count: attentionCount },
              ]}
              value={attentionOnly ? 'attention' : 'all'}
              onChange={handleTab}
            />
          </div>
          <span className="hidden text-[11px] leading-relaxed text-ink-3 md:inline">
            需关注：登录申请待审核 / 离线 / 报警 / 呼叫监考 / 禁用 / 提前交卷或缺考
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4 xl:items-end">
          <Field label="搜索考生" htmlFor="examinee-search" className="col-span-2 xl:col-span-1">
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
              <input
                id="examinee-search"
                type="search"
                value={search}
                onChange={event => handleSearch(event.target.value)}
                placeholder="搜索姓名或考号"
                autoComplete="off"
                className="input pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
              />
              {search ? (
                <button
                  type="button"
                  aria-label="清除搜索关键词"
                  onClick={() => handleSearch('')}
                  className="icon-btn absolute right-1.5 top-1/2 h-7 w-7 -translate-y-1/2"
                >
                  <X size={14} />
                </button>
              ) : null}
            </div>
          </Field>
          <Field label="考场" htmlFor="examinee-room">
            <select id="examinee-room" className="select" value={roomFilter} onChange={event => handleRoom(event.target.value as RoomFilter)}>
              {ROOM_FILTERS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </Field>
          <Field label="登录状态" htmlFor="examinee-login">
            <select id="examinee-login" className="select" value={loginFilter} onChange={event => handleLogin(event.target.value as LoginFilter)}>
              {LOGIN_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </Field>
          <Field label="排序" htmlFor="examinee-sort" className="col-span-2 xl:col-span-1">
            <select id="examinee-sort" className="select" value={sortKey} onChange={event => handleSort(event.target.value as SortKey)}>
              {SORT_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </Field>
        </div>

        {hasCustomView ? (
          <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-2">
              <span className="text-ink-3">当前视图：</span>
              {filterChips.map(chip => (
                <span key={chip} className="rounded-full border border-line bg-surface-2 px-2 py-0.5">{chip}</span>
              ))}
              <span className="rounded-full border border-line bg-surface-2 px-2 py-0.5">排序：{sortLabel}</span>
            </div>
            <Button variant="ghost" size="xs" icon={RotateCcw} onClick={clearFilters} className="self-start sm:self-auto">
              清空筛选
            </Button>
          </div>
        ) : null}
      </section>

      <section className="card overflow-hidden" aria-label="考生列表">
        <div className="flex flex-col gap-2 border-b border-line px-4 py-3.5 md:flex-row md:items-center md:justify-between md:px-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="card-title">考生列表</h2>
              <Badge tone="neutral">{filtered.length} 条</Badge>
              {attentionOnly ? <Badge tone="warning" icon={CircleAlert}>只看需关注</Badge> : null}
            </div>
            <p className="card-desc">点击考生姓名或备注可查看详情；需关注考生已汇总标记。</p>
          </div>
          <div className="text-[11px] text-ink-3">每页 {PAGE_SIZE} 条 · 共 {filtered.length} 条</div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4 md:p-5">
            <EmptyState
              icon={onlyAttentionFilter ? ShieldCheck : SearchX}
              title={onlyAttentionFilter ? '当前没有需关注的考生' : '没有符合筛选条件的考生'}
              description={
                onlyAttentionFilter
                  ? stage === 'prep'
                    ? '准备中阶段尚未登录与开考，暂时没有待审核、离线、报警或禁用考生。可切换回“全部考生”查看名单。'
                    : '当前筛选范围内没有待审核、离线、报警、禁用或异常结束的考生。'
                  : '请调整搜索关键词、考场或登录状态，或清空筛选后重试。'
              }
              action={(
                <Button variant="secondary" size="sm" onClick={onlyAttentionFilter ? showAllCandidates : clearFilters}>
                  {onlyAttentionFilter ? '查看全部考生' : '清空筛选'}
                </Button>
              )}
            />
          </div>
        ) : (
          <>
            <div className="hidden xl:block">
              <div className="table-wrap">
                <table className="table table-compact min-w-[920px]" aria-label="考生名单">
                  <thead>
                    <tr>
                      <th scope="col">考生</th>
                      <th scope="col">考场 / 座位</th>
                      <th scope="col">连接状态</th>
                      <th scope="col">资格</th>
                      <th scope="col">关注</th>
                      <th scope="col">答题状态</th>
                      <th scope="col">备注</th>
                      <th scope="col">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map(row => (
                      <tr key={row.id}>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <Avatar name={row.name} size="sm" />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => setDetailId(row.id)}
                                className="block max-w-[120px] truncate text-left text-[13px] font-semibold text-ink transition-colors hover:text-brand hover:underline"
                                title={`查看 ${row.name} 的考生详情`}
                              >
                                {row.name}
                              </button>
                              <div className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-3">
                                <span className="mono">{row.username}</span>
                                <span>·</span>
                                <span>{row.group}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          {row.roomId && row.seat !== null ? (
                            <div>
                              <div className="text-[13px] font-medium text-ink">{roomNameOf(row)}</div>
                              <div className="mt-0.5 text-[11px] text-ink-3">{formatSeatNo(row.seat)} 号位</div>
                            </div>
                          ) : (
                            <Badge tone="warning">未分配</Badge>
                          )}
                        </td>
                        <td><ConnectionStatus row={row} stage={stage} /></td>
                        <td>
                          {row.eligibility === '已禁用' ? (
                            <Badge tone="danger" icon={Ban}>已禁用</Badge>
                          ) : (
                            <span className="text-xs text-ink-2">正常</span>
                          )}
                        </td>
                        <td><AttentionChips row={row} /></td>
                        <td><AnswerStatus row={row} /></td>
                        <td><NoteTag row={row} compact onOpen={() => setDetailId(row.id)} /></td>
                        <td>
                          <div className="flex items-center gap-0.5">
                            <Button variant="ghost" size="xs" onClick={() => navigate(`/invigilation?seat=${row.id}`)} title={`进入实时监考并选中 ${row.name}`}>监考</Button>
                            <Button variant="ghost" size="xs" onClick={() => navigate('/invigilation/answer-info')} title="查看答题情况">答题</Button>
                            {canReplay(row) ? (
                              <Button variant="ghost" size="xs" onClick={() => navigate(`/replay/${row.id}`)} title={`查看 ${row.name} 的录像回放`}>回放</Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid gap-3 p-3.5 md:grid-cols-2 xl:hidden">
              {pageRows.map(row => (
                <article key={row.id} className="rounded-xl border border-line bg-surface p-3.5">
                  <div className="flex items-start gap-2.5">
                    <Avatar name={row.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <button
                          type="button"
                          onClick={() => setDetailId(row.id)}
                          className="text-left text-[14px] font-semibold text-ink transition-colors hover:text-brand hover:underline"
                          title={`查看 ${row.name} 的考生详情`}
                        >
                          {row.name}
                        </button>
                        <span className="mono text-[11px] text-ink-3">{row.username}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-ink-3">
                        <span>{row.group}</span>
                        <span>·</span>
                        <span>{row.roomId && row.seat !== null ? `${roomNameOf(row)} ${formatSeatNo(row.seat)} 号位` : '未分配考场与座位'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                    <div>
                      <div className="text-[10px] text-ink-3">连接状态</div>
                      <div className="mt-0.5"><ConnectionStatus row={row} stage={stage} /></div>
                    </div>
                    <div>
                      <div className="text-[10px] text-ink-3">答题状态</div>
                      <div className="mt-0.5"><AnswerStatus row={row} /></div>
                    </div>
                    <div>
                      <div className="text-[10px] text-ink-3">资格</div>
                      <div className="mt-1">
                        {row.eligibility === '已禁用' ? <Badge tone="danger" icon={Ban}>已禁用</Badge> : <Badge tone="neutral">正常</Badge>}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-ink-3">关注</div>
                      <div className="mt-1"><AttentionChips row={row} /></div>
                    </div>
                    {row.note ? (
                      <div className="col-span-2">
                        <div className="text-[10px] text-ink-3">备注</div>
                        <div className="mt-1"><NoteTag row={row} onOpen={() => setDetailId(row.id)} /></div>
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    <Button
                      variant="secondary"
                      icon={MonitorPlay}
                      className="flex-1"
                      onClick={() => navigate(`/invigilation?seat=${row.id}`)}
                      title={`进入实时监考并选中 ${row.name}`}
                    >
                      监考
                    </Button>
                    <Button
                      variant="secondary"
                      icon={ListChecks}
                      className="flex-1"
                      onClick={() => navigate('/invigilation/answer-info')}
                      title="查看答题情况"
                    >
                      答题
                    </Button>
                    {canReplay(row) ? (
                      <Button
                        variant="secondary"
                        icon={History}
                        className="flex-1"
                        onClick={() => navigate(`/replay/${row.id}`)}
                        title={`查看 ${row.name} 的录像回放`}
                      >
                        回放
                      </Button>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        <div className="flex flex-col gap-2 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:px-5">
          <div className="text-xs text-ink-2">
            共 <span className="num font-semibold text-ink">{filtered.length}</span> 条
            {filtered.length > 0 ? ` · 当前显示第 ${currentPage * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE + PAGE_SIZE, filtered.length)} 条` : ''}
          </div>
          <Pager page={currentPage} pageCount={pageCount} onChange={setPage} />
        </div>
      </section>

      {detailRow ? (
        <ExamineeDetailModal
          row={detailRow}
          stage={stage}
          onClose={() => setDetailId(null)}
          onOpenInvigilation={() => {
            const targetId = detailRow.id
            setDetailId(null)
            navigate(`/invigilation?seat=${targetId}`)
          }}
        />
      ) : null}

      {resetOpen ? (
        <ResetPasswordModal
          scopeLabel={resetScope.label}
          scopeDetail={resetScope.detail}
          count={resetScope.count}
          sampleNames={resetScope.sampleNames}
          stage={stage}
          onClose={() => setResetOpen(false)}
          onConfirm={() => {
            const { label, count } = resetScope
            setResetOpen(false)
            pushToast({
              title: label === '本场全部考生' ? '已重置本场全部考生密码' : '已重置本考场密码',
              description: `影响 ${count} 名考生；旧密码已失效，新密码已通过站内消息发送（原型演示，未真实生成密码）。`,
              tone: 'success',
            })
          }}
        />
      ) : null}

      {exportOpen ? (
        <ExportExamineesModal
          count={filtered.length}
          scopeText={exportScopeText}
          stage={stage}
          onClose={() => setExportOpen(false)}
          onConfirm={() => {
            const count = filtered.length
            setExportOpen(false)
            pushToast({
              title: `已开始导出 ${count} 条考生信息（原型演示）`,
              description: `范围：${exportScopeText}。导出任务生成后可在“导出”页查看；原型不会真实生成文件。`,
              tone: 'success',
            })
          }}
        />
      ) : null}
    </div>
  )
}
