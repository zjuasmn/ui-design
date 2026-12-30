import React, { useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ChevronRight,
  Clock,
  Lock,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  UserRoundCheck,
  Users,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import { EXAM } from '@/lib/data'
import { Badge, Button, PageHeader, cn } from '@/components/ui'
import { CapabilityTags, ConfigTypeBadge } from '@/components/config-landing/ConfigBits'
import { NewConfigModal } from '@/components/config-landing/ConfigDialogs'
import { getConfigUpdatedAt, markConfigUpdated } from '@/components/config-landing/config-helpers'

export default function ConfigsPage() {
  const { configs, configUsage, examinees, role, navigate, addConfig, pushToast } = useApp()
  const [newOpen, setNewOpen] = useState(false)

  const defaultConfig = configs.find(config => config.isDefault) || configs[0]
  const namedConfigs = configs.filter(config => !config.isDefault)
  const namedTotal = namedConfigs.reduce((sum, config) => sum + (configUsage[config.id] ?? 0), 0)
  const defaultCount = defaultConfig ? (configUsage[defaultConfig.id] ?? 0) : 0
  const totalExaminees = examinees.length
  const canCreate = role === 'admin' || role === 'owner'
  const isAdmin = role === 'admin'

  const handleCreate = (name: string, templateId: string) => {
    const id = addConfig(name, templateId)
    markConfigUpdated(id, '刚刚')
    setNewOpen(false)
    pushToast({
      title: '已创建配置单',
      description: `「${name}」已创建，可继续编辑规则；添加考生需经过收费确认。`,
      tone: 'success',
    })
    navigate(`/configs/${id}`)
  }

  return (
    <div className="page-wrap pb-24">
      <PageHeader
        eyebrow="考前准备"
        title="监考配置"
        description="未单独指定的考生使用默认配置；可为不同考生组应用具名配置。配置在保存后立即对对应考生产生影响。"
        actions={(
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => setNewOpen(true)}
            disabled={!canCreate}
            title={canCreate ? '新建配置单' : '当前角色不可新建配置'}
          >
            新建配置
          </Button>
        )}
      />

      {/* Scope: default → named overrides */}
      <section className="card mb-5" aria-labelledby="config-scope-heading">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4">
          <div>
            <h2 id="config-scope-heading" className="section-heading">配置作用域</h2>
            <p className="card-desc">每名考生同一时间只适用一份配置：默认配置兜底，具名配置按考生覆盖。</p>
          </div>
          <Badge tone="neutral" icon={Users}>共 {totalExaminees} 名考生</Badge>
        </div>

        <div className="grid gap-3 p-5 lg:grid-cols-[minmax(0,280px)_28px_minmax(0,1fr)] lg:items-stretch">
          {defaultConfig ? (
            <div className="flex min-w-0 flex-col justify-between rounded-xl border border-line bg-surface-2 p-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink">{defaultConfig.name}</span>
                  <ConfigTypeBadge isDefault />
                </div>
                <div className="mt-2.5 flex items-end gap-1.5">
                  <span className="num text-[26px] font-semibold leading-none text-ink">{defaultCount}</span>
                  <span className="pb-0.5 text-xs text-ink-2">名考生适用</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-ink-2">未单独指定配置的考生自动适用，不能被删除。</p>
              </div>
              <div className="mt-3 border-t border-line pt-2.5">
                <CapabilityTags config={defaultConfig} />
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-center text-ink-3" aria-hidden="true">
            <ArrowDown size={16} className="lg:hidden" />
            <ArrowRight size={16} className="hidden lg:block" />
          </div>

          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-2">
              <span className="font-medium">具名配置 · 覆盖默认配置</span>
              <span>
                已单独指定 <span className="num font-semibold text-ink">{namedTotal}</span> 人
              </span>
            </div>
            {namedConfigs.length === 0 ? (
              <div className="flex h-[calc(100%-28px)] min-h-[92px] items-center justify-center rounded-xl border border-dashed border-line px-4 py-5 text-center text-xs leading-relaxed text-ink-2">
                还没有具名配置。新建配置并添加考生后，这些考生将不再使用默认配置。
              </div>
            ) : (
              <div className="space-y-2">
                {namedConfigs.map(config => {
                  const count = configUsage[config.id] ?? 0
                  return (
                    <button
                      key={config.id}
                      type="button"
                      onClick={() => navigate(`/configs/${config.id}`)}
                      className="group flex w-full items-center gap-3 rounded-xl border border-line bg-surface p-3 text-left transition-colors hover:border-line-strong hover:bg-surface-2"
                    >
                      <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-info-soft text-info">
                        <SlidersHorizontal size={15} strokeWidth={1.9} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[13px] font-semibold text-ink">{config.name}</span>
                          <span className="num flex-none rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-ink">{count} 人</span>
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-ink-2">{config.description}</span>
                      </span>
                      <ChevronRight size={15} className="flex-none text-ink-3 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  )
                })}
              </div>
            )}
            <p className="mt-2.5 text-[11px] leading-relaxed text-ink-3">
              被具名配置选中的 {namedTotal} 名考生不再计入默认配置；删除具名配置后，这些考生会自动回到默认配置。
            </p>
          </div>
        </div>
      </section>

      {/* Config list */}
      <section aria-labelledby="config-list-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="config-list-heading" className="section-heading">
              配置单 <span className="text-ink-3">（{configs.length}）</span>
            </h2>
            <p className="card-desc">进入详情可编辑规则并查看适用考生；规则修改需显式保存后才生效。</p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] text-ink-2">
            <Lock size={12} className="flex-none" />
            {isAdmin ? '平台管理员可删除自定义配置单' : '删除配置单仅平台管理员可操作'}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {configs.map(config => {
            const count = configUsage[config.id] ?? 0
            return (
              <article key={config.id} className="card flex flex-col p-5">
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'inline-flex h-10 w-10 flex-none items-center justify-center rounded-[12px]',
                      config.isDefault ? 'bg-brand-soft text-brand-ink' : 'bg-info-soft text-info',
                    )}
                  >
                    {config.isDefault ? <ShieldCheck size={18} strokeWidth={1.9} /> : <SlidersHorizontal size={18} strokeWidth={1.9} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{config.name}</h3>
                      <ConfigTypeBadge isDefault={config.isDefault} />
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink-2">{config.description}</p>
                  </div>
                </div>

                <div className="mt-3.5">
                  <CapabilityTags config={config} />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3 text-[11px] text-ink-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Users size={13} className="flex-none text-ink-3" />
                    <span className="num text-[12px] font-semibold text-ink">{count}</span> 人适用
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock size={13} className="flex-none text-ink-3" />
                    更新于 <span className="num">{getConfigUpdatedAt(config.id)}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <UserRoundCheck size={13} className="flex-none text-ink-3" />
                    负责人 {EXAM.owner}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-3">
                    <Lock size={11} className="flex-none" />
                    {config.isDefault
                      ? '默认配置始终保留，不可删除'
                      : isAdmin
                        ? '可在详情页删除，考生将回到默认配置'
                        : '仅平台管理员可删除'}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    iconRight={ArrowRight}
                    onClick={() => navigate(`/configs/${config.id}`)}
                    aria-label={`查看或编辑配置「${config.name}」`}
                  >
                    查看 / 编辑
                  </Button>
                </div>
              </article>
            )
          })}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-[11px] leading-relaxed text-ink-2">
          <ShieldCheck size={14} className="mt-0.5 flex-none text-ink-3" />
          <span>
            权限说明：平台管理员可新建、编辑、分配考生与删除自定义配置单；考试负责人可新建、编辑并分配考生，删除配置单需平台管理员操作。默认配置始终保留，不能删除。添加考生需完成收费确认，不会在保存规则时自动写入。
          </span>
        </div>
      </section>

      {newOpen ? (
        <NewConfigModal configs={configs} onClose={() => setNewOpen(false)} onCreate={handleCreate} />
      ) : null}
    </div>
  )
}
