import React, { useState } from 'react'
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock3,
  Download,
  Info,
  Landmark,
  ReceiptText,
  TicketPercent,
  Users,
  Wallet,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import { BILL_ACCOUNT, BILL_ITEMS, formatCount } from '@/lib/data'
import {
  Badge,
  Banner,
  Button,
  Modal,
  PageHeader,
  cn,
} from '@/components/ui'
import { DetailList } from '@/components/ops/DetailList'
import { OpsStatCard } from '@/components/ops/OpsStatCard'
import { formatCny } from '@/components/ops/format'

const BILL_ROWS = BILL_ITEMS.map(item => {
  const billable = Math.max(0, item.count - item.deducted)
  return {
    ...item,
    billable,
    originalTotal: item.count * item.unitPrice,
    deductedTotal: item.deducted * item.unitPrice,
    subtotal: billable * item.unitPrice,
  }
})

const ORIGINAL_TOTAL = BILL_ROWS.reduce((sum, row) => sum + row.originalTotal, 0)
const DEDUCTED_TOTAL = BILL_ROWS.reduce((sum, row) => sum + row.deductedTotal, 0)
const PAYABLE_TOTAL = BILL_ROWS.reduce((sum, row) => sum + row.subtotal, 0)

const SERVICE_ROW = BILL_ROWS.find(row => row.name === '监考服务') ?? BILL_ROWS[0]
const STORAGE_ROW = BILL_ROWS.find(row => row.name === '录像存储') ?? BILL_ROWS[1] ?? BILL_ROWS[0]

const EXAMINEE_COUNT = SERVICE_ROW?.count ?? 0
const DEDUCTED_COUNT = SERVICE_ROW?.deducted ?? 0
const BILLED_COUNT = SERVICE_ROW?.billable ?? 0
const SERVICE_PRICE = SERVICE_ROW?.unitPrice ?? 0
const STORAGE_COUNT = STORAGE_ROW?.count ?? 0
const STORAGE_UNIT = STORAGE_ROW?.unit ?? '人·场'
const STORAGE_PRICE = STORAGE_ROW?.unitPrice ?? 0

const BILL_ITEM_NOTES: Record<string, string> = {
  监考服务: '按参考考生人数计费',
  录像存储: '按产生录像的考生计费',
}

const PAYMENT_RECORDS = [
  {
    id: 'resource-pack',
    title: '资源包抵扣',
    method: '资源包抵扣',
    detail: `监考服务资源包 · 抵扣 ${DEDUCTED_COUNT} 人`,
    amount: DEDUCTED_TOTAL,
    at: BILL_ACCOUNT.updatedAt,
  },
  {
    id: 'balance',
    title: '账户余额支付',
    method: '账户余额',
    detail: BILL_ACCOUNT.name,
    amount: PAYABLE_TOTAL,
    at: BILL_ACCOUNT.updatedAt,
  },
]

export default function BillsPage() {
  const { stage, pushToast } = useApp()
  const [helpOpen, setHelpOpen] = useState(false)

  const stageLabel = stage === 'ended' ? '已出账' : stage === 'live' ? '计算中' : '预估'
  const stageBadgeTone = stage === 'ended' ? 'success' : stage === 'live' ? 'info' : 'warning'
  const paymentHint = stage === 'ended' ? '由单位账户余额支付' : '出账后由单位账户余额支付'

  const handleExport = () => {
    if (stage === 'ended') {
      pushToast({
        title: '账单导出为原型占位',
        description: '正式版本将生成包含计费明细与支付记录的 PDF 账单；原型不产生真实文件。',
        tone: 'default',
      })
      return
    }
    pushToast({
      title: '账单尚未出账',
      description: '当前金额为预估，正式版本将在考试结束出账后提供账单导出；可先查看费用说明。',
      tone: 'default',
      actionLabel: '费用说明',
      onAction: () => setHelpOpen(true),
    })
  }

  return (
    <div className="page-wrap">
      <PageHeader
        eyebrow="记录与收尾"
        title="账单"
        description="查看本场考试的计费项、资源包抵扣与支付记录。"
        actions={(
          <>
            <Button variant="secondary" icon={Info} onClick={() => setHelpOpen(true)}>费用说明</Button>
            <Button variant="primary" icon={Download} onClick={handleExport}>导出账单</Button>
          </>
        )}
      />

      <div className="mb-4">
        {stage === 'prep' ? (
          <Banner tone="warning" icon={Calculator} title="尚未产生费用，以下为预估">
            以下金额按当前 {EXAMINEE_COUNT} 名考生与预计录像存储用量预估，最终以考试结束出账结果为准。
          </Banner>
        ) : stage === 'live' ? (
          <Banner tone="info" icon={Clock3} title="费用计算中，考试结束后出账">
            当前展示为实时估算；考试结束后将按最终参考人数与录像存储用量出账，结算完成后更新账单与支付记录。
          </Banner>
        ) : (
          <Banner tone="success" icon={CheckCircle2} title={`已出账 · 更新时间 ${BILL_ACCOUNT.updatedAt}`}>
            以下为最终结算金额，资源包抵扣与账户余额支付记录已同步。
          </Banner>
        )}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <OpsStatCard
          label="本次费用合计"
          value={formatCny(ORIGINAL_TOTAL)}
          hint={`原价合计（用量 × 单价）；抵扣后应付 ${formatCny(PAYABLE_TOTAL)}`}
          icon={ReceiptText}
          tone="neutral"
        />
        <OpsStatCard
          label="资源包抵扣"
          value={formatCny(DEDUCTED_TOTAL)}
          hint={`抵扣 ${DEDUCTED_COUNT} 人 × ${formatCny(SERVICE_PRICE)}，已从计费数量扣除`}
          icon={TicketPercent}
          tone="success"
        />
        <OpsStatCard
          label="实际扣款"
          value={formatCny(PAYABLE_TOTAL)}
          hint={paymentHint}
          icon={Wallet}
          tone="brand"
        />
        <OpsStatCard
          label="计费人数"
          value={formatCount(EXAMINEE_COUNT)}
          unit="人"
          hint={`资源包抵扣 ${DEDUCTED_COUNT} 人，实际计费 ${BILLED_COUNT} 人`}
          icon={Users}
          tone="info"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="card overflow-hidden xl:col-span-2" aria-labelledby="bill-items-title">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-4 pt-5">
            <div>
              <h2 id="bill-items-title" className="card-title">计费项明细</h2>
              <p className="card-desc">小计 = 计费数量 × 单价；计费数量 = 用量 − 抵扣数量。</p>
            </div>
            <Badge tone="neutral">人民币（元）</Badge>
          </div>

          <div className="hidden border-t border-line md:block">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">计费项</th>
                    <th scope="col" className="text-right">用量</th>
                    <th scope="col" className="text-right">抵扣</th>
                    <th scope="col" className="text-right">计费数量</th>
                    <th scope="col" className="text-right">单价</th>
                    <th scope="col" className="text-right">小计</th>
                  </tr>
                </thead>
                <tbody>
                  {BILL_ROWS.map(row => (
                    <tr key={row.name}>
                      <td>
                        <div className="text-[13px] font-medium text-ink">{row.name}</div>
                        <div className="mt-0.5 text-[11px] text-ink-3">{BILL_ITEM_NOTES[row.name]}</div>
                      </td>
                      <td className="num whitespace-nowrap text-right text-ink-2">{formatCount(row.count)} {row.unit}</td>
                      <td className={cn('num whitespace-nowrap text-right', row.deducted > 0 ? 'text-success' : 'text-ink-3')}>
                        {row.deducted} {row.unit}
                      </td>
                      <td className="num whitespace-nowrap text-right text-ink-2">{row.billable} {row.unit}</td>
                      <td className="num whitespace-nowrap text-right text-ink-2">
                        {formatCny(row.unitPrice)} <span className="text-ink-3">/ {row.unit}</span>
                      </td>
                      <td className="num whitespace-nowrap text-right font-medium text-ink">{formatCny(row.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-surface-2">
                    <th scope="row" colSpan={5} className="border-b-0 border-t border-line px-4 py-3 text-left text-xs font-semibold text-ink">
                      合计（优惠后）
                    </th>
                    <td className="num whitespace-nowrap border-b-0 border-t border-line px-4 py-3 text-right text-[13px] font-semibold text-ink">
                      {formatCny(PAYABLE_TOTAL)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="border-t border-line p-4 md:hidden">
            <div className="space-y-3">
              {BILL_ROWS.map(row => (
                <div key={row.name} className="rounded-xl border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-ink">{row.name}</div>
                      <div className="mt-0.5 text-[11px] text-ink-3">{BILL_ITEM_NOTES[row.name]}</div>
                    </div>
                    <div className="flex-none text-right">
                      <div className="num text-[15px] font-semibold text-ink">{formatCny(row.subtotal)}</div>
                      <div className="text-[10px] text-ink-3">小计</div>
                    </div>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-3">用量</dt>
                      <dd className="num text-ink-2">{formatCount(row.count)} {row.unit}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-3">抵扣</dt>
                      <dd className={cn('num', row.deducted > 0 ? 'text-success' : 'text-ink-2')}>{row.deducted} {row.unit}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-3">计费数量</dt>
                      <dd className="num text-ink-2">{row.billable} {row.unit}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-ink-3">单价</dt>
                      <dd className="num text-ink-2">{formatCny(row.unitPrice)} / {row.unit}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3">
              <span className="text-xs font-semibold text-ink">合计（优惠后）</span>
              <span className="num text-sm font-semibold text-ink">{formatCny(PAYABLE_TOTAL)}</span>
            </div>
          </div>

          <div className="border-t border-line px-5 py-4">
            <dl className="space-y-2 text-[13px] sm:ml-auto sm:max-w-[380px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-2">费用原价（用量 × 单价）</dt>
                <dd className="num text-ink">{formatCny(ORIGINAL_TOTAL)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-2">资源包抵扣（{DEDUCTED_COUNT} 人 × {formatCny(SERVICE_PRICE)}）</dt>
                <dd className="num text-success">-{formatCny(DEDUCTED_TOTAL)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-line pt-2 font-semibold">
                <dt className="text-ink">实际扣款</dt>
                <dd className="num text-ink">{formatCny(PAYABLE_TOTAL)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-[11px] leading-relaxed text-ink-3 sm:text-right">
              费用原价 {formatCny(ORIGINAL_TOTAL)} = 实际扣款 {formatCny(PAYABLE_TOTAL)} + 资源包抵扣 {formatCny(DEDUCTED_TOTAL)}；资源包抵扣金额已通过减少计费数量体现。
            </p>
          </div>
        </section>

        <section className="card p-5" aria-labelledby="bill-account-title">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-[11px] bg-surface-3 text-ink-2">
                <Landmark size={18} strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <h2 id="bill-account-title" className="card-title">支付账户</h2>
                <p className="card-desc">本场考试费用由以下账户结算。</p>
              </div>
            </div>
            <Badge tone={stageBadgeTone}>{stageLabel}</Badge>
          </div>
          <DetailList
            columns={1}
            className="mt-4 gap-y-3.5"
            items={[
              { label: '账户名称', value: BILL_ACCOUNT.name },
              {
                label: '账户类型',
                value: (
                  <span className="inline-flex flex-wrap items-center gap-1.5">
                    单位账户
                    <span className="mono text-[11px] font-normal text-ink-3">({BILL_ACCOUNT.type})</span>
                  </span>
                ),
              },
              {
                label: '更新时间',
                value: stage === 'ended'
                  ? <span className="num">今天 {BILL_ACCOUNT.updatedAt}</span>
                  : '出账后更新',
              },
            ]}
          />
          <p className="mt-4 rounded-xl border border-line bg-surface-2 px-3.5 py-3 text-[11px] leading-relaxed text-ink-2">
            支付方式：优先使用资源包抵扣，剩余金额从单位账户余额扣除。
          </p>
          <div
            className={cn(
              'mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[11px] leading-relaxed',
              stage === 'ended' ? 'border-success-border bg-success-soft text-success' : 'border-line bg-surface-2 text-ink-2',
            )}
          >
            {stage === 'ended' ? (
              <CheckCircle2 size={14} className="mt-0.5 flex-none" />
            ) : (
              <Clock3 size={14} className="mt-0.5 flex-none text-ink-3" />
            )}
            <span>
              {stage === 'ended'
                ? '本场费用已结清，无待支付金额。'
                : stage === 'live'
                  ? '费用计算中，出账后将自动从该账户完成结算。'
                  : '尚未产生费用，出账后将自动从该账户完成结算。'}
            </span>
          </div>
        </section>

        <section className="card overflow-hidden xl:col-span-2" aria-labelledby="bill-payments-title">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 pb-4 pt-5">
            <div>
              <h2 id="bill-payments-title" className="card-title">支付记录</h2>
              <p className="card-desc">
                {stage === 'ended' ? '出账后的资源包抵扣与账户扣款记录。' : '出账后将按以下方式结算；当前为预计支付记录。'}
              </p>
            </div>
            {stage === 'ended' ? (
              <Badge tone="neutral">{PAYMENT_RECORDS.length} 条</Badge>
            ) : (
              <Badge tone={stage === 'live' ? 'info' : 'warning'} icon={Clock3}>预计 · {PAYMENT_RECORDS.length} 条</Badge>
            )}
          </div>
          <ul className="border-t border-line">
            {PAYMENT_RECORDS.map(record => (
              <li key={record.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 last:border-b-0">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={cn(
                      'inline-flex h-9 w-9 flex-none items-center justify-center rounded-[10px]',
                      record.id === 'resource-pack' ? 'bg-success-soft text-success' : 'bg-brand-soft text-brand-ink',
                    )}
                  >
                    {record.id === 'resource-pack' ? <TicketPercent size={16} /> : <Wallet size={16} />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-ink">{record.title}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-ink-2">{record.detail}</div>
                    <div className="mt-1 text-[11px] text-ink-3">
                      {stage === 'ended' ? '时间：' : '预计出账：'}
                      <span className="num">今天 {record.at}</span> · 方式：{record.method}
                    </div>
                  </div>
                </div>
                <div className={cn('num flex-none text-[15px] font-semibold', record.id === 'resource-pack' ? 'text-success' : 'text-ink')}>
                  -{formatCny(record.amount)}
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-2 px-5 py-3.5 text-xs">
            <span className="text-ink-2">
              {stage === 'ended' ? '结算合计' : '预计结算合计'}（资源包抵扣 + 账户余额支付）
            </span>
            <span className="num font-semibold text-ink">{formatCny(ORIGINAL_TOTAL)}</span>
          </div>
        </section>

        <section className="card p-5" aria-labelledby="bill-rules-title">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="bill-rules-title" className="card-title">计费规则</h2>
              <p className="card-desc">本场考试适用的单价与抵扣规则。</p>
            </div>
            <Button variant="ghost" size="xs" iconRight={ArrowRight} onClick={() => setHelpOpen(true)}>
              费用说明
            </Button>
          </div>
          <DetailList
            columns={1}
            className="mt-4 gap-y-3.5"
            items={[
              {
                label: '监考服务',
                value: `${formatCny(SERVICE_PRICE)} / 人`,
                hint: `按参考考生人数计费 · 本场 ${formatCount(EXAMINEE_COUNT)} 人`,
              },
              {
                label: '录像存储',
                value: `${formatCny(STORAGE_PRICE)} / ${STORAGE_UNIT}`,
                hint: `按产生录像的考生计费 · 本场 ${formatCount(STORAGE_COUNT)} ${STORAGE_UNIT}`,
              },
              {
                label: '资源包抵扣',
                value: `抵扣 ${DEDUCTED_COUNT} 人（${formatCny(DEDUCTED_TOTAL)}）`,
                hint: `抵扣后监考服务计费数量 ${BILLED_COUNT} 人`,
              },
              {
                label: '出账时间',
                value: stage === 'ended' ? `已出账 · ${BILL_ACCOUNT.updatedAt}` : '考试结束后出账',
                hint: stage === 'prep' ? '当前展示为预估金额' : stage === 'live' ? '当前金额实时估算' : undefined,
              },
            ]}
          />
        </section>
      </div>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="费用说明"
        description="本场考试的计费规则、资源包抵扣方式与出账时间。"
        size="md"
        footer={<Button variant="primary" onClick={() => setHelpOpen(false)}>知道了</Button>}
      >
        <div className="space-y-4 text-[13px] leading-relaxed text-ink-2">
          <section>
            <h3 className="text-xs font-semibold text-ink">计费项与单价</h3>
            <ul className="mt-2 space-y-2">
              <li className="flex items-start justify-between gap-4 rounded-xl border border-line p-3">
                <div className="min-w-0">
                  <div className="font-medium text-ink">监考服务</div>
                  <div className="mt-0.5 text-xs">按参考考生人数计费，{formatCny(SERVICE_PRICE)} / 人。</div>
                </div>
                <div className="num flex-none text-right text-ink">
                  {formatCny(SERVICE_ROW?.originalTotal ?? 0)}
                  <div className="text-[10px] font-normal text-ink-3">{formatCount(EXAMINEE_COUNT)} 人 × {formatCny(SERVICE_PRICE)}</div>
                </div>
              </li>
              <li className="flex items-start justify-between gap-4 rounded-xl border border-line p-3">
                <div className="min-w-0">
                  <div className="font-medium text-ink">录像存储</div>
                  <div className="mt-0.5 text-xs">按产生录像的考生计费，{formatCny(STORAGE_PRICE)} / {STORAGE_UNIT}。</div>
                </div>
                <div className="num flex-none text-right text-ink">
                  {formatCny(STORAGE_ROW?.originalTotal ?? 0)}
                  <div className="text-[10px] font-normal text-ink-3">{formatCount(STORAGE_COUNT)} {STORAGE_UNIT} × {formatCny(STORAGE_PRICE)}</div>
                </div>
              </li>
            </ul>
          </section>
          <section>
            <h3 className="text-xs font-semibold text-ink">资源包抵扣</h3>
            <p className="mt-1.5">
              监考服务资源包抵扣 {DEDUCTED_COUNT} 人，按 {formatCny(SERVICE_PRICE)} / 人折抵 {formatCny(DEDUCTED_TOTAL)}；抵扣数量直接从计费数量中扣除，不产生现金扣款。
            </p>
            <p className="mt-1">
              抵扣后计费数量：监考服务 {BILLED_COUNT} 人、录像存储 {STORAGE_COUNT} {STORAGE_UNIT}。
            </p>
          </section>
          <section>
            <h3 className="text-xs font-semibold text-ink">结算金额</h3>
            <div className="mt-2 rounded-xl border border-line bg-surface-2 p-3.5">
              <div className="flex items-center justify-between gap-4">
                <span>费用原价（用量 × 单价）</span>
                <span className="num text-ink">{formatCny(ORIGINAL_TOTAL)}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-4">
                <span>资源包抵扣（{DEDUCTED_COUNT} 人 × {formatCny(SERVICE_PRICE)}）</span>
                <span className="num text-success">-{formatCny(DEDUCTED_TOTAL)}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-4 border-t border-line pt-2 font-semibold text-ink">
                <span>实际扣款</span>
                <span className="num">{formatCny(PAYABLE_TOTAL)}</span>
              </div>
            </div>
            <p className="mt-2 text-xs">
              实际扣款由 {BILL_ACCOUNT.name} 余额支付；资源包抵扣部分不产生现金扣款。
            </p>
          </section>
          <section>
            <h3 className="text-xs font-semibold text-ink">出账与支付</h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs">
              <li>准备阶段展示预估金额，不产生实际费用。</li>
              <li>考试进行中金额实时计算，按最新人数与录像存储用量估算。</li>
              <li>考试结束后出账，账单更新时间 {BILL_ACCOUNT.updatedAt}；资源包抵扣优先，剩余金额由单位账户余额支付。</li>
            </ul>
          </section>
          <p className="rounded-xl border border-dashed border-line bg-surface-2 px-3.5 py-2.5 text-[11px] leading-relaxed text-ink-3">
            原型演示：金额、账户与支付记录均为模拟数据，不产生真实扣款。
          </p>
        </div>
      </Modal>
    </div>
  )
}
