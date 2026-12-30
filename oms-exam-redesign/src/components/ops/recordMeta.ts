import {
  CheckCircle2,
  CircleAlert,
  FileCheck2,
  LogIn,
  PhoneCall,
  Settings2,
  ShieldAlert,
  UserCheck,
  UserCog,
  WifiOff,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Tone } from '@/components/ui'
import { RECORD_KIND_META, type RecordItem } from '@/lib/data'

export const RECORD_KIND_ORDER: RecordItem['kind'][] = ['login', 'alert', 'call', 'system', 'manage', 'offline', 'end']

export const RECORD_KIND_ICON: Record<RecordItem['kind'], LucideIcon> = {
  login: LogIn,
  alert: ShieldAlert,
  call: PhoneCall,
  system: Settings2,
  manage: UserCog,
  offline: WifiOff,
  end: FileCheck2,
}

export interface RecordKindMeta {
  label: string
  tone: Tone
  icon: LucideIcon
}

export function getRecordKindMeta(kind: RecordItem['kind']): RecordKindMeta {
  const meta = RECORD_KIND_META[kind]
  return { label: meta.label, tone: meta.tone, icon: RECORD_KIND_ICON[kind] }
}

export function getRecordStatusMeta(record: RecordItem): RecordKindMeta {
  if (record.handled) return { label: '已处理', tone: 'neutral', icon: CheckCircle2 }
  if (record.kind === 'login') return { label: '待审核', tone: 'info', icon: UserCheck }
  if (record.kind === 'alert') return { label: '未处理', tone: 'danger', icon: CircleAlert }
  return { label: '未处理', tone: 'warning', icon: CircleAlert }
}
