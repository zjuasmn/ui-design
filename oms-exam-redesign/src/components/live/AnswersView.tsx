import React, { useMemo, useState } from 'react'
import {
  ArrowUpDown,
  ChevronDown,
  History,
  ListChecks,
  Search,
  StickyNote,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import type { ExamineeRow, Room, Stage } from '@/lib/data'
import { Badge, Button, EmptyState, cn } from '@/components/ui'

type AnswerStatus = 'all' | '已开考' | '未开考' | '已交卷'
type SortKey = 'seat' | 'name' | 'score'

const STATUS_OPTIONS: { value: AnswerStatus; label: string }[] = [
  { value: 'all', label: '全部答题状态' },
  { value: '已开考', label: '已开考' },
  { value: '未开考', label: '未开考' },
  { value: '已交卷', label: '已交卷' },
]

function statusTone(status: ExamineeRow['answerState']) {
  if (status === '已开考') return 'brand' as const
  if (status === '已交卷') return 'success' as const
  return 'neutral' as const
}

export function AnswersView({ room, rows, stage }: { room: Room; rows: ExamineeRow[]; stage: Stage }) {
  const { navigate } = useApp()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<AnswerStatus>('all')
  const [sortKey, setSortKey] = useState<SortKey>('seat')
  const [asc, setAsc] = useState(true)

  const summary = useMemo(() => {
    const started = rows.filter(row => row.answerState === '已开考').length
    const notStarted = rows.filter(row => row.answerState === '未开考').length
    const submitted = rows.filter(row => row.answerState === '已交卷').length
    const scored = rows.filter(row => row.score > 0)
    const avg = scored.length ? Math.round(scored.reduce((sum, row) => sum + row.score, 0) / scored.length) : 0
    return { started, notStarted, submitted, avg }
  }, [rows])

  const sorted = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    const filtered = rows.filter(row => {
      if (status !== 'all' && row.answerState !== status) return false
      if (!keyword) return true
      return row.name.toLowerCase().includes(keyword) || row.username.toLowerCase().includes(keyword) || String(row.seat ?? '').includes(keyword)
    })
    return [...filtered].sort((a, b) => {
      let diff = 0
      if (sortKey === 'seat') diff = (a.seat ?? 999) - (b.seat ?? 999)
      else if (sortKey === 'name') diff = a.name.localeCompare(b.name, 'zh-Hans-CN')
      else diff = a.score - b.score
      return asc ? diff : -diff
    })
  }, [rows, search, status, sortKey, asc])

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setAsc(value => !value)
    else {
      setSortKey(key)
      setAsc(key !== 'score')
    }
  }

  const sortIndicator = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown size={12} className="opacity-45" />
    return asc ? <ChevronDown size={12} /> : <ChevronDown size={12} className="rotate-180" />
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: '考场考生', value: rows.length, hint: room.name },
          { label: '已开考', value: summary.started, hint: stage === 'prep' ? '尚未开考' : '正在作答' },
          { label: '未开考', value: summary.notStarted, hint: stage === 'live' ? '待登录或调试中' : stage === 'prep' ? '等待开考' : '缺考' },
          { label: '已交卷', value: summary.submitted, hint: '含提前交卷与结束' },
          { label: '平均得分', value: summary.avg, hint: summary.avg ? '基于已开考/已交卷考生' : '暂无得分' },
        ].map(item => (
          <div key={item.label} className="card px-4 py-3.5">
            <div className="text-[11px] text-ink-3">{item.label}</div>
            <div className="num mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.02em] text-ink">{item.value}</div>
            <div className="mt-1.5 text-[10px] text-ink-3">{item.hint}</div>
          </div>
        ))}
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-4">
          <div>
            <h2 className="section-heading">答题状态</h2>
            <p className="card-desc mt-1">按答题进度与得分查看本考场考生；数据每 10 秒随现场刷新。</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-3" />
              <input
                type="search"
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="搜索姓名、考号或座位"
                aria-label="搜索考生"
                className="input !h-8 w-[210px] !pl-8 !text-xs"
              />
            </div>
            <select aria-label="筛选答题状态" className="select !h-8 !w-[140px] !text-xs" value={status} onChange={event => setStatus(event.target.value as AnswerStatus)}>
              {STATUS_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <Button variant="secondary" size="sm" icon={ListChecks} onClick={() => navigate('/invigilation')}>返回现场</Button>
          </div>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="table table-compact">
            <thead>
              <tr>
                <th>
                  <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-ink">
                    考生信息 {sortIndicator('name')}
                  </button>
                </th>
                <th>
                  <button type="button" onClick={() => toggleSort('seat')} className="inline-flex items-center gap-1 hover:text-ink">
                    座位 {sortIndicator('seat')}
                  </button>
                </th>
                <th>监考状态</th>
                <th>答题状态</th>
                <th>起止时间</th>
                <th>
                  <button type="button" onClick={() => toggleSort('score')} className="inline-flex items-center gap-1 hover:text-ink">
                    得分 {sortIndicator('score')}
                  </button>
                </th>
                <th>备注</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(row => (
                <tr key={row.id}>
                  <td>
                    <button type="button" onClick={() => navigate(`/invigilation?seat=${row.id}`)} className="text-left">
                      <div className="text-[13px] font-medium text-ink hover:text-brand">{row.name}</div>
                      <div className="mono mt-0.5 text-[11px] text-ink-3">{row.username}</div>
                    </button>
                  </td>
                  <td className="num text-[13px]">{row.seat ?? '-'}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={row.loginStatus === '已登录' ? 'neutral' : row.pendingLogin ? 'info' : 'neutral'}>{row.pendingLogin ? '待审核登录' : row.loginStatus}</Badge>
                      {row.loginStatus === '已登录' && !row.online && !row.ended ? <Badge tone="warning">离线</Badge> : null}
                      {row.warning ? <Badge tone="danger">报警</Badge> : null}
                      {row.eligibility === '已禁用' ? <Badge tone="danger">已禁用</Badge> : null}
                      {row.ended && row.eligibility !== '已禁用' ? <Badge tone="neutral">{row.endedReason || '已结束'}</Badge> : null}
                    </div>
                  </td>
                  <td><Badge tone={statusTone(row.answerState)} dot>{row.answerState}</Badge></td>
                  <td className="num text-[11px] text-ink-2">
                    {row.startedAt ? (
                      <div>
                        <div>{row.startedAt} 开始</div>
                        <div className="mt-0.5 text-ink-3">{row.endedAt ? `${row.endedAt} 结束` : '进行中'}</div>
                      </div>
                    ) : <span className="text-ink-3">-</span>}
                  </td>
                  <td className="num text-center text-[13px] font-medium">{row.answerState === '未开考' ? '-' : row.score}</td>
                  <td className="max-w-[150px] truncate text-[11px] text-ink-2" title={row.note || ''}>{row.note || <span className="text-ink-3">-</span>}</td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="secondary" size="xs" onClick={() => navigate(`/invigilation?seat=${row.id}`)}>{stage === 'live' ? '进入监考' : '查看详情'}</Button>
                      {(row.startedAt || row.ended) ? (
                        <button type="button" onClick={() => navigate(`/replay/${row.id}`)} className="icon-btn h-7 w-7" aria-label={`查看 ${row.name} 的录像`} title="查看录像">
                          <History size={13} />
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sorted.length === 0 ? (
            <div className="p-4">
              <EmptyState icon={Search} title="没有符合条件的考生" description="请调整搜索关键词或答题状态筛选。" action={<Button variant="secondary" size="sm" onClick={() => { setSearch(''); setStatus('all') }}>清除筛选</Button>} />
            </div>
          ) : null}
        </div>

        <div className="space-y-3 p-4 md:hidden">
          {sorted.length === 0 ? (
            <EmptyState icon={Search} title="没有符合条件的考生" description="请调整搜索关键词或答题状态筛选。" action={<Button variant="secondary" size="sm" onClick={() => { setSearch(''); setStatus('all') }}>清除筛选</Button>} />
          ) : sorted.map(row => (
            <div key={row.id} className="rounded-xl border border-line p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[13px] font-semibold text-ink">{row.name} <span className="ml-1 font-normal text-ink-3">{row.username}</span></div>
                  <div className="mt-0.5 text-[11px] text-ink-3">{room.name} · 座位 #{row.seat ?? '-'}</div>
                </div>
                <Badge tone={statusTone(row.answerState)} dot>{row.answerState}</Badge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-surface-2 p-2.5 text-center">
                <div><div className="num text-base font-semibold text-ink">{row.answerState === '未开考' ? '-' : row.score}</div><div className="text-[10px] text-ink-3">得分</div></div>
                <div><div className="text-[12px] font-medium text-ink">{row.loginStatus}</div><div className="text-[10px] text-ink-3">登录</div></div>
                <div><div className="text-[12px] font-medium text-ink">{row.ended ? (row.endedReason || '已结束') : row.warning ? '有报警' : row.online ? '在线' : '离线'}</div><div className="text-[10px] text-ink-3">现场状态</div></div>
              </div>
              {row.note ? <div className="mt-2 flex items-start gap-1.5 text-[11px] text-ink-2"><StickyNote size={12} className="mt-0.5 flex-none text-ink-3" /> {row.note}</div> : null}
              <div className="mt-3 flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => navigate(`/invigilation?seat=${row.id}`)}>{stage === 'live' ? '进入监考' : '查看详情'}</Button>
                {(row.startedAt || row.ended) ? <Button variant="ghost" size="sm" icon={History} onClick={() => navigate(`/replay/${row.id}`)}>查看录像</Button> : null}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
