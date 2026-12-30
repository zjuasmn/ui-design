import { ClipboardList, LogIn, UserRoundSearch } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Tone } from '@/components/ui'
import { EXAM, EXPORT_TYPES, type Stage } from '@/lib/data'

export type ExportTypeDef = (typeof EXPORT_TYPES)[number]
export type ExportTypeId = ExportTypeDef['id']

const STAGE_RANK: Record<Stage, number> = { prep: 0, live: 1, ended: 2 }

export function isExportTypeAvailable(type: ExportTypeDef, stage: Stage): boolean {
  return STAGE_RANK[stage] >= STAGE_RANK[type.availableFrom as Stage]
}

export function getExportTypesForStage(stage: Stage): ExportTypeDef[] {
  return EXPORT_TYPES.filter(type => isExportTypeAvailable(type, stage))
}

export const EXPORT_TYPE_META: Record<ExportTypeId, { icon: LucideIcon; tone: Tone }> = {
  OMS_EXAM_RECORD: { icon: ClipboardList, tone: 'brand' },
  OMS_EXAM_LOGIN_RECORD: { icon: LogIn, tone: 'info' },
  OMS_EXAMINEE_RECORD: { icon: UserRoundSearch, tone: 'neutral' },
}

export function getExportTypeByName(name: string): ExportTypeDef | undefined {
  return EXPORT_TYPES.find(type => type.name === name)
}

export function getExportTypeMetaByName(name: string): { icon: LucideIcon; tone: Tone } {
  const type = getExportTypeByName(name)
  return type ? EXPORT_TYPE_META[type.id] : { icon: ClipboardList, tone: 'neutral' }
}

export function getExportStageLabel(type: ExportTypeDef): string {
  return type.availableFrom === 'ended' ? '考试结束后' : '开考后'
}

export function getExportAvailabilityLabel(type: ExportTypeDef, stage: Stage): string {
  if (isExportTypeAvailable(type, stage)) return '当前可用'
  return type.availableFrom === 'ended' ? '考试结束后可用' : '开考后可用'
}

const READY_SIZE_BY_NAME: Record<string, string> = {
  监考记录: '2.4 MB',
  登录记录: '186 KB',
  考生记录: '42 KB',
}

export function getExportReadySize(typeName: string): string {
  return READY_SIZE_BY_NAME[typeName] ?? '—'
}

const EXAM_DATE_CODE = (() => {
  const match = EXAM.dateLabel.match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/)
  if (!match) return '20261229'
  return `${match[1]}${match[2].padStart(2, '0')}${match[3].padStart(2, '0')}`
})()

export function buildExportTaskName(typeName: string, examineeName: string | undefined, time: string): string {
  const stamp = `${EXAM_DATE_CODE}${time.replace(':', '')}`
  return examineeName ? `${EXAM.name}-${typeName}-${examineeName}-${stamp}` : `${EXAM.name}-${typeName}-${stamp}`
}
