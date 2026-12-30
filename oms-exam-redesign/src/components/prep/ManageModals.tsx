import React, { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ArrowLeftRight, Check, CheckCircle2, MoveRight, Plus, UserPlus } from 'lucide-react'
import { BILL_ITEMS, SUPERVISORS } from '@/lib/data'
import { Badge, Button, Field, Modal, cn } from '@/components/ui'
import { type SeatChange, type SeatChangeKind } from './seatTypes'

const LOCATIONS = ['杭州考点', '宁波考点', '苏州考点', '南京考点']
const CAPACITIES = [8, 10, 12, 14, 16, 20]

export interface NewRoomInput {
  location: string
  mode: '线下' | '线上'
  capacity: number
  mainSupervisor: string
}

/** 添加考场：只加入本地 rooms 状态，不接后端；由父组件在打开时挂载，关闭即重置表单。 */
export function AddRoomModal({
  nextName,
  onClose,
  onAdd,
}: {
  nextName: string
  onClose: () => void
  onAdd: (input: NewRoomInput) => void
}) {
  const [location, setLocation] = useState(LOCATIONS[0])
  const [mode, setMode] = useState<'线下' | '线上'>('线下')
  const [capacity, setCapacity] = useState(16)
  const [supervisor, setSupervisor] = useState(SUPERVISORS[0]?.name ?? '')
  const [error, setError] = useState('')

  const handleSubmit = () => {
    if (!location) {
      setError('请选择考点名称')
      return
    }
    if (!Number.isFinite(capacity) || capacity < 1 || capacity > 40) {
      setError('容量需为 1–40 之间的整数')
      return
    }
    if (!supervisor) {
      setError('请选择主监考')
      return
    }
    onAdd({ location, mode, capacity, mainSupervisor: supervisor })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="添加考场"
      description="新考场加入后即可继续为考生安排座位；原型演示只保存在当前会话，不会写入后端。"
      size="md"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" icon={Plus} onClick={handleSubmit}>添加考场</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-xs leading-relaxed text-ink-2">
          考场名称将按现有顺序自动命名为 <strong className="font-semibold text-ink">{nextName}</strong>，位置显示为“{location} · {nextName}”。新考场初始为空，添加后不会自动改动已保存的座位安排。
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="考点名称" htmlFor="add-room-location" required>
            <select id="add-room-location" className="select" value={location} onChange={event => setLocation(event.target.value)}>
              {LOCATIONS.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="考场名称" htmlFor="add-room-name" hint="按现有考场顺序自动命名">
            <input id="add-room-name" className="input" value={nextName} readOnly disabled />
          </Field>
          <Field label="容量（座位数）" htmlFor="add-room-capacity" required>
            <select id="add-room-capacity" className="select" value={capacity} onChange={event => setCapacity(Number(event.target.value))}>
              {CAPACITIES.map(item => <option key={item} value={item}>{item} 个座位</option>)}
            </select>
          </Field>
          <Field label="考试方式" htmlFor="add-room-mode">
            <select id="add-room-mode" className="select" value={mode} onChange={event => setMode(event.target.value as '线下' | '线上')}>
              <option value="线下">线下</option>
              <option value="线上">线上</option>
            </select>
          </Field>
          <Field label="主监考" htmlFor="add-room-supervisor" required className="sm:col-span-2" hint="可从现有监考员中指定；其他监考员可在监考员管理中调整。">
            <select id="add-room-supervisor" className="select" value={supervisor} onChange={event => setSupervisor(event.target.value)}>
              {SUPERVISORS.map(item => <option key={item.id} value={item.name}>{item.name}（{item.role}）</option>)}
            </select>
          </Field>
        </div>
        {error ? <p className="text-xs font-medium text-danger" role="alert">{error}</p> : null}
        <p className="text-[11px] leading-relaxed text-ink-3">添加考场不影响已保存的座位安排；为待分配考生选择新考场的空座位后，仍需在底部“保存并确认”。</p>
      </div>
    </Modal>
  )
}

const CHANGE_META: Record<SeatChangeKind, { icon: LucideIcon; wrap: string; label: string; tone: 'success' | 'brand' | 'info' }> = {
  swap: { icon: ArrowLeftRight, wrap: 'bg-brand-soft text-brand-ink', label: '交换', tone: 'brand' },
  move: { icon: MoveRight, wrap: 'bg-info-soft text-info', label: '移动', tone: 'info' },
  assign: { icon: UserPlus, wrap: 'bg-success-soft text-success', label: '新增分配', tone: 'success' },
}

/** 保存座位变更确认弹窗：列出变更摘要与费用说明，取消时保留草稿。 */
export function SaveSeatChangesModal({
  changes,
  onClose,
  onConfirm,
}: {
  changes: SeatChange[]
  onClose: () => void
  onConfirm: () => void
}) {
  const service = BILL_ITEMS.find(item => item.name === '监考服务')
  const storage = BILL_ITEMS.find(item => item.name === '录像存储')
  const servicePrice = (service?.unitPrice ?? 4).toFixed(2)
  const storagePrice = (storage?.unitPrice ?? 12).toFixed(2)

  return (
    <Modal
      open
      onClose={onClose}
      title="确认保存座位变更"
      description={`共 ${changes.length} 项变更，确认后立即生效并同步给监考员与考生端。`}
      size="md"
      footer={(
        <>
          <span className="mr-auto hidden text-[11px] text-ink-3 sm:inline">取消后草稿仍会保留，可继续调整</span>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" icon={Check} onClick={onConfirm}>确认保存</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-ink">变更摘要</h3>
            <span className="text-[11px] text-ink-3">共 {changes.length} 项 · 待保存</span>
          </div>
          {changes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-surface-2 px-3.5 py-4 text-center text-xs text-ink-3">
              当前没有需要保存的座位变更。
            </div>
          ) : (
            <ul className="space-y-2">
              {changes.map(change => {
                const meta = CHANGE_META[change.kind]
                const Icon = meta.icon
                return (
                  <li key={change.id} className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5">
                    <span className={cn('mt-0.5 inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg', meta.wrap)}>
                      <Icon size={15} strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-medium text-ink">{change.title}</span>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-2">{change.description}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-line bg-surface-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-ink">费用说明</h3>
            <Badge tone="success" icon={CheckCircle2}>本次不产生额外费用</Badge>
          </div>
          <dl className="mt-3 space-y-2 text-xs text-ink-2">
            <div className="flex items-center justify-between gap-3">
              <dt>新增监考服务</dt>
              <dd className="num">0 人 × ¥{servicePrice} = ¥0.00</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt>新增录像存储</dt>
              <dd className="num">0 人·场 × ¥{storagePrice} = ¥0.00</dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-line pt-2 text-[13px] font-semibold text-ink">
              <dt>预估费用合计</dt>
              <dd className="num">¥0.00</dd>
            </div>
          </dl>
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-success-border bg-success-soft px-3 py-2 text-[11px] font-medium leading-relaxed text-success">
            <CheckCircle2 size={14} className="mt-0.5 flex-none" />
            <span>由单位套餐覆盖，保存后不产生额外扣费。</span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-2">
            本次仅调整已有考场内的座位归属，不新增考生、监考服务或录像存储用量；考场数量变化与座位调整均不单独计费。
          </p>
        </div>

        <p className="text-[11px] leading-relaxed text-ink-3">保存后“未保存”标记将清除；本次变更不会修改考生账号、登录状态或答题记录。</p>
      </div>
    </Modal>
  )
}
