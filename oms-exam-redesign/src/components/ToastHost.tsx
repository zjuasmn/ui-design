import React from 'react'
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react'
import { useApp } from '@/lib/app'
import { cn } from './ui'

export function ToastHost() {
  const { toasts, dismissToast } = useApp()
  if (toasts.length === 0) return null
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[120] flex w-[min(460px,calc(100vw-24px))] -translate-x-1/2 flex-col gap-2 md:bottom-5" role="region" aria-live="polite" aria-label="操作反馈">
      {toasts.map(toast => {
        const tone = toast.tone || 'default'
        const Icon = tone === 'success' ? CheckCircle2 : tone === 'warning' || tone === 'danger' ? CircleAlert : Info
        const iconColor = tone === 'success' ? 'text-[#7ee0b0]' : tone === 'warning' ? 'text-[#ffc16b]' : tone === 'danger' ? 'text-[#ff9b90]' : 'text-[#8bd9cf]'
        return (
          <div
            key={toast.id}
            className="pointer-events-auto rise-in flex items-start gap-3 rounded-[13px] border border-white/12 bg-[#12201d] px-4 py-3 text-white shadow-[0_18px_44px_-12px_rgba(0,0,0,0.55)]"
          >
            <Icon size={17} className={cn('mt-0.5 flex-none', iconColor)} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold leading-snug">{toast.title}</div>
              {toast.description ? <div className="mt-0.5 text-[11px] leading-relaxed text-[#a9bbb6]">{toast.description}</div> : null}
            </div>
            {toast.actionLabel && toast.onAction ? (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.()
                  dismissToast(toast.id)
                }}
                className="flex-none rounded-lg border border-[#6fe0cf]/35 bg-[#6fe0cf]/10 px-2.5 py-1 text-[11px] font-semibold text-[#8de7da] transition-colors hover:bg-[#6fe0cf]/20"
              >
                {toast.actionLabel}
              </button>
            ) : null}
            <button type="button" aria-label="关闭提示" onClick={() => dismissToast(toast.id)} className="mt-0.5 inline-flex h-6 w-6 flex-none items-center justify-center rounded-md text-[#8da29d] transition-colors hover:bg-white/10 hover:text-white">
              <X size={13} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
