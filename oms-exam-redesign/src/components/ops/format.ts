/**
 * 人民币金额格式化：统一使用半角人民币符号 ¥、千分位与固定小数位，避免全角/半角符号混用。
 */
export function formatCny(amount: number, options: { decimals?: number } = {}): string {
  const { decimals = 2 } = options
  const safe = Number.isFinite(amount) ? amount : 0
  const sign = safe < 0 ? '-' : ''
  const formatted = Math.abs(safe).toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return `${sign}¥${formatted}`
}
