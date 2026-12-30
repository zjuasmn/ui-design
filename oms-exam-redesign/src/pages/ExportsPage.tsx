import React, { useEffect, useRef, useState } from 'react'
import {
  CheckCircle2,
  CircleAlert,
  Clock3,
  Download,
  FileDown,
  Files,
  Info,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import {
  CURRENT_USERS,
  INITIAL_EXPORTS,
  STAGE_META,
  type ExportTask,
  type Stage,
} from '@/lib/data'
import {
  Badge,
  Banner,
  Button,
  EmptyState,
  PageHeader,
  ProgressBar,
} from '@/components/ui'
import { OpsStatCard } from '@/components/ops/OpsStatCard'
import { NewExportModal, type NewExportPayload } from '@/components/ops/NewExportModal'
import {
  buildExportTaskName,
  getExportReadySize,
  getExportTypeByName,
  getExportTypeMetaByName,
  isExportTypeAvailable,
} from '@/components/ops/exportMeta'

function initialTasksFor(stage: Stage, scenario: string): ExportTask[] {
  if (stage === 'prep' || scenario === 'empty') return []
  return INITIAL_EXPORTS
    .filter(task => {
      const type = getExportTypeByName(task.type)
      return !!type && isExportTypeAvailable(type, stage)
    })
    .map(task => ({ ...task }))
}

function addMinutes(time: string, minutes: number): string {
  const [hour, minute] = time.split(':').map(Number)
  const total = ((hour * 60 + minute + minutes) % (24 * 60) + 24 * 60) % (24 * 60)
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/**
 * 原型时钟：新任务的创建时间不早于已有任务，保证“最近导出时间”能反映新生成的文件。
 * （初始演示数据中的任务时间可能晚于阶段基准时间，因此这里取两者中较晚者。）
 */
function nextCreatedAt(tasks: ExportTask[], stageNow: string): string {
  const latestExisting = tasks.reduce((latest, task) => (task.createdAt > latest ? task.createdAt : latest), '')
  const baseline = latestExisting > stageNow ? latestExisting : stageNow
  return latestExisting && baseline === latestExisting ? addMinutes(latestExisting, 1) : stageNow
}

function GeneratingStatus() {
  const [value, setValue] = useState(24)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setValue(prev => (prev >= 88 ? 88 : prev + 16))
    }, 220)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <span className="inline-flex w-[104px] flex-col gap-1.5">
      <Badge tone="info" icon={Loader2} className="[&_svg]:animate-spin">生成中</Badge>
      <ProgressBar value={value} />
      <span className="text-[10px] leading-none text-ink-3">约 2 秒后完成</span>
    </span>
  )
}

function TaskStatus({ status }: { status: ExportTask['status'] }) {
  if (status === 'ready') return <Badge tone="success" icon={CheckCircle2}>可下载</Badge>
  if (status === 'failed') return <Badge tone="danger" icon={CircleAlert}>失败</Badge>
  return <GeneratingStatus />
}

export default function ExportsPage() {
  const { role, stage, scenario, examinees, pushToast } = useApp()
  const [tasks, setTasks] = useState<ExportTask[]>(() => initialTasksFor(stage, scenario))
  const [createOpen, setCreateOpen] = useState(false)
  const timersRef = useRef<Record<string, number>>({})
  const idSeqRef = useRef(1)

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      Object.values(timers).forEach(handle => window.clearTimeout(handle))
      timersRef.current = {}
    }
  }, [])

  const nowTime = STAGE_META[stage].nowTime
  const operatorName = role === 'admin' ? CURRENT_USERS.admin.label : CURRENT_USERS[role]?.name ?? '平台管理员'

  const scheduleReady = (task: ExportTask) => {
    if (timersRef.current[task.id]) window.clearTimeout(timersRef.current[task.id])
    timersRef.current[task.id] = window.setTimeout(() => {
      delete timersRef.current[task.id]
      setTasks(prev => prev.map(item => (
        item.id === task.id
          ? { ...item, status: 'ready', size: getExportReadySize(item.type) }
          : item
      )))
      pushToast({
        title: '导出文件已生成',
        description: `「${task.name}」现在可以下载。`,
        tone: 'success',
      })
    }, 2000)
  }

  const handleCreate = (payload: NewExportPayload) => {
    const createdAt = nextCreatedAt(tasks, nowTime)
    const name = buildExportTaskName(payload.type.name, payload.examinee?.name, createdAt)
    const task: ExportTask = {
      id: `exp-new-${Date.now()}-${idSeqRef.current++}`,
      name,
      type: payload.type.name,
      createdAt,
      status: 'generating',
      operator: operatorName,
    }
    setTasks(prev => [task, ...prev])
    setCreateOpen(false)
    scheduleReady(task)
    pushToast({
      title: '已创建导出任务',
      description: `「${name}」正在生成，约 2 秒后可下载。`,
      tone: 'default',
    })
  }

  const handleRerun = (task: ExportTask) => {
    const next: ExportTask = {
      ...task,
      status: 'generating',
      size: undefined,
    }
    setTasks(prev => prev.map(item => (item.id === task.id ? next : item)))
    scheduleReady(next)
    pushToast({
      title: '已重新开始生成',
      description: `「${task.name}」约 2 秒后可再次下载。`,
      tone: 'default',
    })
  }

  const handleDownload = (task: ExportTask) => {
    pushToast({
      title: '下载为原型占位',
      description: `「${task.name}」${task.size ? `（${task.size}）` : ''}将在正式版本中提供下载；原型不产生真实文件。`,
      tone: 'default',
    })
  }

  const readyTasks = tasks.filter(task => task.status === 'ready')
  const generatingCount = tasks.filter(task => task.status === 'generating').length
  const failedCount = tasks.filter(task => task.status === 'failed').length
  const latestReady = readyTasks.reduce((latest, task) => (task.createdAt > latest ? task.createdAt : latest), '')

  const renderRowActions = (task: ExportTask, size: 'xs' | 'sm') => (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {task.status === 'ready' ? (
        <>
          <Button
            variant="secondary"
            size={size}
            icon={Download}
            onClick={() => handleDownload(task)}
            aria-label={`下载 ${task.name}`}
          >
            下载
          </Button>
          <Button
            variant="ghost"
            size={size}
            icon={RefreshCw}
            onClick={() => handleRerun(task)}
            aria-label={`重新导出 ${task.name}`}
          >
            重新导出
          </Button>
        </>
      ) : task.status === 'failed' ? (
        <Button
          variant="secondary"
          size={size}
          icon={RefreshCw}
          onClick={() => handleRerun(task)}
          aria-label={`重新导出 ${task.name}`}
        >
          重新导出
        </Button>
      ) : (
        <Button
          variant="secondary"
          size={size}
          icon={Download}
          disabled
          title="文件生成中，约 2 秒后可下载"
          aria-label={`下载 ${task.name}（生成中）`}
        >
          下载
        </Button>
      )}
    </div>
  )

  let emptyTitle = '还没有导出任务'
  let emptyDesc = '创建任务后，文件会在这里生成并可下载；生成约需 2 秒（原型演示）。'
  let emptyAction: React.ReactNode = (
    <Button variant="primary" icon={Plus} onClick={() => setCreateOpen(true)}>新建导出</Button>
  )
  if (stage === 'prep') {
    emptyTitle = '考试尚未开始，暂无可导出数据'
    emptyDesc = '开考后可导出登录记录与考生记录；监考记录将在考试结束后开放。'
    emptyAction = (
      <Button variant="primary" icon={Plus} disabled title="开考后可导出">新建导出</Button>
    )
  } else if (stage === 'ended') {
    emptyDesc = '监考记录、登录记录与考生记录均可导出；创建任务后约 2 秒生成文件（原型演示）。'
  } else {
    emptyDesc = '当前可导出登录记录与考生记录；监考记录将在考试结束后开放。创建任务后约 2 秒生成文件（原型演示）。'
  }

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="记录与收尾"
        title="导出"
        description="导出本场考试的监考记录、登录记录与考生记录；文件生成后可在此下载。"
        actions={(
          <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:items-end">
            <Button
              variant="primary"
              icon={Plus}
              onClick={() => setCreateOpen(true)}
              disabled={stage === 'prep'}
              title={stage === 'prep' ? '开考后可导出' : '新建导出任务'}
              aria-describedby={stage === 'prep' ? 'exports-prep-hint' : undefined}
            >
              新建导出
            </Button>
            {stage === 'prep' ? (
              <span id="exports-prep-hint" className="text-[11px] leading-relaxed text-ink-3">开考后可导出</span>
            ) : null}
          </div>
        )}
      />

      <div className="mb-4">
        {stage === 'prep' ? (
          <Banner tone="warning" icon={Lock} title="考试尚未开始，暂无可导出数据">
            开考后可导出登录记录与考生记录；监考记录将在考试结束后开放。
          </Banner>
        ) : stage === 'live' ? (
          <Banner tone="info" icon={Info} title="考试进行中，可导出登录记录与考生记录">
            监考记录（本场全部监考动态与处置结果）将在考试结束后开放导出；已生成的文件可随时下载。
          </Banner>
        ) : (
          <Banner tone="neutral" icon={CheckCircle2} title="考试已结束，三类记录均可导出">
            监考记录、登录记录与考生记录均可导出；已生成的导出文件显示在下方任务列表中。
          </Banner>
        )}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <OpsStatCard
          label="任务总数"
          value={tasks.length}
          unit="项"
          hint={stage === 'prep' ? '开考后可创建导出任务' : tasks.length > 0 ? '含生成中与已完成任务' : '尚未创建导出任务'}
          icon={Files}
          tone="neutral"
        />
        <OpsStatCard
          label="生成中"
          value={generatingCount}
          unit="项"
          hint={generatingCount > 0 ? '约 2 秒后自动完成（原型演示）' : '当前没有生成中的任务'}
          icon={Loader2}
          tone={generatingCount > 0 ? 'info' : 'neutral'}
        />
        <OpsStatCard
          label="已完成"
          value={readyTasks.length}
          unit="项"
          hint={failedCount > 0 ? `另有 ${failedCount} 项失败，可重新导出` : readyTasks.length > 0 ? '生成完成，可下载' : '生成完成后可下载'}
          icon={CheckCircle2}
          tone={readyTasks.length > 0 ? 'success' : 'neutral'}
        />
        <OpsStatCard
          label="最近导出时间"
          value={latestReady || '—'}
          hint={latestReady ? '最近完成的可下载文件' : '尚无已完成的导出'}
          icon={Clock3}
          tone="neutral"
        />
      </div>

      <section className="card overflow-hidden" aria-labelledby="exports-list-title">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-4 pt-5">
          <div>
            <h2 id="exports-list-title" className="card-title">导出任务</h2>
            <p className="card-desc">生成中的任务约 2 秒后自动完成；下载与重新导出均为原型演示，不产生真实文件。</p>
          </div>
          <Badge tone="neutral">共 {tasks.length} 项</Badge>
        </div>

        {tasks.length === 0 ? (
          <div className="border-t border-line p-5">
            <EmptyState
              icon={FileDown}
              title={emptyTitle}
              description={emptyDesc}
              action={emptyAction}
            />
          </div>
        ) : (
          <>
            <div className="table-wrap hidden border-t border-line lg:block">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">名称</th>
                    <th scope="col" className="w-[112px]">类型</th>
                    <th scope="col" className="w-[112px]">创建时间</th>
                    <th scope="col" className="w-[132px]">状态</th>
                    <th scope="col" className="w-[92px]">大小</th>
                    <th scope="col" className="w-[228px] text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map(task => {
                    const meta = getExportTypeMetaByName(task.type)
                    return (
                      <tr key={task.id}>
                        <td>
                          <div className="max-w-[360px] break-words text-[13px] font-medium leading-relaxed text-ink" title={task.name}>
                            {task.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-ink-3">操作人：{task.operator}</div>
                        </td>
                        <td>
                          <Badge tone={meta.tone} icon={meta.icon}>{task.type}</Badge>
                        </td>
                        <td className="num whitespace-nowrap text-xs text-ink-2">今天 {task.createdAt}</td>
                        <td><TaskStatus status={task.status} /></td>
                        <td className="num whitespace-nowrap text-xs text-ink-2">{task.size || '—'}</td>
                        <td>{renderRowActions(task, 'xs')}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="border-t border-line p-4 lg:hidden">
              <ul className="space-y-2.5">
                {tasks.map(task => {
                  const meta = getExportTypeMetaByName(task.type)
                  return (
                    <li key={task.id} className="rounded-xl border border-line bg-surface p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <Badge tone={meta.tone} icon={meta.icon}>{task.type}</Badge>
                        <TaskStatus status={task.status} />
                      </div>
                      <div className="mt-2 break-words text-[13px] font-semibold leading-relaxed text-ink">{task.name}</div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-3">
                        <span className="num">今天 {task.createdAt}</span>
                        <span className="num">{task.size || '大小待生成'}</span>
                        <span>操作人：{task.operator}</span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-end border-t border-line pt-3">
                        {renderRowActions(task, 'sm')}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          </>
        )}
      </section>

      {createOpen ? (
        <NewExportModal
          stage={stage}
          examinees={examinees}
          onClose={() => setCreateOpen(false)}
          onSubmit={handleCreate}
        />
      ) : null}
    </div>
  )
}
