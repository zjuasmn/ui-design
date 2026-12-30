import React, { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Moon, RotateCcw, SlidersHorizontal, Sun, X } from 'lucide-react'
import { useApp } from '@/lib/app'
import { CURRENT_USERS, STAGE_META, type Role, type Stage } from '@/lib/data'
import { getScenarioOptions, PAGE_LABELS } from '@/lib/navigation'
import { cn } from './ui'

const ROLES: { value: Role; label: string }[] = [
  { value: 'admin', label: '平台管理员' },
  { value: 'owner', label: '考试负责人' },
  { value: 'supervisor', label: '监考员' },
  { value: 'candidate', label: '考生' },
]

const STAGES: { value: Stage; label: string }[] = [
  { value: 'prep', label: '准备中' },
  { value: 'live', label: '进行中' },
  { value: 'ended', label: '已结束' },
]

export function PrototypePanel() {
  const {
    role,
    stage,
    theme,
    scenario,
    page,
    setRole,
    setStage,
    setScenario,
    setTheme,
    resetRuntime,
  } = useApp()
  const [open, setOpen] = useState(false)
  const options = getScenarioOptions(page, stage)
  const activeOption = options.find(item => item.id === scenario)
  const roleMeta = CURRENT_USERS[role]

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      {open ? (
        <div className="proto-panel" role="dialog" aria-label="原型控制面板">
          <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-3.5">
            <div>
              <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
                <SlidersHorizontal size={14} className="text-[#6fe0cf]" />
                原型控制
                <span className="rounded-full border border-white/15 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-[#a9bdb8]">仅评审可见</span>
              </div>
              <div className="mt-1 text-[11px] leading-relaxed text-[#93a8a2]">
                当前页：{PAGE_LABELS[page]} · 切换会同步到地址栏
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#9eb3ad] transition-colors hover:bg-white/10 hover:text-white" aria-label="收起原型控制">
              <X size={15} />
            </button>
          </div>

          <div className="proto-section">
            <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#9eb3ad]">
              <span>角色</span>
              <span className="text-[10px] text-[#738a84]">{roleMeta.sub}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ROLES.map(item => (
                <button
                  key={item.value}
                  type="button"
                  data-active={role === item.value}
                  className={cn('proto-option', role === item.value && '!h-8')}
                  onClick={() => setRole(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="proto-section">
            <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#9eb3ad]">
              <span>考试阶段</span>
              <span className="text-[10px] text-[#738a84]">{STAGE_META[stage].nowLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {STAGES.map(item => (
                <button
                  key={item.value}
                  type="button"
                  data-active={stage === item.value}
                  className="proto-option !h-8"
                  onClick={() => setStage(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="proto-section">
            <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-[#9eb3ad]">
              <span>当前页场景</span>
              <span className="text-[10px] text-[#738a84]">{options.length > 0 ? `${options.length} 个` : '无额外场景'}</span>
            </div>
            {options.length > 0 ? (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {options.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      data-active={scenario === item.id}
                      className="proto-option"
                      onClick={() => setScenario(item.id)}
                      title={item.hint}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                {activeOption?.hint ? <div className="mt-2 text-[10px] leading-relaxed text-[#7f9690]">{activeOption.hint}</div> : null}
              </>
            ) : (
              <div className="text-[11px] leading-relaxed text-[#7f9690]">
                {stage === 'prep' ? '准备中阶段可在总览与考场座位页查看就绪 / 待处理场景。' : stage === 'ended' ? '考试已结束，本页数据为归档状态。' : '可使用页面自身的筛选或标签查看不同状态。'}
              </div>
            )}
          </div>

          <div className="proto-section">
            <div className="mb-2 text-[11px] font-medium text-[#9eb3ad]">外观与重置</div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex rounded-[9px] border border-white/10 p-0.5">
                <button type="button" data-active={theme === 'light'} className="proto-option !h-7" onClick={() => setTheme('light')}>
                  <Sun size={12} className="mr-1" /> 浅色
                </button>
                <button type="button" data-active={theme === 'dark'} className="proto-option !h-7" onClick={() => setTheme('dark')}>
                  <Moon size={12} className="mr-1" /> 深色
                </button>
              </div>
              <button
                type="button"
                onClick={resetRuntime}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[11px] text-[#b6c9c4] transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                title="恢复未处理动态、登录申请与配置初始状态"
              >
                <RotateCcw size={12} /> 重置演示
              </button>
            </div>
            <div className="mt-3 border-t border-white/8 pt-2 text-[10px] leading-relaxed text-[#718882]">
              角色 / 阶段 / 场景 / 主题都在地址栏里，刷新后仍保持当前视图。
            </div>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        className="proto-pill"
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        aria-label={open ? '收起原型控制' : '打开原型控制'}
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#6fe0cf] text-[#0c2623]">
          <SlidersHorizontal size={13} />
        </span>
        <span>原型控制</span>
        <span className="hidden text-[11px] font-normal text-[#b6c9c4] sm:inline">
          {roleMeta.label} · {STAGE_META[stage].shortLabel}
        </span>
        {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
      </button>
    </>
  )
}
