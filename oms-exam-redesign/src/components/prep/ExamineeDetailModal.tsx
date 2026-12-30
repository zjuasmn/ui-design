import React from 'react'
import { MessageSquareText, MonitorPlay } from 'lucide-react'
import { LOGIN_REQUESTS, type ExamineeRow, type Stage } from '@/lib/data'
import { Avatar, Badge, Banner, Button, KV, Modal } from '@/components/ui'
import { AttentionChips, attentionChips, seatLabelOf } from './examineeStatus'

/** 考生详情弹窗：姓名、备注、报警、登录申请与答题状态的可查看详情。 */
export function ExamineeDetailModal({
  row,
  stage,
  onClose,
  onOpenInvigilation,
}: {
  row: ExamineeRow
  stage: Stage
  onClose: () => void
  onOpenInvigilation: () => void
}) {
  const loginRequest = LOGIN_REQUESTS.find(item => item.examineeId === row.id)
  const attention = attentionChips(row)

  return (
    <Modal
      open
      onClose={onClose}
      title={`${row.name} · 考生详情`}
      description={`考号 ${row.username} · ${row.group}`}
      size="md"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>关闭</Button>
          <Button variant="primary" icon={MonitorPlay} onClick={onOpenInvigilation}>查看实时监考</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-line bg-surface-2 p-3.5">
          <Avatar name={row.name} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] font-semibold text-ink">{row.name}</span>
              <Badge tone={row.eligibility === '已禁用' ? 'danger' : 'neutral'}>{row.eligibility}</Badge>
              {row.ended && row.endedReason ? <Badge tone="neutral">已结束 · {row.endedReason}</Badge> : null}
            </div>
            <div className="mt-1 text-xs text-ink-2">{seatLabelOf(row)} · {row.group}</div>
            <div className="mt-2">
              {attention.length > 0 ? (
                <AttentionChips row={row} />
              ) : (
                <span className="text-[11px] text-ink-3">当前没有需关注的异常项</span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-line p-4 sm:grid-cols-3">
          <KV label="登录与连接">{row.loginStatus} · {row.online ? '在线' : '离线'}</KV>
          <KV label="答题状态">{row.answerState}</KV>
          <KV label="得分">{row.answerState === '未开考' ? '未开考' : `${row.score} 分`}</KV>
          <KV label="考场与座位">{seatLabelOf(row)}</KV>
          <KV label="开始时间">{row.startedAt ?? '—'}</KV>
          <KV label="结束时间">{row.endedAt ?? '—'}</KV>
          {row.endedReason ? <KV label="结束原因">{row.endedReason}</KV> : null}
          {row.clientVersion ? <KV label="客户端版本">{row.clientVersion}</KV> : null}
        </div>

        {row.warning ? (
          <Banner tone="danger" title={`${row.warning.title}（${row.warning.at}）`}>
            {row.warning.description}
          </Banner>
        ) : null}
        {row.pendingLogin && loginRequest ? (
          <Banner tone="info" title="登录申请待审核">
            人脸相似度 {loginRequest.faceScore}% · 照片质量{loginRequest.photoQuality} · 第二机位{loginRequest.secondCamera ? '已上传' : '未上传'} · 环境视频{loginRequest.envVideo ? '已上传' : '未上传'}。{loginRequest.note}
          </Banner>
        ) : null}
        {row.calling ? (
          <Banner tone="warning" title="考生呼叫监考员">
            考生通过第二机位发起语音呼叫，请及时处理。
          </Banner>
        ) : null}

        <div>
          <div className="mb-1.5 text-[11px] font-medium text-ink-3">备注</div>
          {row.note ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-border bg-amber-soft px-3.5 py-3 text-[13px] leading-relaxed text-amber-ink">
              <MessageSquareText size={15} className="mt-0.5 flex-none" />
              <span>{row.note}</span>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line bg-surface-2 px-3.5 py-3 text-xs text-ink-3">暂无备注</div>
          )}
        </div>

        <p className="text-[11px] leading-relaxed text-ink-3">
          当前阶段：{stage === 'prep' ? '准备中' : stage === 'live' ? '进行中' : '已结束'}。考生状态来自考试实时数据；本页面为只读查看，不会修改考生信息。
        </p>
      </div>
    </Modal>
  )
}
