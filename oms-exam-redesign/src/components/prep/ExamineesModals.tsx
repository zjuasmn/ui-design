import React from 'react'
import { Download, KeyRound, ShieldAlert } from 'lucide-react'
import type { Stage } from '@/lib/data'
import { Badge, Banner, Button, Modal } from '@/components/ui'

const STAGE_LABEL: Record<Stage, string> = { prep: '准备中', live: '进行中', ended: '已结束' }

/** 重置密码确认：作用域由“考场”筛选决定，明确影响人数、不可撤销与密码生成方式。 */
export function ResetPasswordModal({
  scopeLabel,
  scopeDetail,
  count,
  sampleNames,
  stage,
  onClose,
  onConfirm,
}: {
  scopeLabel: '本场全部考生' | '本考场'
  scopeDetail: string
  count: number
  sampleNames: string[]
  stage: Stage
  onClose: () => void
  onConfirm: () => void
}) {
  const title = scopeLabel === '本场全部考生' ? '重置本场全部考生密码' : '重置本考场密码'
  const stageNote = stage === 'live'
    ? '当前考试进行中：重置后考生客户端会立即要求重新登录，可能影响正在作答的考生，请务必确认确有需要。'
    : stage === 'ended'
      ? '当前考试已结束：重置仅影响后续登录或补录，不影响已归档的答题记录与录像。'
      : '建议在开考前完成重置，并通过监考员通知考生使用新密码登录。'

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      description={`作用范围：${scopeDetail}，共 ${count} 名考生。`}
      size="md"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="danger" icon={KeyRound} onClick={onConfirm}>确认重置 · 影响 {count} 人</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <Banner tone="danger" icon={ShieldAlert} title="危险操作：此操作不可撤销">
          重置会立即覆盖旧密码，旧密码随即失效且无法恢复。请确认作用范围与影响人数后再继续。
        </Banner>

        <div className="rounded-xl border border-line bg-surface-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-ink">作用范围与影响</span>
            <Badge tone="danger">{count} 人受影响</Badge>
          </div>
          <dl className="mt-3 space-y-2.5 text-xs leading-relaxed">
            <div>
              <dt className="text-ink-3">范围</dt>
              <dd className="mt-0.5 font-medium text-ink">{scopeDetail} · 共 {count} 名考生</dd>
            </div>
            {sampleNames.length > 0 ? (
              <div>
                <dt className="text-ink-3">包含考生</dt>
                <dd className="mt-0.5 text-ink-2">
                  {sampleNames.join('、')}
                  {count > sampleNames.length ? ` 等 ${count} 人` : ''}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-ink-3">作用域依据</dt>
              <dd className="mt-0.5 text-ink-2">按页面顶部的“考场”筛选计算，不受搜索、登录状态、“只看需关注”与分页影响。</dd>
            </div>
            <div>
              <dt className="text-ink-3">覆盖旧密码</dt>
              <dd className="mt-0.5 text-ink-2">原有密码立即失效，考生需使用新密码重新登录。</dd>
            </div>
            <div>
              <dt className="text-ink-3">新密码生成方式</dt>
              <dd className="mt-0.5 text-ink-2">系统为每位考生随机生成 8 位新密码，并通过站内消息与短信通知考生；原型演示不会真实生成或发送密码。</dd>
            </div>
          </dl>
        </div>

        <Banner tone={stage === 'live' ? 'warning' : 'info'} title="阶段提示">
          {stageNote}
        </Banner>
        <p className="text-[11px] leading-relaxed text-ink-3">
          重置不会修改考生的登录状态、答题进度或成绩；如需后续处理，请在实时监考中查看考生状态。
        </p>
      </div>
    </Modal>
  )
}

/** 导出考生信息确认：明确条数、范围与字段，不受分页影响。 */
export function ExportExamineesModal({
  count,
  scopeText,
  stage,
  onClose,
  onConfirm,
}: {
  count: number
  scopeText: string
  stage: Stage
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title="导出考生信息"
      description="按当前筛选范围导出考生名单；导出任务生成后可在“导出”页查看。"
      size="md"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" icon={Download} onClick={onConfirm}>开始导出（{count} 条）</Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-surface-2 p-4">
          <dl className="space-y-3 text-xs leading-relaxed">
            <div>
              <dt className="text-ink-3">导出条数</dt>
              <dd className="mt-0.5 text-[13px] font-semibold text-ink">
                {count} 条
                <span className="ml-1.5 text-[11px] font-normal text-ink-3">（按当前筛选结果，不受分页影响）</span>
              </dd>
            </div>
            <div>
              <dt className="text-ink-3">导出范围</dt>
              <dd className="mt-0.5 font-medium text-ink">{scopeText}</dd>
            </div>
            <div>
              <dt className="text-ink-3">包含字段</dt>
              <dd className="mt-0.5 text-ink-2">姓名、考号、班级、考场与座位、登录与连接状态、考试资格、关注项、答题状态与得分、备注。</dd>
            </div>
            <div>
              <dt className="text-ink-3">文件格式</dt>
              <dd className="mt-0.5 text-ink-2">Excel 工作簿（.xlsx），文件名包含考试名称与导出时间。</dd>
            </div>
          </dl>
        </div>
        <Banner tone="info" title="原型演示说明">
          确认后会立即开始导出并给出提示，但不会真实生成文件；当前阶段为{STAGE_LABEL[stage]}，导出内容以当前名单状态为准。
        </Banner>
        <p className="text-[11px] leading-relaxed text-ink-3">
          如需按考场分批导出，可先将“考场”筛选切换为指定考场后再导出；导出不会修改任何考生数据。
        </p>
      </div>
    </Modal>
  )
}
