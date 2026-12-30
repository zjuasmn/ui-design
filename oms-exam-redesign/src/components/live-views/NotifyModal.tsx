import React, { useEffect, useId, useState } from 'react'
import { Bell, Info, Send } from 'lucide-react'
import { useApp } from '@/lib/app'
import type { ExamineeRow } from '@/lib/data'
import { Button, cn, Field, Modal, Switch } from '@/components/ui'
import { roomNameOf } from './helpers'

const TEMPLATES = [
  { label: '请勿切换窗口', text: '请勿切换考试窗口，继续专注答题。' },
  { label: '请调整摄像头', text: '请调整摄像头角度，确保面部完整出现在画面中。' },
  { label: '请立即返回考试', text: '检测到异常行为，请立即返回考试客户端继续作答。' },
  { label: '请完成人脸复核', text: '请正对摄像头完成人脸复核，并保持光线充足。' },
]

/**
 * Shared "send notification" dialog for MonitorPage and ExamineeVideoPage.
 * Scope is always explicit: one candidate, optionally plus the whole room.
 */
export function NotifyModal({
  open,
  onClose,
  examinee,
  roomName,
  roomOnlineCount = 0,
  deliveryHint,
  timeLabel,
  onSent,
}: {
  open: boolean
  onClose: () => void
  examinee: ExamineeRow | null
  roomName?: string
  roomOnlineCount?: number
  deliveryHint?: string
  timeLabel: string
  onSent?: (payload: { text: string; broadcast: boolean; time: string }) => void
}) {
  const { pushToast } = useApp()
  const textareaId = useId()
  const switchId = useId()
  const [text, setText] = useState('')
  const [broadcast, setBroadcast] = useState(false)

  useEffect(() => {
    if (open) {
      setText('')
      setBroadcast(false)
    }
  }, [open, examinee?.id])

  if (!examinee) return null

  const roomLabel = roomName || roomNameOf(examinee.roomId)
  const trimmed = text.trim()
  const hint = deliveryHint || '通知将以客户端弹窗形式展示给考生（原型模拟）。'
  const scopeLabel = broadcast
    ? `${roomLabel} 全体在线考生（${roomOnlineCount} 人）`
    : `${examinee.name}（${roomLabel}${examinee.seat !== null ? ` ${examinee.seat} 座` : ''}）`

  const handleSend = () => {
    if (!trimmed) return
    onSent?.({ text: trimmed, broadcast, time: timeLabel })
    if (broadcast) {
      pushToast({
        title: `已通知 ${roomLabel} 全体在线考生`,
        description: `共 ${roomOnlineCount} 人 · 通知已发送（原型模拟）。`,
        tone: 'success',
      })
    } else {
      pushToast({
        title: `已向 ${examinee.name} 发送通知`,
        description: deliveryHint ? `${deliveryHint}` : '通知已发送（原型模拟）。',
        tone: 'success',
      })
    }
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={(
        <span className="flex items-center gap-2">
          <Bell size={17} className="text-brand" />
          发送通知
        </span>
      )}
      description={`通知对象：${examinee.name} · ${roomLabel}${examinee.seat !== null ? ` ${examinee.seat} 座` : ''}`}
      size="md"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" icon={Send} onClick={handleSend} disabled={!trimmed}>
            发送通知
          </Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-xs leading-relaxed text-ink-2">
          <Info size={14} className="mt-0.5 flex-none text-ink-3" />
          <span>{hint}</span>
        </div>

        <div>
          <div className="label">常用内容</div>
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES.map(template => (
              <button
                key={template.label}
                type="button"
                aria-pressed={text === template.text}
                onClick={() => setText(template.text)}
                className={cn('chip h-8', text === template.text && 'chip-active')}
              >
                {template.label}
              </button>
            ))}
          </div>
        </div>

        <Field label="通知内容" htmlFor={textareaId} hint={`${trimmed.length} / 120 字`}>
          <textarea
            id={textareaId}
            data-autofocus
            value={text}
            onChange={event => setText(event.target.value.slice(0, 120))}
            rows={3}
            maxLength={120}
            placeholder="输入要展示给考生的通知内容…"
            className="textarea"
          />
        </Field>

        <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-3">
          <Switch
            id={switchId}
            checked={broadcast}
            onChange={setBroadcast}
            label="同时通知本考场"
            description={`将同一内容发送给${roomLabel}全体在线考生；发送范围会明确记录为「${scopeLabel}」。`}
          />
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-amber-border bg-amber-soft px-3 py-2.5 text-xs leading-relaxed text-amber-ink">
          <Bell size={14} className="mt-0.5 flex-none" />
          <span>
            发送范围：<strong className="font-semibold">{scopeLabel}</strong>
            {broadcast ? '；离线考生将在重连后收到。' : ''}
          </span>
        </div>
      </div>
    </Modal>
  )
}
