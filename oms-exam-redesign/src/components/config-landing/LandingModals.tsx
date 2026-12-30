import React, { useState } from 'react'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Copy,
  Info,
  Laptop,
  Lock,
  Monitor,
  PhoneCall,
  RefreshCw,
} from 'lucide-react'
import { EXAM } from '@/lib/data'
import { Badge, Banner, Button, Field, Modal } from '@/components/ui'
import {
  CopyField,
  DEMO_PASSWORD,
  DOWNLOAD_INFO,
  LANDING_CONTACT,
  LANDING_FAQ,
  SELF_TEST_ITEMS,
  landingExamTimeLabel,
  writeClipboard,
} from './landing-shared'

/* ------------------------------------------------------------------ */
/* Download client                                                     */
/* ------------------------------------------------------------------ */

export function DownloadModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      open
      onClose={onClose}
      title="下载并安装 OMS 客户端"
      description="正式考试前请完成安装与自测；本场建议使用 2.4.1，兼容 2.3.0。"
      footer={<Button variant="primary" onClick={onClose}>我知道了</Button>}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 p-3.5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-[11px] bg-brand-soft text-brand-ink">
              <Laptop size={19} strokeWidth={1.9} />
            </span>
            <div>
              <div className="text-[13px] font-semibold text-ink">OMS 客户端 {DOWNLOAD_INFO.version}</div>
              <div className="mt-0.5 text-[11px] text-ink-2">{DOWNLOAD_INFO.os} · {DOWNLOAD_INFO.size}</div>
            </div>
          </div>
          <Badge tone="success">建议版本</Badge>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-line p-3 text-[11px] leading-relaxed text-ink-2">
            <span className="block text-[12px] font-medium text-ink">兼容版本</span>
            {DOWNLOAD_INFO.allowed}
          </div>
          <div className="rounded-xl border border-line p-3 text-[11px] leading-relaxed text-ink-2">
            <span className="block text-[12px] font-medium text-ink">运行环境</span>
            {DOWNLOAD_INFO.os}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-ink">安装与检查步骤</h3>
          <ol className="mt-2 space-y-2">
            {DOWNLOAD_INFO.notes.map((note, index) => (
              <li key={note} className="flex gap-2.5 text-[12px] leading-relaxed text-ink-2">
                <span className="mt-0.5 inline-flex h-5 w-5 flex-none items-center justify-center rounded-full bg-surface-3 text-[10px] font-semibold text-ink-2">
                  {index + 1}
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ol>
        </div>

        <Banner tone="info" icon={Info} title="原型说明">
          本原型不提供真实安装包下载，也不会打开外部链接。正式考试请从学校通知或 OMS 官方渠道获取安装包，切勿从陌生链接下载。
        </Banner>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Self test                                                           */
/* ------------------------------------------------------------------ */

export function SelfTestModal({
  candidateName,
  candidateUsername,
  onClose,
  onRerun,
}: {
  candidateName: string
  candidateUsername: string
  onClose: () => void
  onRerun: () => void
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title="考前自测"
      description="用于确认考试设备、网络与客户端版本是否就绪。"
      footer={(
        <>
          <Button variant="secondary" onClick={onClose}>关闭</Button>
          <Button variant="primary" icon={RefreshCw} onClick={onRerun}>重新自测（演示）</Button>
        </>
      )}
    >
      <div className="space-y-3">
        <Banner tone="success" icon={CheckCircle2} title="5 项检测全部通过">
          最近自测时间：17:32（北京时间） · 演示考生：{candidateName}（{candidateUsername}）。正式考试前如更换设备或网络，请重新自测。
        </Banner>

        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
          {SELF_TEST_ITEMS.map(item => {
            const Icon = item.icon
            return (
              <li key={item.label} className="flex items-start gap-3 px-3.5 py-3">
                <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-surface-2 text-ink-2">
                  <Icon size={15} strokeWidth={1.9} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium text-ink">{item.label}</div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-ink-2">{item.detail}</div>
                </div>
                <Badge tone="success" icon={CheckCircle2}>通过</Badge>
              </li>
            )
          })}
        </ul>

        <p className="text-[11px] leading-relaxed text-ink-3">
          自测结果为原型演示数据；正式环境如某项未通过，请按提示检查设备权限、网络连接，或联系监考老师。
        </p>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Credential (self-service login on)                                  */
/* ------------------------------------------------------------------ */

export function CredentialModal({
  candidateName,
  demoUsername,
  onClose,
  onObtained,
}: {
  candidateName: string
  demoUsername: string
  onClose: () => void
  onObtained: (credential: { username: string; password: string }) => void
}) {
  const [phase, setPhase] = useState<'form' | 'result'>('form')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState<'idle' | 'copied' | 'failed'>('idle')

  const credential = { username: demoUsername, password: DEMO_PASSWORD }

  const fillDemo = () => {
    setEmail('zhangsan@demo.pintia.cn')
    setPassword('oms-demo-2026')
    setEmailError(null)
    setPasswordError(null)
    setError(null)
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const nextEmailError = email.trim() ? null : '请输入 PINTIA 邮箱。'
    const nextPasswordError = password ? null : '请输入 PINTIA 密码。'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    if (nextEmailError || nextPasswordError) {
      setError('请填写 PINTIA 邮箱与密码后再获取凭证。')
      return
    }
    setError(null)
    onObtained(credential)
    setPhase('result')
  }

  const handleCopyAll = async () => {
    const ok = await writeClipboard(`考号：${credential.username}\n密码：${credential.password}`)
    setCopiedAll(ok ? 'copied' : 'failed')
    window.setTimeout(() => setCopiedAll('idle'), 1800)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={phase === 'form' ? '获取考试凭证' : '考试凭证'}
      description={phase === 'form'
        ? '使用 PINTIA 账号登录后获取本场考试的考号与密码；凭证仅用于本场考试。'
        : '请妥善保管凭证，仅用于本场考试，不要转发或截图分享。'}
      footer={phase === 'form' ? (
        <>
          <Button variant="secondary" onClick={onClose}>取消</Button>
          <Button variant="primary" type="submit" form="credential-form" iconRight={ArrowRight}>获取凭证</Button>
        </>
      ) : (
        <Button variant="primary" icon={Check} onClick={onClose}>完成</Button>
      )}
    >
      {phase === 'form' ? (
        <form id="credential-form" noValidate onSubmit={handleSubmit} className="space-y-4">
          <Banner tone="brand" icon={Info} title="自主登录已开启">
            使用报名时的 PINTIA 账号登录，即可获取本场考试专属的考号与登录密码；凭证仅用于本场考试。
          </Banner>

          {error ? (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2.5 text-[11px] leading-relaxed text-danger">
              <CircleAlert size={14} className="mt-0.5 flex-none" />
              <span>{error}</span>
            </div>
          ) : null}

          <div>
            <Field label="PINTIA 邮箱" required htmlFor="cred-email" hint="与报名时使用的 PINTIA 账号一致。">
              <input
                id="cred-email"
                data-autofocus
                type="email"
                className="input"
                value={email}
                placeholder="name@example.com"
                autoComplete="username"
                aria-invalid={!!emailError}
                aria-describedby={emailError ? 'cred-email-error' : undefined}
                onChange={event => {
                  setEmail(event.target.value)
                  if (emailError) setEmailError(null)
                  if (error) setError(null)
                }}
              />
            </Field>
            {emailError ? (
              <div id="cred-email-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-danger">
                <CircleAlert size={12} className="mt-0.5 flex-none" />
                <span>{emailError}</span>
              </div>
            ) : null}
          </div>

          <div>
            <Field label="PINTIA 密码" required htmlFor="cred-password" hint="仅用于本次身份验证，不会保存在本页或用于其他用途。">
              <div className="relative">
                <input
                  id="cred-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input pr-16"
                  value={password}
                  placeholder="请输入密码"
                  autoComplete="current-password"
                  aria-invalid={!!passwordError}
                  aria-describedby={passwordError ? 'cred-password-error' : undefined}
                  onChange={event => {
                    setPassword(event.target.value)
                    if (passwordError) setPasswordError(null)
                    if (error) setError(null)
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(value => !value)}
                  aria-label={showPassword ? '隐藏密码' : '显示密码'}
                  className="absolute right-1.5 top-1/2 inline-flex h-7 -translate-y-1/2 items-center justify-center rounded-lg px-2 text-[11px] font-medium text-ink-2 transition-colors hover:bg-surface-3 hover:text-ink"
                >
                  {showPassword ? '隐藏' : '显示'}
                </button>
              </div>
            </Field>
            {passwordError ? (
              <div id="cred-password-error" role="alert" className="mt-1.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-danger">
                <CircleAlert size={12} className="mt-0.5 flex-none" />
                <span>{passwordError}</span>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5">
            <span className="text-[11px] leading-relaxed text-ink-2">原型演示：无需真实账号，输入任意邮箱与密码即可查看演示凭证。</span>
            <button
              type="button"
              onClick={fillDemo}
              className="flex-none text-[11px] font-medium text-brand transition-colors hover:text-brand-hover"
            >
              填入演示账号
            </button>
          </div>

          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-3">
            <Lock size={12} className="mt-0.5 flex-none" />
            凭证仅用于本场考试；如遇账号问题或忘记密码，请向监考老师获取凭证。
          </p>
        </form>
      ) : (
        <div className="space-y-3">
          <Banner tone="success" icon={CheckCircle2} title="凭证获取成功">
            以下凭证仅用于本场考试（{EXAM.name} · {EXAM.code}），请勿转发、截图或告知他人。
          </Banner>

          <div className="rounded-xl border border-line bg-surface-2 p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-ink">演示考生：{candidateName}</span>
              <Badge tone="brand">仅本场有效</Badge>
            </div>
            <div className="space-y-2">
              <CopyField label="考号" value={credential.username} emphasis />
              <CopyField label="登录密码" value={credential.password} emphasis />
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-2">
              使用方式：打开 OMS 客户端，在登录页输入考号与密码；登录后按提示完成人脸比对与环境录制。考试时间：{landingExamTimeLabel()}。
            </p>
          </div>

          <div className="rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-[11px] leading-relaxed text-ink-2">
            <span className="font-medium text-ink">请妥善保管：</span>
            考号与密码仅用于本场考试，请勿转发他人；如凭证泄露或无法登录，请立即联系监考老师重置。
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={copiedAll === 'copied' ? Check : Copy}
              onClick={handleCopyAll}
            >
              {copiedAll === 'copied' ? '已复制全部凭证' : copiedAll === 'failed' ? '复制失败，请手动选择' : '复制全部凭证'}
            </Button>
            <button
              type="button"
              onClick={() => {
                setPhase('form')
                setPassword('')
                setCopiedAll('idle')
              }}
              className="text-[11px] font-medium text-ink-2 transition-colors hover:text-ink"
            >
              使用其他账号
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-ink-3">
            本页为演示环境，凭证为固定演示值；正式考试请以实际获取的凭证为准。
          </p>
        </div>
      )}
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Help & FAQ                                                          */
/* ------------------------------------------------------------------ */

export function HelpModal({
  onClose,
  onOpenSelfTest,
}: {
  onClose: () => void
  onOpenSelfTest: () => void
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title="帮助与联系方式"
      description="遇到登录、设备或网络问题时，请优先联系监考老师；常见问题可先按下方指引排查。"
      size="lg"
      footer={<Button variant="primary" onClick={onClose}>我知道了</Button>}
    >
      <div className="space-y-4">
        <section className="rounded-xl border border-line bg-surface-2 p-4" aria-labelledby="help-contact-title">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-brand-soft text-brand-ink">
              <PhoneCall size={15} />
            </span>
            <div>
              <h3 id="help-contact-title" className="text-[13px] font-semibold text-ink">联系监考老师</h3>
              <p className="text-[11px] text-ink-2">登录失败、设备异常、扫码失败或身体不适时请立即联系。</p>
            </div>
          </div>
          <dl className="mt-3 grid gap-2 text-[12px] sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
              <dt className="text-[11px] text-ink-3">主监考</dt>
              <dd className="mt-0.5 font-medium text-ink">{LANDING_CONTACT.teacher}</dd>
            </div>
            <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
              <dt className="text-[11px] text-ink-3">演示电话</dt>
              <dd className="mono mt-0.5 font-medium text-ink">{LANDING_CONTACT.phone}</dd>
            </div>
            <div className="rounded-lg border border-line bg-surface px-3 py-2.5 sm:col-span-2">
              <dt className="text-[11px] text-ink-3">企业微信（演示）</dt>
              <dd className="mt-0.5 font-medium text-ink">{LANDING_CONTACT.wecom}</dd>
            </div>
          </dl>
          <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-3">
            <Info size={12} className="mt-0.5 flex-none" />
            以上联系方式为原型演示数据，不会真实拨号或发送消息；正式考试请以准考证与考场通知为准。
          </p>
        </section>

        <section aria-labelledby="help-faq-title">
          <h3 id="help-faq-title" className="text-xs font-semibold text-ink">常见问题排查</h3>
          <div className="mt-2 space-y-2">
            {LANDING_FAQ.map(item => (
              <details key={item.q} className="group rounded-xl border border-line bg-surface px-3.5 py-2.5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[12.5px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown size={14} className="flex-none text-ink-3 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-[11.5px] leading-relaxed text-ink-2">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-line p-4" aria-labelledby="help-selftest-title">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 id="help-selftest-title" className="text-[13px] font-semibold text-ink">设备与网络自测</h3>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-2">不确定摄像头、麦克风或网络是否正常？可查看上一次自测结果，或重新自测。</p>
            </div>
            <Button variant="secondary" size="sm" icon={Monitor} onClick={onOpenSelfTest}>查看自测结果</Button>
          </div>
        </section>

        <p className="text-[11px] leading-relaxed text-ink-3">
          如遇紧急情况，请举手示意并等待监考老师到场；考试过程中请勿自行重启设备、切换网络或离开座位。
        </p>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Review example                                                      */
/* ------------------------------------------------------------------ */

export function ReviewExampleModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      open
      onClose={onClose}
      title="登录审核示例"
      description="提交登录申请后，监考老师会在后台审核；审核通常需要 1–2 分钟。"
      footer={<Button variant="primary" onClick={onClose}>我知道了</Button>}
    >
      <div className="space-y-3">
        <div className="rounded-xl border border-success-border bg-success-soft p-4">
          <div className="flex items-center gap-2 text-success">
            <CheckCircle2 size={16} />
            <span className="text-[13px] font-semibold">审核通过 · 客户端提示</span>
          </div>
          <div className="mt-2 rounded-lg border border-success-border bg-surface px-3.5 py-3">
            <div className="text-[13px] font-semibold text-ink">登录成功，等待开考</div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">
              你的登录申请已通过审核。请保持在座位上，等待监考老师统一开考；开考后客户端将自动进入考试界面。
            </p>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-2">无需再次扫码或重复提交；如长时间停留在“等待开考”，请举手示意。</p>
        </div>

        <div className="rounded-xl border border-danger-border bg-danger-soft p-4">
          <div className="flex items-center gap-2 text-danger">
            <CircleAlert size={16} />
            <span className="text-[13px] font-semibold">审核未通过 · 客户端提示</span>
          </div>
          <div className="mt-2 rounded-lg border border-danger-border bg-surface px-3.5 py-3">
            <div className="text-[13px] font-semibold text-ink">登录申请未通过</div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-ink-2">
              原因示例：环境视频不完整 / 人脸比对未通过。请根据提示调整后重新扫码提交。
            </p>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-ink-2">
            被拒绝后不会自动登录；请核对原因（如照片模糊、环境视频缺失）后重新提交，或联系监考老师。
          </p>
        </div>

        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-ink-3">
          <Info size={12} className="mt-0.5 flex-none" />
          以上为演示示例，实际审核结果与提示以客户端显示为准。
        </p>
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Privacy placeholder                                                 */
/* ------------------------------------------------------------------ */

export function PolicyModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      open
      onClose={onClose}
      title="隐私与数据说明（原型占位）"
      description="本页为产品提案中的占位说明，不构成正式隐私政策。"
      footer={<Button variant="primary" onClick={onClose}>我知道了</Button>}
    >
      <div className="space-y-3 text-[12px] leading-relaxed text-ink-2">
        <div className="rounded-xl border border-line bg-surface-2 p-3.5">
          <div className="font-semibold text-ink">原型环境</div>
          <p className="mt-1">本原型不收集、不上传任何真实个人信息；页面中的考试时间、凭证、联系方式与自测结果均为演示数据。</p>
        </div>
        <div>
          <div className="text-[12px] font-semibold text-ink">正式考试中的数据使用（占位）</div>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>登录与身份核验：考号、姓名、PINTIA 账号、人脸比对照片与环境视频。</li>
            <li>监考过程：电脑摄像头、手机第二机位与电脑屏幕录制画面，以及进程、关键词、网络环境等检测记录。</li>
            <li>用途：仅用于本场考试的组织、监考、违规核查与成绩有效性认定。</li>
            <li>保存与访问：按学校与平台的数据管理要求保存，仅授权考务人员与监考老师按权限查看。</li>
          </ul>
        </div>
        <p className="text-[11px] text-ink-3">如有疑问，请在考前联系监考老师或考试组织方；正式政策文本以平台发布为准。</p>
      </div>
    </Modal>
  )
}
