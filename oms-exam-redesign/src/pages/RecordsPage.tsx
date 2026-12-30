import React, { useMemo, useState } from 'react'
import {
  Archive,
  ArrowRight,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock3,
  ClipboardList,
  Eye,
  Info,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import {
  RECORD_KIND_META,
  ROOMS,
  STAGE_META,
  type ExamineeRow,
  type RecordItem,
  type RoomId,
} from '@/lib/data'
import {
  Badge,
  Banner,
  Button,
  EmptyState,
  Field,
  PageHeader,
  Tabs,
  type TabItem,
} from '@/components/ui'
import { OpsStatCard } from '@/components/ops/OpsStatCard'
import { RecordDetailModal } from '@/components/ops/RecordDetailModal'
import {
  RECORD_KIND_ORDER,
  getRecordKindMeta,
  getRecordStatusMeta,
} from '@/components/ops/recordMeta'

type RecordsTab = 'all' | 'pending' | 'handled'
type KindFilter = 'all' | RecordItem['kind']
type RoomFilter = 'all' | RoomId

function getLocationLabel(record: RecordItem, examinee?: ExamineeRow): string {
  const room = record.roomId ? ROOMS.find(item => item.id === record.roomId) : undefined
  if (!room) return '全场'
  return examinee?.seat ? `${room.name} · 座位 #${examinee.seat}` : room.name
}

export default function RecordsPage() {
  const {
    stage,
    queue,
    records,
    examinees,
    navigate,
    resolveQueue,
    markAllHandled,
    pushToast,
  } = useApp()

  const [tab, setTab] = useState<RecordsTab>('all')
  const [kindFilter, setKindFilter] = useState<KindFilter>('all')
  const [roomFilter, setRoomFilter] = useState<RoomFilter>('all')
  const [query, setQuery] = useState('')
  const [updatedAt, setUpdatedAt] = useState(() => `${STAGE_META[stage].nowTime}:00`)
  const [detailId, setDetailId] = useState<string | null>(null)

  const examineeById = useMemo(() => new Map(examinees.map(item => [item.id, item])), [examinees])
  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => b.time.localeCompare(a.time)),
    [records],
  )

  const pendingCount = sortedRecords.filter(record => !record.handled).length
  const handledCount = sortedRecords.length - pendingCount
  const alertPending = queue.filter(item => item.kind === 'alert').length
  const loginPending = queue.filter(item => item.kind === 'login').length
  const actionablePending = queue.filter(item => item.kind !== 'login').length
  const firstPendingLogin = queue.find(item => item.kind === 'login')

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return sortedRecords.filter(record => {
      if (tab === 'pending' && record.handled) return false
      if (tab === 'handled' && !record.handled) return false
      if (kindFilter !== 'all' && record.kind !== kindFilter) return false
      if (roomFilter !== 'all' && record.roomId !== roomFilter) return false
      if (keyword) {
        const examinee = record.examineeId ? examineeById.get(record.examineeId) : undefined
        const room = record.roomId ? ROOMS.find(item => item.id === record.roomId) : undefined
        const haystack = `${record.title} ${record.description} ${examinee?.name ?? ''} ${examinee?.username ?? ''} ${examinee?.id ?? ''} ${room?.name ?? ''}`.toLowerCase()
        if (!haystack.includes(keyword)) return false
      }
      return true
    })
  }, [sortedRecords, tab, kindFilter, roomFilter, query, examineeById])

  const hasActiveFilters = tab !== 'all' || kindFilter !== 'all' || roomFilter !== 'all' || query.trim() !== ''
  const detailRecord = detailId ? records.find(record => record.id === detailId) ?? null : null

  const resetFilters = () => {
    setTab('all')
    setKindFilter('all')
    setRoomFilter('all')
    setQuery('')
  }

  const handleRefresh = () => {
    const seconds = String(new Date().getSeconds()).padStart(2, '0')
    const next = `${STAGE_META[stage].nowTime}:${seconds}`
    setUpdatedAt(next)
    pushToast({
      title: '已刷新监考动态',
      description: `当前显示最新状态，更新于 ${next}。`,
      tone: 'default',
    })
  }

  const bulkDisabled = queue.length === 0
  const bulkTitle = bulkDisabled
    ? stage === 'ended'
      ? '考试已结束，动态已全部归档'
      : stage === 'prep'
        ? '准备阶段暂无待处理动态'
        : '当前没有待处理动态'
    : actionablePending === 0 && loginPending > 0
      ? `仅剩 ${loginPending} 条登录申请，需在实时监考中审核`
      : loginPending > 0
        ? `将处理 ${actionablePending} 条动态，保留 ${loginPending} 条登录申请`
        : `将处理全部 ${actionablePending} 条待处理动态`
  const bulkHint = queue.length === 0
    ? null
    : actionablePending === 0 && loginPending > 0
      ? `仅剩 ${loginPending} 条登录申请，需在实时监考中审核`
      : loginPending > 0
        ? `处理全部动态将保留 ${loginPending} 条登录申请，需在实时监考中审核`
        : null

  const tabItems: TabItem<RecordsTab>[] = [
    { value: 'all', label: '全部', count: sortedRecords.length },
    { value: 'pending', label: '待处理', count: pendingCount },
    { value: 'handled', label: '已处理', count: handledCount },
  ]

  let emptyTitle = '没有符合条件的动态'
  let emptyDesc = '尝试调整类型、考场或搜索关键词。'
  let emptyIcon = SearchX
  let emptyAction: React.ReactNode = hasActiveFilters && sortedRecords.length > 0 ? (
    <Button variant="secondary" size="sm" onClick={resetFilters}>清除筛选</Button>
  ) : null

  if (sortedRecords.length === 0) {
    emptyTitle = '暂无监考动态'
    emptyDesc = stage === 'prep' ? '考试尚未开始，开考后登录申请、报警与呼叫会汇总到这里。' : '当前没有可显示的动态记录。'
    emptyIcon = ClipboardList
    emptyAction = null
  } else if (tab === 'pending' && pendingCount === 0) {
    emptyTitle = stage === 'ended' ? '考试已结束，动态已全部归档' : '当前没有待处理动态'
    emptyDesc = stage === 'ended'
      ? '所有动态均已完成处理，可切换到“全部”查看归档记录。'
      : stage === 'prep'
        ? '考试尚未开始；开考后登录申请、报警与呼叫会汇总到这里。'
        : '登录申请需在实时监考中审核；报警与呼叫处理后会归档为已处理。'
    emptyIcon = CheckCircle2
    emptyAction = <Button variant="secondary" size="sm" onClick={() => setTab('all')}>查看全部动态</Button>
  } else if (tab === 'handled' && handledCount === 0) {
    emptyTitle = '暂无已处理动态'
    emptyDesc = '处理报警、呼叫或登录申请后，记录会归档到这里。'
    emptyIcon = Clock3
    emptyAction = pendingCount > 0 ? (
      <Button variant="secondary" size="sm" onClick={() => setTab('pending')}>查看待处理动态</Button>
    ) : null
  }
  const EmptyIcon = emptyIcon

  const renderActions = (record: RecordItem, size: 'xs' | 'sm') => {
    const examinee = record.examineeId ? examineeById.get(record.examineeId) : undefined
    const needsReview = !record.handled && record.kind === 'login' && !!record.examineeId
    const canResolve = !record.handled && record.kind !== 'login' && !!record.queueId
    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <Button
          variant="secondary"
          size={size}
          icon={Eye}
          onClick={() => setDetailId(record.id)}
          aria-label={`查看动态详情：${record.title}`}
        >
          查看
        </Button>
        {needsReview ? (
          <Button
            variant="primary"
            size={size}
            icon={UserCheck}
            onClick={() => navigate(`/invigilation?seat=${record.examineeId}`)}
            aria-label={`去审核 ${examinee?.name ?? ''} 的登录申请`}
          >
            去审核
          </Button>
        ) : null}
        {canResolve ? (
          <Button
            variant="amber-soft"
            size={size}
            icon={Check}
            onClick={() => { if (record.queueId) resolveQueue(record.queueId) }}
            aria-label={`标记为已处理：${record.title}`}
          >
            标记已处理
          </Button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="记录与收尾"
        title="监考动态"
        description="集中处理考试过程中产生的登录申请、报警、呼叫与系统记录；登录申请需在实时监考中审核。"
        meta={(
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-medium text-ink-2"
            title="点击“刷新”可重新读取最新动态"
          >
            <Clock3 size={12} className="text-ink-3" />
            更新于 <span className="num text-ink">{updatedAt}</span>
          </span>
        )}
        actions={(
          <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" icon={RefreshCw} onClick={handleRefresh}>刷新</Button>
              <Button
                variant="primary"
                icon={CheckCheck}
                disabled={bulkDisabled}
                onClick={markAllHandled}
                title={bulkTitle}
                aria-describedby={bulkHint ? 'records-bulk-hint' : undefined}
              >
                处理全部动态
              </Button>
            </div>
            {bulkHint ? (
              <span id="records-bulk-hint" className="text-[11px] leading-relaxed text-ink-3">{bulkHint}</span>
            ) : null}
          </div>
        )}
      />

      <div className="mb-4 space-y-3">
        {stage === 'prep' ? (
          <Banner tone="neutral" icon={Info} title="考试尚未开始">
            当前显示准备阶段的系统与管理记录；开考后，登录申请、报警与呼叫会汇总到这里。
          </Banner>
        ) : stage === 'ended' ? (
          <Banner
            tone="neutral"
            icon={Archive}
            title="考试已结束，动态已全部归档"
            action={(
              <Button variant="secondary" size="sm" iconRight={ArrowRight} onClick={() => navigate('/exports')}>
                前往导出
              </Button>
            )}
          >
            所有动态均已处理并归档；可查看记录详情与录像，导出本场监考记录。
          </Banner>
        ) : loginPending > 0 ? (
          <Banner
            tone="info"
            icon={UserCheck}
            title={`还有 ${loginPending} 条登录申请待审核`}
            action={firstPendingLogin ? (
              <Button
                variant="primary"
                size="sm"
                iconRight={ArrowRight}
                onClick={() => navigate(`/invigilation?seat=${firstPendingLogin.examineeId}`)}
              >
                去审核
              </Button>
            ) : undefined}
          >
            登录申请需在实时监考中通过或拒绝；「处理全部动态」不会将登录申请标记为已处理。
          </Banner>
        ) : null}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <OpsStatCard
          label="待处理动态"
          value={queue.length}
          unit="条"
          hint={stage === 'live' ? (queue.length > 0 ? '需在考试现场处置' : '当前没有待处理动态') : stage === 'prep' ? '开考后产生待处理动态' : '已全部归档'}
          icon={ClipboardList}
          tone={queue.length > 0 ? 'warning' : 'neutral'}
        />
        <OpsStatCard
          label="待处理报警"
          value={alertPending}
          unit="条"
          hint={alertPending > 0 ? '需核实证据后处理' : '暂无待处理报警'}
          icon={ShieldAlert}
          tone={alertPending > 0 ? 'danger' : 'neutral'}
        />
        <OpsStatCard
          label="待审核登录申请"
          value={loginPending}
          unit="条"
          hint={loginPending > 0 ? '请在实时监考中审核' : '暂无待审核登录申请'}
          icon={UserCheck}
          tone={loginPending > 0 ? 'info' : 'neutral'}
        />
        <OpsStatCard
          label="今日动态"
          value={sortedRecords.length}
          unit="条"
          hint="含已处理与归档记录"
          icon={ClipboardList}
          tone="brand"
        />
      </div>

      <section className="card overflow-hidden" aria-labelledby="records-list-title">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-4 pt-5">
          <div>
            <h2 id="records-list-title" className="card-title">动态列表</h2>
            <p className="card-desc">按时间倒序排列；点击记录标题或“查看”可打开详情。</p>
          </div>
          <Tabs<RecordsTab>
            items={tabItems}
            value={tab}
            onChange={setTab}
            size="sm"
            className="rounded-[11px] border border-line bg-surface-2 p-1"
          />
        </div>

        <div className="border-t border-line px-4 py-4 md:px-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1fr)_160px_160px_auto] lg:items-end">
            <Field label="搜索" htmlFor="records-search" className="col-span-2 lg:col-span-1">
              <div className="relative">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" />
                <input
                  id="records-search"
                  type="search"
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  placeholder="搜索考生姓名、考号或描述"
                  className="input pl-9 pr-9"
                />
                {query ? (
                  <button
                    type="button"
                    aria-label="清除搜索"
                    onClick={() => setQuery('')}
                    className="icon-btn absolute right-1.5 top-1/2 h-6 w-6 -translate-y-1/2"
                  >
                    <X size={13} />
                  </button>
                ) : null}
              </div>
            </Field>
            <Field label="类型" htmlFor="records-kind">
              <select
                id="records-kind"
                className="select"
                value={kindFilter}
                onChange={event => setKindFilter(event.target.value as KindFilter)}
              >
                <option value="all">全部类型</option>
                {RECORD_KIND_ORDER.map(kind => (
                  <option key={kind} value={kind}>{RECORD_KIND_META[kind].label}</option>
                ))}
              </select>
            </Field>
            <Field label="考场" htmlFor="records-room">
              <select
                id="records-room"
                className="select"
                value={roomFilter}
                onChange={event => setRoomFilter(event.target.value as RoomFilter)}
              >
                <option value="all">全部考场</option>
                {ROOMS.map(room => (
                  <option key={room.id} value={room.id}>{room.name}</option>
                ))}
              </select>
            </Field>
            <div className="col-span-2 flex items-center justify-end lg:col-span-1">
              <Button
                variant="ghost"
                size="sm"
                icon={RotateCcw}
                onClick={resetFilters}
                disabled={!hasActiveFilters}
              >
                重置筛选
              </Button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-3">
            <span>
              显示 <span className="num font-medium text-ink-2">{filtered.length}</span> / <span className="num">{sortedRecords.length}</span> 条动态
            </span>
            <span>支持按考生姓名、考号与描述检索</span>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="border-t border-line p-5">
            <EmptyState
              icon={EmptyIcon}
              title={emptyTitle}
              description={emptyDesc}
              action={emptyAction}
            />
          </div>
        ) : (
          <>
            <div className="table-wrap hidden border-t border-line lg:block">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col" className="w-[76px]">时间</th>
                    <th scope="col" className="w-[96px]">类型</th>
                    <th scope="col">考生与描述</th>
                    <th scope="col" className="w-[176px]">位置</th>
                    <th scope="col" className="w-[96px]">状态</th>
                    <th scope="col" className="w-[236px] text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(record => {
                    const examinee = record.examineeId ? examineeById.get(record.examineeId) : undefined
                    const kindMeta = getRecordKindMeta(record.kind)
                    const status = getRecordStatusMeta(record)
                    return (
                      <tr key={record.id}>
                        <td className="num whitespace-nowrap text-ink-2">{record.time}</td>
                        <td>
                          <Badge tone={kindMeta.tone} icon={kindMeta.icon}>{kindMeta.label}</Badge>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => setDetailId(record.id)}
                            className="group block w-full min-w-0 text-left"
                          >
                            <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="text-[13px] font-medium text-ink transition-colors group-hover:text-brand">{record.title}</span>
                              {examinee ? <span className="text-[11px] text-ink-3">考号 {examinee.username}</span> : null}
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-ink-2">{record.description}</span>
                          </button>
                        </td>
                        <td className="text-xs leading-relaxed text-ink-2">
                          <span className="inline-flex items-start gap-1.5">
                            <MapPin size={13} className="mt-0.5 flex-none text-ink-3" />
                            {getLocationLabel(record, examinee)}
                          </span>
                        </td>
                        <td>
                          <Badge tone={status.tone} icon={status.icon}>{status.label}</Badge>
                        </td>
                        <td>{renderActions(record, 'xs')}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-line p-4 lg:hidden">
              <ul className="space-y-2.5">
                {filtered.map(record => {
                  const examinee = record.examineeId ? examineeById.get(record.examineeId) : undefined
                  const kindMeta = getRecordKindMeta(record.kind)
                  const status = getRecordStatusMeta(record)
                  return (
                    <li key={record.id} className="rounded-xl border border-line bg-surface p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="num text-xs text-ink-2">{record.time}</span>
                          <Badge tone={kindMeta.tone} icon={kindMeta.icon}>{kindMeta.label}</Badge>
                        </div>
                        <Badge tone={status.tone} icon={status.icon}>{status.label}</Badge>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDetailId(record.id)}
                        className="mt-2 block w-full text-left"
                      >
                        <span className="block text-[13px] font-semibold text-ink">{record.title}</span>
                        <span className="mt-1 block text-xs leading-relaxed text-ink-2">{record.description}</span>
                      </button>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-3">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} />
                          {getLocationLabel(record, examinee)}
                        </span>
                        {examinee ? <span>考号 {examinee.username}</span> : null}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-end border-t border-line pt-3">
                        {renderActions(record, 'sm')}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          </>
        )}
      </section>

      <RecordDetailModal record={detailRecord} onClose={() => setDetailId(null)} />
    </div>
  )
}
