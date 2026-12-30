import React, { useState } from 'react'
import {
  CalendarClock,
  CheckCircle2,
  Download,
  Eye,
  Headphones,
  KeyRound,
  Lock,
  MessageCircle,
  Monitor,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'
import { useApp } from '@/lib/app'
import { EXAM, STAGE_META } from '@/lib/data'
import { Badge, Button, QrPlaceholder } from '@/components/ui'
import {
  ChecklistCard,
  CopyField,
  HelpCard,
  LANDING_CONTACT,
  LandingTopBar,
  NoticeCard,
  StagePill,
  StepShell,
  getLandingStatus,
  landingExamRoomsLabel,
  landingExamTimeLabel,
} from '@/components/config-landing/landing-shared'
import {
  CredentialModal,
  DownloadModal,
  HelpModal,
  PolicyModal,
  ReviewExampleModal,
  SelfTestModal,
} from '@/components/config-landing/LandingModals'

type LandingModal = 'download' | 'selftest' | 'credential' | 'help' | 'review' | 'policy' | null

const LOGIN_STEPS = [
  '填写考号与姓名（演示考生：张三，考号 20260001）',
  '按提示拍摄本人照片，确保面部清晰、光线充足',
  '录制并上传 360° 环境视频（请展示桌面与周围环境）',
  '提交后等待监考老师审核，通常需要 1–2 分钟',
]

export default function LandingPage() {
  const { stage, scenario, examinees, pushToast } = useApp()
  const [modal, setModal] = useState<LandingModal>(null)
  const [credential, setCredential] = useState<{ username: string; password: string } | null>(null)

  const demoCandidate = examinees.find(row => row.id === 'e01') || examinees[0]
  const candidateName = demoCandidate?.name || '张三'
  const candidateUsername = demoCandidate?.username || '20260001'

  const meta = STAGE_META[stage]
  const status = getLandingStatus(stage)
  const examTimeLabel = landingExamTimeLabel()
  const examRoomsLabel = landingExamRoomsLabel()
  const isEnded = stage === 'ended'
  const selfService = scenario === 'on'
  const credentialReady = !isEnded && selfService && !!credential

  const loginSteps = LOGIN_STEPS.map(step => step.replace('张三', candidateName).replace('20260001', candidateUsername))

  const closeModal = () => setModal(null)
  const openHelp = () => setModal('help')
  const openSelfTest = () => setModal('selftest')

  const handleObtained = (next: { username: string; password: string }) => {
    setCredential(next)
  }

  const handleRerunSelfTest = () => {
    setModal(null)
    pushToast({
      title: '已完成重新自测（演示）',
      description: '5 项检测全部通过；原型环境不执行真实设备检测，自测时间保持为 17:32。',
      tone: 'success',
    })
  }

  return (
    <div className="min-h-full bg-canvas">
      <LandingTopBar stage={stage} onOpenHelp={openHelp} />

      <main className="mx-auto w-full max-w-[1080px] px-4 pb-24 pt-4 md:px-6 md:pt-6">
        {/* Hero / status card */}
        <section className="command-hero p-5 md:p-7" aria-labelledby="landing-hero-title">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <StagePill stage={stage} />
            <span className="text-[11px] text-white/60">状态更新于 {meta.nowTime}（北京时间）</span>
          </div>
          <div className="mt-4 text-[11px] font-medium tracking-[0.06em] text-white/60">{EXAM.examGroup} · 考生入口</div>
          <h1 id="landing-hero-title" className="mt-1.5 text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[#f2fbf9] md:text-[32px]">
            {EXAM.name}
          </h1>
          <p className="mt-2.5 flex items-start gap-2 text-[13px] leading-relaxed text-white/85">
            <CalendarClock size={15} className="mt-0.5 flex-none text-white/65" />
            <span>{examTimeLabel}</span>
          </p>
          <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-white/80">{status.hint}</p>

          <div className="hero-hairline my-5" />

          <dl className="grid gap-3.5 sm:grid-cols-3">
            <div>
              <dt className="text-[11px] text-white/60">考试码</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                <span className="mono text-[15px] font-semibold tracking-[0.02em] text-white">{EXAM.code}</span>
                <span className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] leading-none text-white/75">登录与扫码使用</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] text-white/60">考场</dt>
              <dd className="mt-1 text-[12.5px] font-medium leading-relaxed text-white">{examRoomsLabel}</dd>
              <dd className="mt-0.5 text-[11px] leading-relaxed text-white/60">请以准考证上的考场与座位为准</dd>
            </div>
            <div>
              <dt className="text-[11px] text-white/60">演示考生</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                <span className="inline-flex h-6 w-6 flex-none items-center justify-center rounded-full bg-white/15 text-[11px] font-semibold text-white" aria-hidden="true">
                  {candidateName.slice(0, 1)}
                </span>
                <span className="text-[13px] font-medium text-white">{candidateName}</span>
                <span className="mono text-[12px] text-white/70">{candidateUsername}</span>
              </dd>
              <dd className="mt-0.5 text-[11px] leading-relaxed text-white/60">本页凭证与操作均以该演示考生为例</dd>
            </div>
          </dl>
        </section>

        {/* Steps + side cards */}
        <div className="mt-5 grid gap-4 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <section aria-labelledby="landing-steps-title">
            <div className="mb-3">
              <h2 id="landing-steps-title" className="section-heading text-[17px]">考前与登录流程</h2>
              <p className="card-desc">按顺序完成以下 5 步；第 3 步的凭证获取方式会随本场是否开启自主登录而变化。</p>
            </div>

            <ol>
              {/* Step 1 */}
              <StepShell
                index={1}
                state="done"
                title="下载并安装 OMS 客户端"
                status={<Badge tone="success" icon={CheckCircle2}>已完成 · 2.4.1</Badge>}
              >
                <p className="text-[12.5px] leading-relaxed text-ink-2">
                  请使用 Windows 10 / 11（64 位）电脑。推荐 OMS 客户端 <strong className="font-semibold text-ink">2.4.1</strong>，本场兼容 2.4.1 / 2.3.0；开考前请确认已安装并完成自测。
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {['Windows 10 / 11（64 位）', '建议版本 2.4.1', '安装包约 86 MB'].map(item => (
                    <span key={item} className="inline-flex items-center rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-[11px] text-ink-2">
                      {item}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" icon={Download} onClick={() => setModal('download')}>前往下载</Button>
                  <span className="text-[11px] text-ink-3">原型演示：点击查看版本要求与安装说明，不会打开外部链接。</span>
                </div>
              </StepShell>

              {/* Step 2 */}
              <StepShell
                index={2}
                state="done"
                title="完成考前自测"
                status={<Badge tone="success" icon={CheckCircle2}>已完成</Badge>}
              >
                <p className="text-[12.5px] leading-relaxed text-ink-2">
                  摄像头、麦克风、网络、第二机位与客户端版本全部通过；最近自测 17:32（北京时间）。自测通过后再继续获取凭证与扫码登录。
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button variant="secondary" size="sm" icon={Monitor} onClick={openSelfTest}>查看自测结果</Button>
                  <span className="text-[11px] text-ink-3">更换设备或网络后请重新自测。</span>
                </div>
              </StepShell>

              {/* Step 3 */}
              <StepShell
                index={3}
                state={isEnded ? 'closed' : credentialReady ? 'done' : 'pending'}
                title="获取考试凭证"
                status={isEnded ? (
                  <Badge tone="neutral" icon={Lock}>已关闭</Badge>
                ) : selfService ? (
                  credentialReady ? <Badge tone="success" icon={CheckCircle2}>已获取</Badge> : <Badge tone="brand">待获取</Badge>
                ) : (
                  <Badge tone="warning">请向监考老师获取</Badge>
                )}
              >
                {isEnded ? (
                  <div className="space-y-2.5">
                    <p className="text-[12.5px] leading-relaxed text-ink-2">
                      {selfService
                        ? '本场考试曾开启自主登录，但考试已结束，自助获取入口已关闭；凭证仅在考试期间有效。'
                        : '本场考试未开启自主登录，且考试已结束，登录入口已关闭。'}
                    </p>
                    <p className="text-[12px] leading-relaxed text-ink-2">如需查询考试记录或处理其他问题，请联系监考老师。</p>
                    <Button variant="secondary" size="sm" icon={PhoneCall} onClick={openHelp}>联系监考老师</Button>
                  </div>
                ) : selfService ? (
                  credential ? (
                    <div className="space-y-2.5">
                      <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold text-ink">你的考试凭证（{candidateName}）</span>
                          <Badge tone="brand">仅本场有效</Badge>
                        </div>
                        <div className="space-y-2">
                          <CopyField label="考号" value={credential.username} />
                          <CopyField label="登录密码" value={credential.password} />
                        </div>
                        <p className="mt-2 text-[11px] leading-relaxed text-ink-3">凭证仅用于本场考试，请勿转发或截图分享；打开 OMS 客户端登录时使用。</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => setModal('credential')}>重新获取 / 更换账号</Button>
                        <span className="text-[11px] text-ink-3">如提示密码错误，请联系监考老师重置。</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-[12.5px] leading-relaxed text-ink-2">
                        本场考试已开启自主登录。使用报名时的 PINTIA 账号登录后，可立即获取本场考试的考号与登录密码（<strong className="font-medium text-ink">仅用于本场考试</strong>）。
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="primary" size="sm" icon={KeyRound} onClick={() => setModal('credential')}>获取考号与密码</Button>
                        <span className="text-[11px] text-ink-3">若无法登录 PINTIA，请向监考老师获取凭证。</span>
                      </div>
                    </div>
                  )
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-[12.5px] leading-relaxed text-ink-2">
                      本场考试<strong className="font-medium text-ink">未开启自主登录</strong>，无法自助获取凭证。请向监考老师出示本人证件，获取本场考试的考号与密码。
                    </p>
                    <div className="rounded-xl border border-line bg-surface-2 p-3.5">
                      <div className="text-[12px] font-semibold text-ink">联系监考老师获取凭证</div>
                      <dl className="mt-2 space-y-1.5 text-[12px]">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <dt className="inline-flex items-center gap-1.5 text-ink-2">
                            <Headphones size={13} className="flex-none text-brand" />
                            主监考
                          </dt>
                          <dd className="ml-auto text-right font-medium text-ink">{LANDING_CONTACT.teacher}</dd>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <dt className="inline-flex items-center gap-1.5 text-ink-2">
                            <PhoneCall size={13} className="flex-none text-brand" />
                            电话（演示）
                          </dt>
                          <dd className="mono ml-auto text-right font-medium text-ink">{LANDING_CONTACT.phone}</dd>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <dt className="inline-flex items-center gap-1.5 text-ink-2">
                            <MessageCircle size={13} className="flex-none text-brand" />
                            企业微信（演示）
                          </dt>
                          <dd className="ml-auto text-right font-medium text-ink">{LANDING_CONTACT.wecom}</dd>
                        </div>
                      </dl>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="primary" size="sm" icon={PhoneCall} onClick={openHelp}>联系监考老师</Button>
                      <span className="text-[11px] leading-relaxed text-ink-3">
                        {stage === 'live'
                          ? '已开考但尚未取得凭证，请立即联系监考老师，避免错过登录时间。'
                          : '请提前准备好本人学生证或身份证，现场领取凭证。'}
                      </span>
                    </div>
                  </div>
                )}
              </StepShell>

              {/* Step 4 */}
              <StepShell
                index={4}
                state={isEnded ? 'closed' : 'pending'}
                title="用微信扫描考试码提交登录申请"
                status={isEnded ? (
                  <Badge tone="neutral" icon={Lock}>已关闭</Badge>
                ) : stage === 'prep' ? (
                  <Badge tone="warning">19:00 开放</Badge>
                ) : (
                  <Badge tone="brand">待提交</Badge>
                )}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex flex-none flex-col items-center gap-2 self-center sm:self-start">
                    <div className="relative inline-flex">
                      <QrPlaceholder
                        size={168}
                        label={isEnded ? '考试码二维码（演示占位，已停用）' : '考试码二维码（演示占位）'}
                      />
                      {isEnded ? (
                        <div
                          className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-[10px] bg-surface px-2 text-center backdrop-blur-[2px]"
                          style={{ opacity: 0.94 }}
                        >
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-3 text-ink-2">
                            <Lock size={15} />
                          </span>
                          <span className="text-[12px] font-semibold text-ink">扫码入口已关闭</span>
                          <span className="text-[10px] leading-snug text-ink-2">考试已结束，无法提交登录申请</span>
                        </div>
                      ) : null}
                    </div>
                    <div className="text-center">
                      <div className="text-[12px] font-medium text-ink">考试码 · 演示占位</div>
                      <div className="mono text-[11px] text-ink-3">{EXAM.code}</div>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    {isEnded ? (
                      <p className="text-[12.5px] leading-relaxed text-ink-2">
                        考试已结束，扫码入口已关闭，无法再提交登录申请。如需帮助或查询考试记录，请联系监考老师。
                      </p>
                    ) : (
                      <>
                        <p className="text-[12.5px] leading-relaxed text-ink-2">
                          {stage === 'prep'
                            ? '登录申请将于 19:00 开放。可先确认考试码；开放后使用微信「扫一扫」扫描左侧考试码，按提示完成以下步骤并提交。'
                            : '打开微信「扫一扫」，扫描左侧考试码，按提示完成以下步骤并提交登录申请。'}
                        </p>
                        <ol className="mt-2.5 space-y-1.5">
                          {loginSteps.map((text, index) => (
                            <li key={text} className="flex gap-2 text-[12px] leading-relaxed text-ink-2">
                              <span className="mt-0.5 inline-flex h-4 w-4 flex-none items-center justify-center rounded-full bg-surface-3 text-[10px] font-semibold text-ink-2">
                                {index + 1}
                              </span>
                              <span>{text}</span>
                            </li>
                          ))}
                        </ol>
                      </>
                    )}

                    {isEnded ? (
                      <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-line bg-surface-2 px-3 py-2 text-[11px] leading-relaxed text-ink-2">
                        <Lock size={13} className="mt-0.5 flex-none" />
                        <span>考试已结束，扫码入口已关闭；如需帮助请联系监考老师。</span>
                      </p>
                    ) : (
                      <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-amber-border bg-amber-soft px-3 py-2 text-[11px] leading-relaxed text-amber-ink">
                        <ShieldAlert size={13} className="mt-0.5 flex-none" />
                        <span>请勿扫描非本场考试码；考试码仅在本页面与考场张贴处展示。如遇扫码失败，请刷新页面或联系监考老师。</span>
                      </p>
                    )}
                  </div>
                </div>
              </StepShell>

              {/* Step 5 */}
              <StepShell
                index={5}
                state={isEnded ? 'closed' : 'pending'}
                title="等待监考老师审核"
                status={isEnded ? (
                  <Badge tone="neutral" icon={Lock}>已结束</Badge>
                ) : (
                  <Badge tone="neutral">待提交</Badge>
                )}
                last
              >
                {isEnded ? (
                  <div className="space-y-2.5">
                    <p className="text-[12.5px] leading-relaxed text-ink-2">
                      考试已结束，登录申请审核已停止。如对登录或审核结果有疑问，请在考后联系监考老师。
                    </p>
                    <Button variant="secondary" size="sm" icon={PhoneCall} onClick={openHelp}>联系监考老师</Button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-[12.5px] leading-relaxed text-ink-2">
                      提交登录申请后，监考老师将在后台审核，通常需要 <strong className="font-medium text-ink">1–2 分钟</strong>。
                      {stage === 'live'
                        ? '审核通过后客户端会自动登录并进入考试界面；如超过 5 分钟未通过，请立即联系监考老师。'
                        : '审核通过后，客户端会自动登录并显示“等待开考”，请勿重复提交。'}
                    </p>
                    <ul className="space-y-1.5">
                      <li className="flex gap-2 text-[12px] leading-relaxed text-ink-2">
                        <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-success" />
                        <span><strong className="font-medium text-ink">审核通过：</strong>客户端自动登录，无需再次扫码；请保持在座位上等待开考。</span>
                      </li>
                      <li className="flex gap-2 text-[12px] leading-relaxed text-ink-2">
                        <span className="mt-[7px] h-1 w-1 flex-none rounded-full bg-amber" />
                        <span><strong className="font-medium text-ink">审核未通过：</strong>客户端会显示原因（如照片模糊、环境视频不完整），请按提示重新扫码提交。</span>
                      </li>
                    </ul>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="secondary" size="sm" icon={Eye} onClick={() => setModal('review')}>查看审核示例</Button>
                      <span className="text-[11px] text-ink-3">审核期间请保持微信与客户端处于可用状态。</span>
                    </div>
                  </div>
                )}
              </StepShell>
            </ol>
          </section>

          <aside className="space-y-4" aria-label="考前准备、考试须知与帮助">
            <ChecklistCard />
            <NoticeCard />
            <HelpCard onOpenHelp={openHelp} onOpenSelfTest={openSelfTest} />
          </aside>
        </div>

        <footer className="mt-10 border-t border-line py-6">
          <div className="flex flex-col gap-2 text-[11px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 OMS 在线监考 · 考生入口</span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <button type="button" onClick={openHelp} className="transition-colors hover:text-ink">帮助</button>
              <button type="button" onClick={() => setModal('policy')} className="transition-colors hover:text-ink">隐私与数据说明</button>
              <span>演示数据 · 不收集真实信息</span>
            </div>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-ink-3">
            本页为产品提案原型，考试时间、凭证与联系方式均为演示内容，不会实际登录、扣款或收集个人信息。
          </p>
        </footer>
      </main>

      {modal === 'download' ? <DownloadModal onClose={closeModal} /> : null}
      {modal === 'selftest' ? (
        <SelfTestModal
          candidateName={candidateName}
          candidateUsername={candidateUsername}
          onClose={closeModal}
          onRerun={handleRerunSelfTest}
        />
      ) : null}
      {modal === 'credential' ? (
        <CredentialModal
          candidateName={candidateName}
          demoUsername={candidateUsername}
          onClose={closeModal}
          onObtained={handleObtained}
        />
      ) : null}
      {modal === 'help' ? <HelpModal onClose={closeModal} onOpenSelfTest={openSelfTest} /> : null}
      {modal === 'review' ? <ReviewExampleModal onClose={closeModal} /> : null}
      {modal === 'policy' ? <PolicyModal onClose={closeModal} /> : null}
    </div>
  )
}
