import { useEffect, useMemo, useState } from 'react'
import { ROOMS, STAGE_META, type ExamineeRow, type MonitorConfig, type RecordItem, type RoomId, type Stage } from '@/lib/data'
import type { Tone } from '@/components/ui'

/* ------------------------------------------------------------------ */
/* Clock helpers (all times are Beijing time, 24h)                     */
/* ------------------------------------------------------------------ */

/** Parse "HH:mm" or "HH:mm:ss" into seconds since midnight. */
export function parseHms(value: string | undefined | null): number {
  if (!value) return 0
  const parts = value.split(':').map(Number)
  if (parts.some(part => Number.isNaN(part))) return 0
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  if (parts.length === 2) return parts[0] * 3600 + parts[1] * 60
  return 0
}

/** Format seconds since midnight as HH:mm:ss. */
export function formatHms(totalSec: number): string {
  const safe = ((Math.round(totalSec) % 86400) + 86400) % 86400
  return [Math.floor(safe / 3600), Math.floor((safe % 3600) / 60), safe % 60]
    .map(part => String(part).padStart(2, '0'))
    .join(':')
}

/** Format a countdown duration as HH:mm:ss. */
export function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec))
  return [Math.floor(safe / 3600), Math.floor((safe % 3600) / 60), safe % 60]
    .map(part => String(part).padStart(2, '0'))
    .join(':')
}

export const EXAM_START_SEC = parseHms('19:00')
export const EXAM_END_SEC = parseHms('23:00')
/** Timeline length of the exam in seconds (19:00 → 23:00). */
export const EXAM_SPAN_SEC = EXAM_END_SEC - EXAM_START_SEC

/** "20:11" → seconds since 19:00. */
export function offsetFromClock(value: string | undefined | null): number {
  return parseHms(value) - EXAM_START_SEC
}

/** seconds since 19:00 → "HH:mm:ss". */
export function clockFromOffset(sec: number): string {
  return formatHms(EXAM_START_SEC + sec)
}

/** seconds since 19:00 → "HH:mm". */
export function shortClockFromOffset(sec: number): string {
  return clockFromOffset(sec).slice(0, 5)
}

export function formatDurationLabel(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  if (hours > 0 && minutes > 0) return `${hours} 小时 ${minutes} 分钟`
  if (hours > 0) return `${hours} 小时`
  if (minutes > 0) return `${minutes} 分钟`
  return '不足 1 分钟'
}

/* ------------------------------------------------------------------ */
/* Stage clock hook: mock exam clock driven by STAGE_META              */
/* ------------------------------------------------------------------ */

export interface ExamClock {
  nowLabel: string
  nowSec: number
  countdownLabel: string
  countdownHint: string
  remainSec: number | null
}

export function useExamClock(stage: Stage): ExamClock {
  const meta = STAGE_META[stage]
  const baseSec = useMemo(() => parseHms(meta.nowTime), [meta.nowTime])
  const initialRemain = useMemo(
    () => (stage === 'ended' ? null : parseHms(meta.countdownLabel)),
    [stage, meta.countdownLabel],
  )
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    setElapsed(0)
    const timer = window.setInterval(() => setElapsed(value => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [stage])

  const remainSec = initialRemain === null ? null : Math.max(0, initialRemain - elapsed)
  return {
    nowLabel: formatHms(baseSec + elapsed),
    nowSec: baseSec + elapsed,
    countdownLabel: remainSec === null ? '已结束' : formatCountdown(remainSec),
    countdownHint: stage === 'prep' ? '距监考开始' : stage === 'live' ? '距考试结束' : '考试已归档',
    remainSec,
  }
}

/* ------------------------------------------------------------------ */
/* Examinee status / tags helpers shared by the live views             */
/* ------------------------------------------------------------------ */

export type StatusKind = 'online' | 'offline' | 'warning' | 'calling' | 'pending' | 'not-login' | 'ended' | 'banned'

export interface ExamineeStatus {
  label: string
  tone: Tone
  kind: StatusKind
  detail: string
}

export interface StatusTag {
  label: string
  tone: Tone
}

/**
 * Derive the human status of an examinee. `pending` lets callers reflect
 * runtime decisions (an alert / call that has already been handled).
 */
export function getExamineeStatus(
  row: ExamineeRow,
  pending: { alert?: boolean; call?: boolean } = {},
): ExamineeStatus {
  const alertPending = pending.alert !== false
  const callPending = pending.call !== false

  if (row.eligibility === '已禁用') {
    return { label: '已禁用', tone: 'danger', kind: 'banned', detail: row.endedReason || '考场纪律处理' }
  }
  if (row.ended) {
    const reason = row.endedReason || '已交卷'
    if (reason === '缺考' || reason === '标记缺考') {
      return { label: '缺考', tone: 'warning', kind: 'ended', detail: '未登录参加考试' }
    }
    if (reason === '提前交卷') {
      return { label: '提前交卷', tone: 'brand', kind: 'ended', detail: '考生主动交卷' }
    }
    return { label: '已交卷', tone: 'brand', kind: 'ended', detail: '考试已结束' }
  }
  if (row.loginStatus === '已登录' && !row.online) {
    return { label: '离线', tone: 'warning', kind: 'offline', detail: '客户端连接中断' }
  }
  if (row.pendingLogin) {
    return { label: '待审核登录', tone: 'info', kind: 'pending', detail: '登录申请等待审核' }
  }
  if (row.calling) {
    return {
      label: callPending ? '呼叫监考员' : '呼叫已处理',
      tone: callPending ? 'warning' : 'neutral',
      kind: 'calling',
      detail: callPending ? '考生通过第二机位发起语音呼叫' : '呼叫已处理',
    }
  }
  if (row.warning) {
    return {
      label: alertPending ? '告警待处理' : '告警已处理',
      tone: alertPending ? 'danger' : 'neutral',
      kind: 'warning',
      detail: row.warning.title,
    }
  }
  if (row.loginStatus !== '已登录') {
    return { label: '未登录', tone: 'neutral', kind: 'not-login', detail: row.note || '尚未完成登录' }
  }
  if (row.answerState === '已交卷') {
    return { label: '已交卷', tone: 'brand', kind: 'ended', detail: '考生已完成交卷' }
  }
  return { label: '在线', tone: 'success', kind: 'online', detail: row.answerState === '已开考' ? '作答中' : '在线' }
}

/** Compact labels for alert / anomaly badges shown in info bars and context cards. */
export function getExamineeTags(row: ExamineeRow): StatusTag[] {
  const tags: StatusTag[] = []
  if (row.eligibility === '已禁用') tags.push({ label: '已禁用', tone: 'danger' })
  if (row.warning) {
    tags.push({
      label: row.warning.kind === 'process' ? '疑似作弊进程' : '疑似分屏器',
      tone: row.warning.kind === 'process' ? 'danger' : 'warning',
    })
  }
  if (row.calling) tags.push({ label: '呼叫监考员', tone: 'warning' })
  if (row.pendingLogin) tags.push({ label: '登录申请待审核', tone: 'info' })
  if (row.loginStatus === '已登录' && !row.online && !row.ended) tags.push({ label: '客户端离线', tone: 'warning' })
  if (row.loginStatus === '未登录' && !row.ended && !row.pendingLogin) tags.push({ label: '未登录', tone: 'neutral' })
  if (row.ended && row.endedReason && row.endedReason !== '正常交卷') {
    if (!(row.eligibility === '已禁用' && row.endedReason === '违规禁用')) {
      tags.push({
        label: row.endedReason,
        tone: row.endedReason === '违规禁用' ? 'danger' : row.endedReason === '缺考' ? 'warning' : 'brand',
      })
    }
  }
  return tags
}

/** Room helpers */
export function roomNameOf(roomId: RoomId | null | undefined): string {
  if (!roomId) return '未分配考场'
  return ROOMS.find(room => room.id === roomId)?.name || '未分配考场'
}

export function roomLocationOf(roomId: RoomId | null | undefined): string {
  if (!roomId) return '未分配考场'
  return ROOMS.find(room => room.id === roomId)?.locationName || '未分配考场'
}

export function seatLabelOf(row: Pick<ExamineeRow, 'seat'>): string {
  return row.seat === null || row.seat === undefined ? '未分配座位' : `${row.seat} 号座位`
}

export function configForExaminee(configs: MonitorConfig[], configId: string): MonitorConfig | undefined {
  return configs.find(config => config.id === configId)
}

/**
 * Last heartbeat time of an offline examinee, parsed from the offline record
 * description ("最后心跳 20:04:12") so empty states can give a concrete reason.
 */
export function getLastHeartbeat(row: ExamineeRow, records: RecordItem[]): { time: string; offsetSec: number } | null {
  const record = records.find(item => item.examineeId === row.id && item.kind === 'offline')
  if (!record) return null
  const match = record.description.match(/(\d{2}):(\d{2}):(\d{2})/)
  if (match) {
    const time = `${match[1]}:${match[2]}:${match[3]}`
    return { time, offsetSec: parseHms(time) - EXAM_START_SEC }
  }
  return { time: `${record.time}:00`, offsetSec: offsetFromClock(record.time) }
}

/** "14 分 20 秒" — elapsed duration for offline states. */
export function formatElapsed(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  if (hours > 0) return `${hours} 小时 ${minutes} 分`
  if (minutes > 0) return `${minutes} 分 ${seconds} 秒`
  return `${seconds} 秒`
}

/** Latest related monitoring record (by clock time), used as context in empty states. */
export function latestRelatedRecord(row: ExamineeRow, records: RecordItem[]): RecordItem | null {
  const related = records.filter(item => item.examineeId === row.id)
  if (related.length === 0) return null
  return [...related].sort((a, b) => offsetFromClock(a.time) - offsetFromClock(b.time))[related.length - 1]
}
