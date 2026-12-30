import React from 'react'
import { cn } from '@/components/ui'

/* ------------------------------------------------------------------ */
/* Decorative, CSS-only feed mocks used inside VideoPlaceholder.        */
/* No external images; the parent tile provides labels & status badges. */
/* ------------------------------------------------------------------ */

type TokenTone = 'brand' | 'amber' | 'sky' | 'slate' | 'dim'

interface CodeToken {
  w: number
  tone: TokenTone
}

const TOKEN_CLASS: Record<TokenTone, string> = {
  brand: 'bg-[#5be0cb]/55',
  amber: 'bg-[#ffc46b]/45',
  sky: 'bg-[#74c8e3]/45',
  slate: 'bg-white/25',
  dim: 'bg-white/[0.13]',
}

const CODE_LINES: Array<{ indent: number; tokens: CodeToken[] }> = [
  { indent: 0, tokens: [{ w: 30, tone: 'amber' }, { w: 16, tone: 'slate' }, { w: 38, tone: 'brand' }] },
  { indent: 0, tokens: [{ w: 18, tone: 'slate' }, { w: 34, tone: 'sky' }, { w: 22, tone: 'dim' }] },
  { indent: 1, tokens: [{ w: 36, tone: 'brand' }, { w: 28, tone: 'slate' }, { w: 16, tone: 'amber' }] },
  { indent: 1, tokens: [{ w: 24, tone: 'slate' }, { w: 54, tone: 'sky' }] },
  { indent: 2, tokens: [{ w: 32, tone: 'brand' }, { w: 40, tone: 'dim' }] },
  { indent: 2, tokens: [{ w: 26, tone: 'amber' }, { w: 48, tone: 'slate' }] },
  { indent: 1, tokens: [{ w: 16, tone: 'slate' }, { w: 22, tone: 'brand' }] },
  { indent: 0, tokens: [{ w: 20, tone: 'slate' }] },
  { indent: 0, tokens: [{ w: 14, tone: 'slate' }, { w: 22, tone: 'brand' }, { w: 28, tone: 'dim' }] },
  { indent: 1, tokens: [{ w: 34, tone: 'sky' }, { w: 18, tone: 'amber' }, { w: 24, tone: 'slate' }] },
  { indent: 1, tokens: [{ w: 26, tone: 'brand' }, { w: 38, tone: 'dim' }] },
  { indent: 2, tokens: [{ w: 16, tone: 'slate' }, { w: 30, tone: 'sky' }] },
  { indent: 1, tokens: [{ w: 12, tone: 'slate' }] },
  { indent: 0, tokens: [{ w: 18, tone: 'slate' }] },
]

export function DesktopFeed({
  variant = 'tile',
  name,
  clock,
}: {
  variant?: 'tile' | 'large'
  name?: string
  clock?: string
}) {
  const large = variant === 'large'
  const scale = large ? 2.5 : 0.95
  const indentUnit = large ? 16 : 8
  const codeLines = large ? CODE_LINES : CODE_LINES.slice(0, 6)

  return (
    <div aria-hidden="true" className="relative h-full w-full overflow-hidden bg-[#071210]">
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_-10%,rgba(80,210,192,0.15),transparent_58%),linear-gradient(160deg,#0a1715_0%,#071110_60%,#0c1c19_100%)]" />
      <div className="video-grid-overlay absolute inset-0 opacity-50" />

      {/* desktop client window */}
      <div
        className={cn(
          'absolute flex flex-col overflow-hidden border border-white/10 bg-[#0b1816] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.8)]',
          large ? 'inset-[6%] rounded-[14px]' : 'inset-x-[7%] bottom-[19%] top-[15%] rounded-[10px]',
        )}
      >
        {/* window title bar */}
        <div className={cn('flex flex-none items-center gap-1.5 border-b border-white/[0.07] bg-white/[0.045]', large ? 'px-3.5 py-2.5' : 'px-2.5 py-1.5')}>
          <span className="flex flex-none items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff7a6d]/80" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#ffc46b]/80" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#5be0cb]/80" />
          </span>
          <span className={cn('ml-1 truncate font-medium tracking-[0.01em] text-white/60', large ? 'text-[11px]' : 'text-[8px]')}>
            OMS 考试客户端 · 答题界面
          </span>
          <span
            className={cn(
              'ml-auto flex flex-none items-center gap-1 rounded-full border border-[#5be0cb]/25 bg-[#5be0cb]/10 font-medium text-[#8fe9dc]',
              large ? 'px-2 py-0.5 text-[10px]' : 'px-1.5 py-[1px] text-[7px]',
            )}
          >
            <span className="h-1 w-1 rounded-full bg-[#5be0cb]" />
            答题中
          </span>
        </div>

        <div className="flex min-h-0 flex-1">
          {/* question list */}
          <div
            className={cn(
              'flex-none flex-col gap-1.5 border-r border-white/[0.07] bg-black/20',
              large ? 'hidden w-[22%] p-2.5 sm:flex' : 'flex w-[20%] items-center p-1.5 pt-2',
            )}
          >
            {large ? (
              <>
                <div className="mb-0.5 text-[9px] font-medium tracking-[0.12em] text-white/35">题目列表</div>
                {[1, 2, 3, 4, 5, 6].map(n => (
                  <div
                    key={n}
                    className={cn(
                      'flex items-center justify-between rounded-md px-2 py-1.5 text-[10px]',
                      n === 2 ? 'bg-[#5be0cb]/15 text-[#9ff1e5]' : 'text-white/40',
                    )}
                  >
                    <span>第 {n} 题</span>
                    <span className={cn('h-1 w-1 rounded-full', n === 1 ? 'bg-[#5be0cb]' : n === 2 ? 'bg-[#ffc46b]' : 'bg-white/20')} />
                  </div>
                ))}
              </>
            ) : (
              [1, 2, 3, 4, 5].map(n => (
                <span
                  key={n}
                  className={cn(
                    'flex h-4 w-4 items-center justify-center rounded-[4px] text-[7px] font-semibold',
                    n === 2 ? 'bg-[#5be0cb]/20 text-[#9ff1e5]' : 'bg-white/[0.06] text-white/35',
                  )}
                >
                  {n}
                </span>
              ))
            )}
          </div>

          {/* code editor */}
          <div className={cn('flex min-w-0 flex-1 flex-col overflow-hidden', large ? 'gap-2 p-3.5' : 'gap-1 p-2')}>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'flex-none rounded-[5px] bg-[#5be0cb]/15 font-semibold text-[#9ff1e5]',
                  large ? 'px-1.5 py-0.5 text-[10px]' : 'px-1 py-[1px] text-[6.5px]',
                )}
              >
                第二题
              </span>
              <span className={cn('truncate font-medium text-white/70', large ? 'text-[12px]' : 'text-[8px]')}>最短路径计数</span>
              <span className={cn('ml-auto flex-none text-white/35', large ? 'text-[10px]' : 'text-[7px]')}>
                {large ? '已用时 01:08:32' : '01:08:32'}
              </span>
            </div>
            <div className="h-px w-full flex-none bg-white/[0.06]" />

            <div className={cn('flex min-h-0 flex-1 flex-col justify-start overflow-hidden', large ? 'gap-[8px] pt-0.5' : 'gap-[5px]')}>
              {codeLines.map((line, index) => (
                <div key={index} className={cn('flex flex-none items-center gap-2', large && index >= 4 && 'hidden sm:flex')}>
                  <span className={cn('flex-none text-right font-mono text-white/25', large ? 'w-5 text-[10px]' : 'w-4 text-[7px]')}>
                    {index + 1}
                  </span>
                  <span className="flex items-center gap-1" style={{ paddingLeft: line.indent * indentUnit }}>
                    {line.tokens.map((token, tokenIndex) => (
                      <span
                        key={tokenIndex}
                        className={cn('block flex-none rounded-[2px]', large ? 'h-[7px]' : 'h-[4px]', TOKEN_CLASS[token.tone])}
                        style={{ width: Math.round(token.w * scale) }}
                      />
                    ))}
                  </span>
                </div>
              ))}
              <div className={cn('flex flex-none items-center gap-2', large && 'hidden sm:flex')}>
                <span className={cn('flex-none text-right font-mono text-white/25', large ? 'w-5 text-[10px]' : 'w-4 text-[7px]')}>
                  {codeLines.length + 1}
                </span>
                <span className={cn('inline-block animate-pulse bg-[#8fe9dc]', large ? 'h-[13px] w-[2px]' : 'h-[9px] w-[2px]')} />
              </div>
            </div>

            {large ? (
              <div className="hidden flex-none items-center justify-between gap-2 border-t border-white/[0.06] pt-1.5 text-[10px] text-white/40 sm:flex">
                <span className="truncate">{name ? `${name} · 答题中` : '自动保存已开启'}</span>
                <span className="flex flex-none items-center gap-1 text-[#7fe6d6]">
                  <span className="h-1 w-1 rounded-full bg-[#5be0cb]" />
                  已自动保存{clock ? ` ${clock}` : ''}
                </span>
              </div>
            ) : null}
          </div>

          {/* right status panel (large only) */}
          {large ? (
            <div className="hidden w-[24%] flex-none flex-col gap-2 border-l border-white/[0.07] bg-black/15 p-3 xl:flex">
              <div className="text-[9px] font-medium tracking-[0.12em] text-white/35">作答进度</div>
              <div className="flex items-baseline gap-1">
                <span className="text-[20px] font-semibold leading-none text-[#e4f4f0]">4</span>
                <span className="text-[10px] text-white/40">/ 6 题</span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[66%] rounded-full bg-[#5be0cb]/70" />
              </div>
              <div className="mt-1 space-y-2 border-t border-white/[0.06] pt-2">
                <div>
                  <div className="text-[9px] text-white/35">剩余时间</div>
                  <div className="mono mt-0.5 text-[12px] font-medium text-[#e4f4f0]">02:41:32</div>
                </div>
                <div>
                  <div className="text-[9px] text-white/35">自动保存</div>
                  <div className="mt-0.5 text-[10px] text-[#8fe9dc]">已保存 · 刚刚</div>
                </div>
              </div>
              <div className="mt-auto rounded-lg border border-white/[0.07] bg-white/[0.03] p-2">
                <div className="text-[9px] text-white/35">监考状态</div>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-[#8fe9dc]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#5be0cb]" />
                  画面采集中
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/45 to-transparent" />
    </div>
  )
}

export function WebcamFeed({ variant = 'tile' }: { variant?: 'tile' | 'large' }) {
  const large = variant === 'large'
  return (
    <div aria-hidden="true" className="relative h-full w-full overflow-hidden bg-[#07110f]">
      {/* room wall */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_95%_at_50%_4%,#1b302c_0%,#10201d_42%,#071210_100%)]" />
      <div className="video-grid-overlay absolute inset-0 opacity-40" />
      {/* ambient lights */}
      <div className="absolute -right-[8%] top-[6%] h-[45%] w-[45%] rounded-full bg-[radial-gradient(circle,rgba(255,203,125,0.22),transparent_65%)] blur-2xl" />
      <div className="absolute left-[10%] top-[14%] h-[26%] w-[26%] rounded-full bg-[radial-gradient(circle,rgba(91,224,203,0.18),transparent_68%)] blur-2xl" />
      {/* shelf and wall details */}
      <div className="absolute left-[7%] top-[24%] h-px w-[22%] bg-white/10" />
      <div className="absolute left-[8%] top-[28%] flex items-end gap-1.5">
        <span className="h-4 w-1.5 rounded-sm bg-white/10" />
        <span className="h-5 w-1.5 rounded-sm bg-white/[0.07]" />
        <span className="h-3 w-2 rounded-sm bg-white/10" />
      </div>
      <div className={cn('absolute left-[70%] top-[18%] rounded-md border border-white/10 bg-black/20', large ? 'h-[24%] w-[16%]' : 'h-[20%] w-[13%]')} />
      <div className="absolute left-[72%] top-[36%] h-px w-[12%] bg-white/10" />

      {/* silhouette */}
      <div className="absolute inset-x-0 bottom-[3%] flex flex-col items-center justify-end">
        <div className="relative aspect-square w-[15%] rounded-full bg-[linear-gradient(180deg,#3a655d_0%,#254640_60%,#182f2b_100%)] shadow-[0_0_40px_rgba(0,0,0,0.45)]">
          <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_35%_25%,rgba(190,245,235,0.28),transparent_55%)]" />
        </div>
        <div className="relative -mt-[3%] aspect-[18/8] w-[40%] rounded-t-[999px] bg-[linear-gradient(180deg,#2c504a_0%,#17312d_55%,#0d1e1b_100%)] shadow-[0_-12px_30px_rgba(0,0,0,0.35)]">
          <span className="absolute inset-0 rounded-t-[999px] bg-[radial-gradient(circle_at_50%_0%,rgba(190,245,235,0.16),transparent_60%)]" />
        </div>
      </div>

      {/* face framing guide */}
      <div className="absolute left-1/2 top-[42%] h-[58%] w-[36%] -translate-x-1/2 -translate-y-1/2 rounded-[48%] border border-dashed border-white/[0.16]" />

      {/* viewfinder corners */}
      <div className="pointer-events-none absolute inset-[7%]">
        <span className="absolute left-0 top-0 h-3.5 w-3.5 rounded-tl border-l border-t border-[#9ccdc5]/45" />
        <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-tr border-r border-t border-[#9ccdc5]/45" />
        <span className="absolute bottom-0 left-0 h-3.5 w-3.5 rounded-bl border-b border-l border-[#9ccdc5]/45" />
        <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-br border-b border-r border-[#9ccdc5]/45" />
      </div>

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.32)_0%,transparent_26%,transparent_72%,rgba(0,0,0,0.42)_100%)]" />
    </div>
  )
}

export function PhoneFeed() {
  return (
    <div aria-hidden="true" className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#07110f]">
      <div className="absolute inset-0 bg-[radial-gradient(110%_90%_at_50%_0%,#172b27_0%,#0b1715_55%,#06100e_100%)]" />
      <div className="video-grid-overlay absolute inset-0 opacity-40" />
      {/* desk and lamp glow */}
      <div className="absolute inset-x-0 bottom-0 h-[26%] bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(0,0,0,0.25))]" />
      <div className="absolute left-[6%] top-[30%] h-[32%] w-[32%] rounded-full bg-[radial-gradient(circle,rgba(255,203,125,0.25),transparent_65%)] blur-md" />
      <div className="absolute left-[11%] top-[35%] h-[8%] w-[13%] rounded-[3px] bg-[#ffc46b]/25" />

      {/* phone frame */}
      <div className="relative aspect-[9/16] h-[72%] max-w-[72%]">
        <div className="relative h-full w-full rounded-[16px] border border-white/20 bg-[#0a1312] p-[3px] shadow-[0_20px_38px_-16px_rgba(0,0,0,0.85)]">
          <div className="relative h-full w-full overflow-hidden rounded-[13px] bg-[linear-gradient(165deg,#1d322e_0%,#10211e_48%,#0a1513_100%)]">
            {/* room inside the second camera */}
            <div className="absolute right-[6%] top-[18%] h-[24%] w-[42%] rounded-[4px] border border-white/10 bg-[linear-gradient(180deg,rgba(91,224,203,0.22),rgba(91,224,203,0.04))] shadow-[0_0_18px_rgba(91,224,203,0.15)]" />
            <div className="absolute right-[10%] top-[20%] h-[2px] w-[30%] bg-white/20" />
            <div className="absolute left-[6%] top-[30%] h-[30%] w-[30%] rounded-full bg-[radial-gradient(circle,rgba(255,203,125,0.25),transparent_65%)] blur-md" />
            <div className="absolute left-[10%] top-[34%] h-[9%] w-[14%] rounded-[3px] bg-[#ffc46b]/25" />

            {/* candidate from behind */}
            <div className="absolute bottom-[14%] left-[6%] aspect-square w-[34%] rounded-full bg-[linear-gradient(180deg,#335c55,#1a322e)]" />
            <div className="absolute bottom-0 left-[-8%] h-[22%] w-[62%] rounded-t-[999px] bg-[linear-gradient(180deg,#2a4c46,#12231f)]" />

            {/* desk edge */}
            <div className="absolute inset-x-0 bottom-[13%] h-px bg-white/15" />
            <div className="absolute bottom-[6%] left-[12%] h-[4px] w-[32%] rounded-full bg-white/10" />
            <div className="absolute bottom-[6%] right-[12%] h-[4px] w-[22%] rounded-full bg-white/10" />

            {/* phone chrome */}
            <div className="absolute left-1/2 top-1.5 h-[5px] w-[28%] -translate-x-1/2 rounded-full bg-black/70" />
            <div className="absolute right-2 top-1.5 flex items-center gap-1 text-[6px] text-white/55">
              <span className="h-1 w-1 rounded-full bg-[#5be0cb]" />
              第二机位
            </div>
            <div className="absolute bottom-1.5 left-1/2 h-[3px] w-[26%] -translate-x-1/2 rounded-full bg-white/40" />
          </div>
        </div>
        <span className="absolute -right-[2px] top-[22%] h-[10%] w-[2px] rounded-r bg-white/20" />
      </div>

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.28)_0%,transparent_24%,transparent_74%,rgba(0,0,0,0.45)_100%)]" />
    </div>
  )
}
