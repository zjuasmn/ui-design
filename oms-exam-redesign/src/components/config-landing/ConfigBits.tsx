import React from 'react'
import { ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui'
import type { ExamineeRow, MonitorConfig, Stage } from '@/lib/data'
import { getConfigCapabilityTags, getExamineeStatus } from './config-helpers'

export function ConfigTypeBadge({ isDefault }: { isDefault?: boolean }) {
  if (isDefault) {
    return (
      <Badge tone="brand" icon={ShieldCheck}>
        默认配置
      </Badge>
    )
  }
  return (
    <Badge tone="info" icon={SlidersHorizontal}>
      自定义配置
    </Badge>
  )
}

export function CapabilityTags({ config, className }: { config: MonitorConfig; className?: string }) {
  const tags = getConfigCapabilityTags(config)
  return (
    <span className={className ? `inline-flex flex-wrap items-center gap-1.5 ${className}` : 'inline-flex flex-wrap items-center gap-1.5'}>
      {tags.map(tag => (
        <Badge key={tag.label} tone={tag.tone}>
          {tag.label}
        </Badge>
      ))}
    </span>
  )
}

export function ExamineeStatusBadge({ row, stage }: { row: ExamineeRow; stage: Stage }) {
  const status = getExamineeStatus(row, stage)
  return (
    <Badge tone={status.tone} dot>
      {status.label}
    </Badge>
  )
}
