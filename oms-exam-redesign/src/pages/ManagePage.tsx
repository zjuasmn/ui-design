import React, { useMemo, useRef, useState } from 'react'
import {
  ArrowLeftRight,
  CheckCircle2,
  ClipboardList,
  Info,
  Lock,
  MapPin,
  MousePointerClick,
  MoveRight,
  Plus,
  Save,
  ShieldAlert,
  Undo2,
  UserPlus,
  UserRoundCheck,
  Users,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import { STAGE_META } from '@/lib/data'
import { Avatar, Badge, Banner, Button, EmptyState, PageHeader, cn } from '@/components/ui'
import { StatStrip, type StatItem } from '@/components/prep/StatStrip'
import { SeatBoard } from '@/components/prep/SeatBoard'
import { AddRoomModal, SaveSeatChangesModal, type NewRoomInput } from '@/components/prep/ManageModals'
import {
  buildInitialRooms,
  buildSeatChanges,
  nextRoomName,
  seatText,
  toDraftExaminees,
  type DraftExaminee,
  type PrepRoom,
  type SeatSelection,
} from '@/components/prep/seatTypes'

export default function ManagePage() {
  const { role, stage, scenario, examinees, navigate, pushToast } = useApp()
  const editable = stage === 'prep' && (role === 'admin' || role === 'owner')
  const lockedReason = stage === 'live' ? '考试进行中，考场与座位已锁定' : stage === 'ended' ? '考试已结束，考场与座位已锁定' : '当前角色为只读视图'

  // 所有座位调整只改本地 draft；saved 代表上次“保存并确认”后的状态。
  const [rooms, setRooms] = useState<PrepRoom[]>(() => buildInitialRooms())
  const [saved, setSaved] = useState<DraftExaminee[]>(() => toDraftExaminees(examinees))
  const [draft, setDraft] = useState<DraftExaminee[]>(() => toDraftExaminees(examinees))
  const [history, setHistory] = useState<DraftExaminee[][]>([])
  const [selection, setSelection] = useState<SeatSelection>(null)
  const [addRoomOpen, setAddRoomOpen] = useState(false)
  const [saveOpen, setSaveOpen] = useState(false)
  const roomsRef = useRef<HTMLDivElement>(null)

  const changes = useMemo(() => buildSeatChanges(saved, draft, rooms), [saved, draft, rooms])
  const pendingIds = useMemo(() => new Set(changes.flatMap(change => change.examineeIds)), [changes])
  const unassignedRows = useMemo(() => draft.filter(row => row.roomId === null || row.seat === null), [draft])
  const unassignedGroups = useMemo(() => {
    const groups: { name: string; rows: DraftExaminee[] }[] = []
    unassignedRows.forEach(row => {
      const existing = groups.find(group => group.name === row.group)
      if (existing) existing.rows.push(row)
      else groups.push({ name: row.group, rows: [row] })
    })
    return groups
  }, [unassignedRows])

  const assignedCount = draft.length - unassignedRows.length
  const totalCapacity = rooms.reduce((sum, room) => sum + room.capacity, 0)
  const selectedExaminee = selection?.kind === 'examinee' ? draft.find(row => row.id === selection.examineeId) ?? null : null
  const selectedOccupant = selection?.kind === 'seat' ? draft.find(row => row.roomId === selection.roomId && row.seat === selection.seat) ?? null : null

  const pushDraft = (nextDraft: DraftExaminee[]) => {
    setHistory(prev => [...prev.slice(-29), draft])
    setDraft(nextDraft)
  }

  const handleSeatClick = (roomId: string, seat: number) => {
    if (!editable) return
    const occupant = draft.find(row => row.roomId === roomId && row.seat === seat)

    // 再次点击已选座位：取消选择
    if (selection?.kind === 'seat' && selection.roomId === roomId && selection.seat === seat) {
      setSelection(null)
      return
    }

    // 已选待分配考生：只允许分配到空座位
    if (selection?.kind === 'examinee') {
      if (occupant) {
        pushToast({
          title: '该座位已有人，请先选择空座位或使用交换',
          description: `${occupant.name} 当前在 ${seatText(rooms, roomId, seat)}。如需调换，请先选中已排座考生再点击目标座位完成交换。`,
          tone: 'warning',
        })
        return
      }
      const target = draft.find(row => row.id === selection.examineeId)
      if (!target) {
        setSelection(null)
        return
      }
      pushDraft(draft.map(row => (row.id === target.id ? { ...row, roomId, seat } : row)))
      setSelection(null)
      pushToast({
        title: `已分配 ${target.name}`,
        description: `${seatText(rooms, roomId, seat)}；改动尚未保存，确认费用后统一生效。`,
        tone: 'success',
      })
      return
    }

    // 已选已排座考生：空座位移动，已占座位交换
    if (selection?.kind === 'seat') {
      const source = draft.find(row => row.roomId === selection.roomId && row.seat === selection.seat)
      if (!source) {
        setSelection(null)
        return
      }
      const fromLabel = seatText(rooms, selection.roomId, selection.seat)
      const toLabel = seatText(rooms, roomId, seat)
      if (occupant) {
        if (occupant.id === source.id) return
        pushDraft(
          draft.map(row => {
            if (row.id === source.id) return { ...row, roomId, seat }
            if (row.id === occupant.id) return { ...row, roomId: selection.roomId, seat: selection.seat }
            return row
          }),
        )
        setSelection(null)
        pushToast({
          title: `已交换 ${source.name} ↔ ${occupant.name}`,
          description: `${source.name} → ${toLabel}，${occupant.name} → ${fromLabel}；两人互换，未移出任何考生。改动尚未保存。`,
          tone: 'success',
        })
        return
      }
      pushDraft(draft.map(row => (row.id === source.id ? { ...row, roomId, seat } : row)))
      setSelection(null)
      pushToast({
        title: `已移动 ${source.name}`,
        description: `${fromLabel} → ${toLabel}；改动尚未保存。`,
        tone: 'success',
      })
      return
    }

    // 未选中任何考生
    if (occupant) {
      setSelection({ kind: 'seat', roomId, seat })
      return
    }
    pushToast({
      title: '请先选择一名考生',
      description: '点击已排座座位选中考生，或从左侧选择待分配考生，再点击目标座位。',
      tone: 'default',
    })
  }

  const handleExamineeSelect = (examineeId: string) => {
    if (!editable) return
    setSelection(prev => (prev?.kind === 'examinee' && prev.examineeId === examineeId ? null : { kind: 'examinee', examineeId }))
  }

  const handleAssignClick = (examineeId: string) => {
    if (!editable) return
    setSelection({ kind: 'examinee', examineeId })
    const target = draft.find(row => row.id === examineeId)
    if (target) {
      pushToast({
        title: `已选中 ${target.name}`,
        description: '请在右侧（窄屏为下方）考场中点击一个空座位完成分配；已占座位不可直接分配。',
        tone: 'default',
      })
    }
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
      window.setTimeout(() => roomsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    }
  }

  const handleUndo = () => {
    if (!editable || history.length === 0) return
    const previous = history[history.length - 1]
    setHistory(history.slice(0, -1))
    setDraft(previous)
    setSelection(null)
    pushToast({ title: '已撤销上一步操作', description: '座位编排已回退到上一步，未保存变更数已更新。', tone: 'default' })
  }

  const handleDiscard = () => {
    if (!editable || changes.length === 0) return
    const discardedCount = changes.length
    const previousDraft = draft
    const previousHistory = history
    setDraft(saved)
    setHistory([])
    setSelection(null)
    pushToast({
      title: `已放弃 ${discardedCount} 项未保存的座位变更`,
      description: '座位已恢复为上次保存的状态。',
      tone: 'default',
      actionLabel: '撤销',
      onAction: () => {
        setDraft(previousDraft)
        setHistory(previousHistory)
      },
    })
  }

  const handleSave = () => {
    if (!editable) return
    const savedCount = changes.length
    setSaved(draft)
    setHistory([])
    setSelection(null)
    setSaveOpen(false)
    pushToast({
      title: '座位变更已保存',
      description: `${savedCount} 项变更已生效；预估费用 ¥0.00，由单位套餐覆盖。`,
      tone: 'success',
    })
  }

  const handleAddRoom = (input: NewRoomInput) => {
    const name = nextRoomName(rooms.length)
    const id = `local-${Date.now()}`
    const shortLocation = input.location.replace(/考点$/, '')
    const room: PrepRoom = {
      id,
      name,
      locationName: `${input.location} · ${name}`,
      shortLocation,
      mode: input.mode,
      capacity: input.capacity,
      mainSupervisor: input.mainSupervisor,
      supervisors: [],
      isNew: true,
    }
    setRooms(prev => [...prev, room])
    setAddRoomOpen(false)
    pushToast({
      title: '已添加考场',
      description: `${input.location} · ${name}（${input.capacity} 个座位）已加入考场列表，可继续为待分配考生安排空座位。`,
      tone: 'success',
    })
    window.setTimeout(() => {
      document.getElementById(`seat-room-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 80)
  }

  const statItems: StatItem[] = [
    {
      key: 'unassigned',
      label: '未分配考生',
      value: unassignedRows.length,
      hint: unassignedRows.length > 0 ? '等待安排考场与座位' : '全部考生已排座',
      icon: Users,
      tone: unassignedRows.length > 0 ? 'warning' : 'success',
    },
    {
      key: 'draft',
      label: '待保存变更',
      value: changes.length,
      hint: changes.length > 0 ? '保存并确认后统一生效' : '当前没有未保存改动',
      icon: Save,
      tone: changes.length > 0 ? 'brand' : 'default',
    },
    {
      key: 'permission',
      label: '无考试权限',
      value: 0,
      hint: '全部考生均具备考试权限',
      icon: ShieldAlert,
      tone: 'default',
    },
    {
      key: 'seated',
      label: '已排座',
      value: `${assignedCount}/${draft.length}`,
      hint: `共 ${rooms.length} 个考场 · ${unassignedRows.length} 人待分配`,
      icon: MapPin,
      tone: unassignedRows.length === 0 ? 'success' : 'warning',
    },
  ]

  const hint = !editable
    ? {
        icon: Lock,
        title: stage === 'live' ? '考试进行中，仅可查看座位安排' : stage === 'ended' ? '考试已结束，座位安排已归档' : '当前角色为只读视图',
        desc: '座位调整仅在准备中阶段对平台管理员与考试负责人开放；当前不会写入任何改动。',
      }
    : selection?.kind === 'examinee' && selectedExaminee
      ? {
          icon: UserPlus,
          title: `已选中待分配考生 ${selectedExaminee.name}`,
          desc: '点击任意空座位完成分配；已占用座位不可直接分配，可取消选择后改用交换。',
        }
      : selection?.kind === 'seat' && selectedOccupant
        ? {
            icon: ArrowLeftRight,
            title: `已选中 ${selectedOccupant.name}（${seatText(rooms, selection.roomId, selection.seat)}）`,
            desc: '点击空座位移动该考生；点击其他考生座位则两人互换；再次点击该座位取消选择。',
          }
        : {
            icon: MousePointerClick,
            title: '选择考生与目标座位',
            desc: '点击已排座考生，再点击空座位移动或点击其他考生座位交换；也可从左侧选择待分配考生后点击空座位。',
          }
  const HintIcon = hint.icon

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="考前准备"
        title="考场与座位"
        description="安排考场、考生座位与监考员；改动会先保存为草稿，确认费用后统一生效。"
        meta={(
          <Badge tone={stage === 'prep' ? 'brand' : 'neutral'} dot>
            {stage === 'prep' ? '准备中 · 可编辑' : stage === 'live' ? '进行中 · 已锁定' : '已结束 · 已归档'}
          </Badge>
        )}
        actions={(
          <>
            <Button variant="secondary" icon={UserRoundCheck} onClick={() => navigate('/dashboard/supervisors')}>监考员管理</Button>
            <span title={!editable ? lockedReason : '添加一个仅保存在当前原型会话中的考场'}>
              <Button variant="primary" icon={Plus} disabled={!editable} onClick={() => setAddRoomOpen(true)}>添加考场</Button>
            </span>
          </>
        )}
      />

      {stage === 'live' ? (
        <Banner tone="warning" icon={Lock} title="考试进行中，考场与座位已锁定" className="mb-4 md:mb-5">
          考试已开始，为避免影响考生作答与监考记录，暂不支持添加考场、调整座位或分配考生。如需紧急处理，请联系考试负责人并在考试结束后回溯。
        </Banner>
      ) : null}
      {stage === 'ended' ? (
        <Banner tone="neutral" icon={Lock} title="考试已结束，考场与座位已锁定" className="mb-4 md:mb-5">
          本场考试的考场与座位安排已归档，仅可查看；如需为后续场次排座，请新建考试或在准备中阶段完成。
        </Banner>
      ) : null}
      {stage === 'prep' && !editable ? (
        <Banner tone="info" icon={Lock} title="当前角色为只读视图" className="mb-4 md:mb-5">
          考场与座位调整仅对平台管理员和考试负责人开放；监考员可查看座位安排并在实时监考中处理现场情况。
        </Banner>
      ) : null}

      <div className="mb-4 md:mb-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-2">
            <span className="font-medium text-ink">排座概览</span>
            <span className="text-ink-3">·</span>
            <span>更新于 {STAGE_META[stage].nowTime}</span>
            <span className="text-ink-3">·</span>
            <span>{STAGE_META[stage].label}</span>
          </div>
          <span className="text-[11px] text-ink-3">
            {editable ? '调整先进入草稿，保存并确认后统一生效' : '当前阶段仅可查看，不可修改'}
          </span>
        </div>
        <StatStrip items={statItems} columns={4} />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-4 xl:sticky xl:top-[78px]">
          <section className="card overflow-hidden" aria-label="待分配考生">
            <div className="card-head">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="card-title">待分配考生</h2>
                  <Badge tone={unassignedRows.length > 0 ? 'warning' : 'success'}>{unassignedRows.length}</Badge>
                </div>
                <p className="card-desc">
                  {unassignedRows.length > 0
                    ? `${unassignedRows.length} 名考生尚未排座；点击考生后选择空座位完成分配。`
                    : scenario === 'unassigned'
                      ? '演示场景中的 2 名未分配考生已全部完成分配。'
                      : '所有考生均已安排考场与座位，暂无待分配考生。'}
                </p>
              </div>
              <Users size={17} className="mt-0.5 flex-none text-ink-3" />
            </div>
            <div className="px-4 pb-4 pt-3.5 md:px-5">
              {unassignedRows.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="全部考生已排座"
                  description={`共 ${draft.length} 名考生均已安排考场与座位，无需处理。`}
                  action={<Button variant="secondary" size="sm" onClick={() => navigate('/examinees')}>查看考生名单</Button>}
                  className="!py-7"
                />
              ) : (
                <div className="space-y-3.5">
                  {unassignedGroups.map(group => (
                    <div key={group.name}>
                      <div className="mb-1.5 flex items-center justify-between px-0.5">
                        <span className="text-[11px] font-medium text-ink-3">{group.name}</span>
                        <span className="text-[11px] text-ink-3">{group.rows.length} 人</span>
                      </div>
                      <div className="space-y-2">
                        {group.rows.map(row => {
                          const active = selection?.kind === 'examinee' && selection.examineeId === row.id
                          return (
                            <div
                              key={row.id}
                              className={cn(
                                'flex items-center gap-2 rounded-xl border p-2.5 transition-all',
                                active ? 'border-brand bg-brand-soft' : 'border-line bg-surface-2 hover:border-line-strong',
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => handleExamineeSelect(row.id)}
                                disabled={!editable}
                                aria-pressed={active}
                                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left disabled:cursor-default"
                              >
                                <Avatar name={row.name} size="sm" />
                                <span className="min-w-0 flex-1">
                                  <span className="flex items-center gap-1.5">
                                    <span className="truncate text-[13px] font-semibold text-ink">{row.name}</span>
                                    {active ? <Badge tone="brand">已选中</Badge> : null}
                                  </span>
                                  <span className="mt-0.5 block truncate text-[11px] text-ink-3" title={`${row.username}${row.note ? ` · ${row.note}` : ''}`}>
                                    <span className="mono">{row.username}</span>
                                    {row.note ? ` · ${row.note}` : ''}
                                  </span>
                                </span>
                              </button>
                              <Button
                                variant={active ? 'primary' : 'secondary'}
                                size="xs"
                                disabled={!editable}
                                onClick={() => handleAssignClick(row.id)}
                                className="flex-none"
                              >
                                分配到考场
                              </Button>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                  {!editable ? <p className="text-[11px] leading-relaxed text-ink-3">当前阶段不可分配考生；准备中阶段可继续完成排座。</p> : null}
                </div>
              )}
            </div>
          </section>

          <section className="card hidden p-4 xl:block" aria-label="座位调整规则">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              <Info size={14} className="text-brand" />
              座位调整规则
            </div>
            <ul className="mt-2.5 space-y-2 text-[11px] leading-relaxed text-ink-2">
              <li className="flex gap-2">
                <MoveRight size={13} className="mt-0.5 flex-none text-info" />
                <span><strong className="font-semibold text-ink">移动</strong>：选中已排座考生，再点空座位。</span>
              </li>
              <li className="flex gap-2">
                <ArrowLeftRight size={13} className="mt-0.5 flex-none text-brand" />
                <span><strong className="font-semibold text-ink">交换</strong>：选中已排座考生，再点另一名考生座位；两人互换，不会有人被静默移出。</span>
              </li>
              <li className="flex gap-2">
                <UserPlus size={13} className="mt-0.5 flex-none text-success" />
                <span><strong className="font-semibold text-ink">分配</strong>：选中待分配考生，再点空座位。</span>
              </li>
            </ul>
            <div className="mt-3 rounded-lg border border-line bg-surface-2 px-3 py-2 text-[11px] leading-relaxed text-ink-2">
              所有调整先进入草稿，“保存并确认”后统一生效。座位调整不新增考生，预估费用 ¥0.00，由单位套餐覆盖。
            </div>
          </section>
        </aside>

        <div ref={roomsRef} className="min-w-0 scroll-mt-[78px] space-y-4">
          <div className="rounded-xl border border-line bg-surface px-4 py-3">
            <div className="flex flex-col gap-2.5 md:flex-row md:items-start md:justify-between">
              <div className="flex min-w-0 items-start gap-2.5">
                <span
                  className={cn(
                    'mt-0.5 inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg',
                    !editable ? 'bg-surface-3 text-ink-2' : selection ? 'bg-brand-soft text-brand-ink' : 'bg-surface-3 text-ink-2',
                  )}
                >
                  <HintIcon size={15} strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-ink">{hint.title}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-ink-2">{hint.desc}</div>
                </div>
              </div>
              {editable && selection ? (
                <Button variant="ghost" size="xs" onClick={() => setSelection(null)} className="flex-none self-start">
                  取消选择
                </Button>
              ) : null}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line pt-2.5 text-[11px] text-ink-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[4px] border border-[var(--seat-normal-border)] bg-[var(--seat-normal-bg)]" aria-hidden />
                已排座
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[4px] border border-dashed border-line-strong bg-surface-2" aria-hidden />
                空座位
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--amber)]" aria-hidden />
                未保存变更
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[4px] border-2 border-[var(--seat-selected)] bg-brand-soft" aria-hidden />
                当前选中
              </span>
              <span className="ml-auto hidden sm:inline">
                共 {rooms.length} 个考场 · {totalCapacity} 个座位
              </span>
            </div>
          </div>

          <SeatBoard
            rooms={rooms}
            draft={draft}
            selection={selection}
            locked={!editable}
            pendingIds={pendingIds}
            onSeatClick={handleSeatClick}
          />
        </div>
      </div>

      {editable && changes.length > 0 ? (
        <div className="sticky bottom-[64px] z-20 mt-5" role="region" aria-label="未保存的座位变更">
          <div className="card flex flex-col gap-3 border-brand/30 bg-surface/95 p-3.5 shadow-pop backdrop-blur md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-amber-soft text-amber-ink">
                <ClipboardList size={16} />
              </span>
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-ink">有 {changes.length} 项未保存的座位变更</div>
                <div className="mt-0.5 text-[11px] leading-relaxed text-ink-2">
                  预估费用 <span className="num font-semibold text-ink">¥0.00</span>（单位套餐覆盖） · 保存后生效
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="ghost" size="sm" icon={Undo2} disabled={history.length === 0} onClick={handleUndo}>撤销上一步</Button>
              <Button variant="secondary" size="sm" onClick={handleDiscard}>放弃更改</Button>
              <Button variant="primary" size="sm" icon={Save} onClick={() => setSaveOpen(true)}>保存并确认</Button>
            </div>
          </div>
        </div>
      ) : null}

      {addRoomOpen ? (
        <AddRoomModal
          nextName={nextRoomName(rooms.length)}
          onClose={() => setAddRoomOpen(false)}
          onAdd={handleAddRoom}
        />
      ) : null}
      {saveOpen ? (
        <SaveSeatChangesModal
          changes={changes}
          onClose={() => setSaveOpen(false)}
          onConfirm={handleSave}
        />
      ) : null}
    </div>
  )
}
