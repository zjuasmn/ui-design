import { ROOMS, SUPERVISORS, type ExamineeRow } from '@/lib/data'

/** 考场与座位页的本地数据模型：不修改全局 examinees，全部调整先落在 draft 中。 */
export interface PrepRoom {
  id: string
  name: string
  locationName: string
  shortLocation: string
  mode: '线下' | '线上'
  capacity: number
  mainSupervisor: string
  supervisors: string[]
  isNew?: boolean
}

export interface DraftExaminee {
  id: string
  name: string
  username: string
  group: string
  note: string
  roomId: string | null
  seat: number | null
}

export type SeatSelection =
  | { kind: 'seat'; roomId: string; seat: number }
  | { kind: 'examinee'; examineeId: string }
  | null

export type SeatChangeKind = 'swap' | 'move' | 'assign'

export interface SeatChange {
  id: string
  kind: SeatChangeKind
  examineeIds: string[]
  title: string
  description: string
}

export function formatSeatNo(seat: number): string {
  return String(seat).padStart(2, '0')
}

export function roomById(rooms: PrepRoom[], roomId: string | null): PrepRoom | undefined {
  if (!roomId) return undefined
  return rooms.find(room => room.id === roomId)
}

export function seatText(rooms: PrepRoom[], roomId: string | null, seat: number | null): string {
  const room = roomById(rooms, roomId)
  if (!room || seat === null) return '未排座'
  return `${room.name} ${formatSeatNo(seat)} 号位`
}

export function buildInitialRooms(): PrepRoom[] {
  return ROOMS.map(room => {
    const sups = SUPERVISORS.filter(supervisor => supervisor.rooms.includes(room.id))
    const main = sups.find(supervisor => supervisor.role === '主监考') ?? sups[0]
    return {
      id: room.id,
      name: room.name,
      locationName: room.locationName,
      shortLocation: room.shortLocation,
      mode: room.mode,
      capacity: room.capacity,
      mainSupervisor: main?.name ?? '待指派',
      supervisors: sups.filter(supervisor => supervisor.name !== main?.name).map(supervisor => supervisor.name),
    }
  })
}

export function toDraftExaminees(rows: ExamineeRow[]): DraftExaminee[] {
  return rows.map(row => ({
    id: row.id,
    name: row.name,
    username: row.username,
    group: row.group,
    note: row.note,
    roomId: row.roomId,
    seat: row.seat,
  }))
}

export function nextRoomName(existingCount: number): string {
  const ordinals = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十']
  const ordinal = ordinals[existingCount] ?? String(existingCount + 1)
  return `第${ordinal}考场`
}

function positionKey(roomId: string | null, seat: number | null): string | null {
  return roomId !== null && seat !== null ? `${roomId}:${seat}` : null
}

/**
 * 对比已保存与草稿，生成给保存确认弹窗使用的变更摘要。
 * - 两名考生互换座位合并为一条“交换”，绝不会把原考生静默移出；
 * - 新增分配与单人移动分别列出。
 */
export function buildSeatChanges(saved: DraftExaminee[], draft: DraftExaminee[], rooms: PrepRoom[]): SeatChange[] {
  const savedById = new Map(saved.map(row => [row.id, row]))
  const moved = draft.filter(row => {
    const before = savedById.get(row.id)
    if (!before) return false
    return before.roomId !== row.roomId || before.seat !== row.seat
  })

  const handled = new Set<string>()
  const changes: SeatChange[] = []

  for (const row of moved) {
    if (handled.has(row.id)) continue
    const before = savedById.get(row.id)
    if (!before) continue
    const fromKey = positionKey(before.roomId, before.seat)
    const toKey = positionKey(row.roomId, row.seat)

    // 交换：对方从我的目标座位出发，正好落到我的原座位
    if (fromKey && toKey) {
      const partner = moved.find(other => {
        if (other.id === row.id || handled.has(other.id)) return false
        const otherBefore = savedById.get(other.id)
        if (!otherBefore) return false
        return positionKey(other.roomId, other.seat) === fromKey && positionKey(otherBefore.roomId, otherBefore.seat) === toKey
      })
      const partnerBefore = partner ? savedById.get(partner.id) : undefined
      if (partner && partnerBefore) {
        handled.add(row.id)
        handled.add(partner.id)
        changes.push({
          id: `swap-${row.id}-${partner.id}`,
          kind: 'swap',
          examineeIds: [row.id, partner.id],
          title: `交换：${row.name} ↔ ${partner.name}`,
          description: `${row.name}：${seatText(rooms, before.roomId, before.seat)} → ${seatText(rooms, row.roomId, row.seat)}；${partner.name}：${seatText(rooms, partnerBefore.roomId, partnerBefore.seat)} → ${seatText(rooms, partner.roomId, partner.seat)}`,
        })
        continue
      }
    }

    handled.add(row.id)
    if (!fromKey && toKey) {
      changes.push({
        id: `assign-${row.id}`,
        kind: 'assign',
        examineeIds: [row.id],
        title: `新增分配：${row.name}`,
        description: `未分配 → ${seatText(rooms, row.roomId, row.seat)}`,
      })
    } else if (toKey) {
      changes.push({
        id: `move-${row.id}`,
        kind: 'move',
        examineeIds: [row.id],
        title: `移动：${row.name}`,
        description: `${seatText(rooms, before.roomId, before.seat)} → ${seatText(rooms, row.roomId, row.seat)}`,
      })
    }
  }

  const priority: Record<SeatChangeKind, number> = { assign: 0, swap: 1, move: 2 }
  return changes.sort((a, b) => priority[a.kind] - priority[b.kind])
}
