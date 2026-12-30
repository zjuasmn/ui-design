import React from 'react'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Paperclip,
  PlayCircle,
  UserCheck,
  UserRound,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import { ALERTS, LOGIN_REQUESTS, ROOMS, type RecordItem } from '@/lib/data'
import { Avatar, Badge, Banner, Button, Modal } from '@/components/ui'
import { DetailList } from './DetailList'
import { getRecordKindMeta, getRecordStatusMeta } from './recordMeta'

export function RecordDetailModal({ record, onClose }: { record: RecordItem | null; onClose: () => void }) {
  const { examinees, navigate, resolveQueue } = useApp()
  if (!record) return null

  const kind = getRecordKindMeta(record.kind)
  const status = getRecordStatusMeta(record)
  const examinee = record.examineeId ? examinees.find(item => item.id === record.examineeId) : undefined
  const room = record.roomId ? ROOMS.find(item => item.id === record.roomId) : undefined
  const location = room ? `${room.name}${examinee?.seat ? ` · 座位 #${examinee.seat}` : ''}` : '全场'
  const isLogin = record.kind === 'login'
  const isPending = !record.handled
  const canMarkHandled = isPending && !isLogin && !!record.queueId

  const loginRequest = isLogin && record.examineeId
    ? LOGIN_REQUESTS.find(item => item.examineeId === record.examineeId)
    : undefined
  const alertItem = record.kind === 'alert' && record.examineeId
    ? ALERTS.find(item => item.examineeId === record.examineeId)
    : undefined

  const detailLines: string[] = []
  if (loginRequest) {
    detailLines.push(
      `人脸相似度 ${loginRequest.faceScore}%`,
      `照片质量：${loginRequest.photoQuality}`,
      `第二机位：${loginRequest.secondCamera ? '已上传' : '未上传'}`,
      `环境视频：${loginRequest.envVideo ? '已上传' : '未上传'}`,
    )
  }
  if (alertItem) detailLines.push(alertItem.evidence)

  let evidenceHeadline = '无关联附件'
  let evidenceText = '本条动态没有关联的证据附件。'
  if (isLogin) {
    evidenceHeadline = loginRequest ? '人脸抓拍与第二机位截图（原型占位）' : '证件照片（原型占位）'
    evidenceText = loginRequest
      ? '人脸抓拍、证件照片与第二机位画面为原型占位，不提供真实查看。'
      : '该登录记录未保留人脸比对明细；相关凭证为原型占位，不提供真实查看。'
  } else if (record.kind === 'alert') {
    evidenceHeadline = '告警日志与截图（原型占位）'
    evidenceText = '进程日志、告警截图等证据文件为原型占位，不提供真实下载。'
  } else if (record.kind === 'call') {
    evidenceHeadline = '语音呼叫记录（原型占位）'
    evidenceText = '呼叫未录音；语音记录与第二机位画面为原型占位。'
  }

  const go = (to: string) => {
    onClose()
    navigate(to)
  }

  const handleResolve = () => {
    if (record.queueId) resolveQueue(record.queueId)
  }

  const footer = isPending && isLogin ? (
    <>
      <Button variant="secondary" onClick={onClose}>关闭</Button>
      <Button
        variant="primary"
        iconRight={ArrowRight}
        onClick={() => go(record.examineeId ? `/invigilation?seat=${record.examineeId}` : '/invigilation')}
      >
        去实时监考审核
      </Button>
    </>
  ) : canMarkHandled ? (
    <>
      <Button variant="secondary" onClick={onClose}>关闭</Button>
      <Button variant="primary" icon={Check} onClick={handleResolve}>标记已处理</Button>
    </>
  ) : (
    <Button variant="secondary" onClick={onClose}>关闭</Button>
  )

  return (
    <Modal
      open
      onClose={onClose}
      title={record.title}
      description={`${kind.label} · 今天 ${record.time} · ${location}`}
      size="md"
      footer={footer}
    >
      <div data-autofocus tabIndex={-1} className="space-y-4 outline-none">
        {isPending && isLogin ? (
          <Banner tone="info" icon={UserCheck} title="登录申请需在实时监考中审核">
            登录申请不能仅标记为已处理；请前往实时监考，通过或拒绝该申请。审核结果会同步到监考动态。
          </Banner>
        ) : null}
        {isPending && record.kind === 'alert' ? (
          <Banner tone="warning" icon={CircleAlert} title="报警尚未处理">
            请先核实证据与考生现场情况；处理完成后可标记为已处理，并在列表与导出记录中留痕。
          </Banner>
        ) : null}
        {record.handled && isLogin ? (
          <Banner tone="neutral" icon={CheckCircle2} title="登录申请已处理">
            该登录申请已审核，审核结果已计入本场监考动态。
          </Banner>
        ) : null}

        <DetailList
          columns={2}
          items={[
            { label: '类型', value: <Badge tone={kind.tone} icon={kind.icon}>{kind.label}</Badge> },
            { label: '处理状态', value: <Badge tone={status.tone} icon={status.icon}>{status.label}</Badge> },
            { label: '时间', value: <span className="num">今天 {record.time}</span> },
            { label: '位置', value: location },
            {
              label: '考生',
              value: examinee ? (
                <span className="inline-flex flex-wrap items-center gap-2">
                  <Avatar name={examinee.name} size="sm" />
                  <span>{examinee.name}</span>
                  <span className="text-[11px] font-normal text-ink-3">考号 {examinee.username}</span>
                </span>
              ) : '—',
            },
            { label: '记录编号', value: <span className="mono text-xs text-ink-2">{record.id}</span> },
          ]}
        />

        <section>
          <h3 className="text-xs font-semibold text-ink">详细描述</h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{record.description}</p>
          {detailLines.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {detailLines.map(line => (
                <li key={line} className="rounded-lg border border-line bg-surface-2 px-2 py-1 text-[11px] text-ink-2">
                  {line}
                </li>
              ))}
            </ul>
          ) : null}
          {loginRequest?.note ? (
            <p className="mt-2 text-xs leading-relaxed text-ink-2">审核提示：{loginRequest.note}</p>
          ) : null}
        </section>

        <section>
          <h3 className="text-xs font-semibold text-ink">证据与附件</h3>
          <div className="mt-1.5 flex items-start gap-3 rounded-xl border border-dashed border-line bg-surface-2 p-3.5">
            <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-surface-3 text-ink-2">
              <Paperclip size={15} />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-medium text-ink">{evidenceHeadline}</div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-2">{evidenceText}</p>
            </div>
          </div>
        </section>

        {examinee ? (
          <section className="rounded-xl border border-line bg-surface-2 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-ink">相关入口</div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-ink-2">
                  在实时监考中定位 {examinee.name}
                  {room ? `（${room.name}${examinee.seat ? ` · 座位 #${examinee.seat}` : ''}）` : ''}，或查看其录像回放。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" icon={UserRound} onClick={() => go(`/invigilation?seat=${examinee.id}`)}>
                  查看考生
                </Button>
                <Button variant="secondary" size="sm" icon={PlayCircle} onClick={() => go(`/replay/${examinee.id}`)}>
                  查看录像
                </Button>
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </Modal>
  )
}
