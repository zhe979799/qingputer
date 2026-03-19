import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Globe,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { LoginWithEmailCodePayload } from "@/lib/account";

import { EmptyIllustration } from "./EmptyIllustration";

interface LoginPageProps {
  busy: boolean;
  error: string | null;
  theme: "light" | "dark";
  initialServiceBaseUrl?: string;
  onToggleTheme: () => void;
  onSendCode: (serviceBaseUrl: string, email: string) => Promise<void>;
  onLogin: (payload: LoginWithEmailCodePayload) => Promise<void>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage({
  busy,
  error,
  theme,
  initialServiceBaseUrl = "",
  onToggleTheme,
  onSendCode,
  onLogin,
}: LoginPageProps) {
  const [serviceBaseUrl, setServiceBaseUrl] = useState(initialServiceBaseUrl);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "verify">("email");
  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const helperText = useMemo(() => {
    if (step === "verify") {
      return `验证码已发送到 ${email || "你的邮箱"}，5 分钟内有效。`;
    }
    return "服务地址默认会补成 /api，支持直接填写域名或完整接口前缀。";
  }, [email, step]);

  function validateEmail() {
    if (!EMAIL_PATTERN.test(email.trim())) {
      throw new Error("请输入正确的邮箱地址");
    }
  }

  async function handleContinue() {
    validateEmail();
    setFormError(null);
    setNotice(null);
    await onSendCode(serviceBaseUrl, email.trim());
    setStep("verify");
    setNotice(`验证码已发送到 ${email.trim()}`);
  }

  async function handleLoginSubmit() {
    validateEmail();
    if (!code.trim()) {
      throw new Error("请输入邮箱验证码");
    }
    setFormError(null);
    setNotice(null);
    await onLogin({
      serviceBaseUrl,
      email: email.trim(),
      code: code.trim(),
    });
  }

  async function runAction(action: () => Promise<void>) {
    try {
      await action();
    } catch (reason) {
      if (!error) {
        setFormError(reason instanceof Error ? reason.message : String(reason));
      }
    }
  }

  return (
    <div
      className="min-h-screen"
      style={{
        background:
          "radial-gradient(circle at top left, color-mix(in srgb, var(--accent) 10%, transparent), transparent 32%), var(--bg-base)",
      }}
    >
      <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)]">
        <div className="relative flex flex-col justify-between px-6 py-6 md:px-10 md:py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="relative flex h-10 w-10 items-center justify-center rounded-2xl text-[18px] font-bold"
                style={{ background: "#080e0b", color: "var(--accent)" }}
              >
                Q
              </div>
              <div className="space-y-0.5">
                <p className="text-[15px] font-semibold">qingputer</p>
                <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
                  已迁入 wingent 登录流程
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full"
              onClick={onToggleTheme}
              title={theme === "light" ? "切换深色" : "切换浅色"}
            >
              {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
            </Button>
          </div>

          <div className="flex flex-1 items-center py-8">
            <div className="w-full">
              <div className="mb-6 space-y-3">
                <div
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px]"
                  style={{ background: "var(--accent-dim)", color: "var(--accent)" }}
                >
                  <Sparkles size={12} />
                  Wingent Code Login
                </div>
                <div className="space-y-2">
                  <h1 className="text-[34px] leading-tight font-semibold tracking-[-0.03em]">
                    登录后再进入本地智能体工作台
                  </h1>
                  <p className="max-w-[420px] text-[14px] leading-6" style={{ color: "var(--text-secondary)" }}>
                    这里迁入的是 `wingent-mono` 默认的邮箱验证码登录流程，并保留当前桌面端的轻量实现方式。
                  </p>
                </div>
              </div>

              <div
                className="rounded-[28px] border p-6 shadow-[0_24px_80px_rgba(15,17,23,0.08)]"
                style={{ background: "var(--bg-surface)", borderColor: "var(--border)" }}
              >
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-muted)" }}>
                      {step === "email" ? "STEP 1" : "STEP 2"}
                    </p>
                    <h2 className="mt-1 text-[22px] font-semibold">
                      {step === "email" ? "发送验证码" : "验证并登录"}
                    </h2>
                  </div>
                  {step === "verify" && (
                    <Button
                      variant="ghost"
                      className="h-8 gap-1 px-2 text-[12px]"
                      onClick={() => {
                        setStep("email");
                        setCode("");
                        setNotice(null);
                        setFormError(null);
                      }}
                    >
                      <ArrowLeft size={13} />
                      修改邮箱
                    </Button>
                  )}
                </div>

                <div className="space-y-4">
                  <label className="block space-y-1.5">
                    <span className="flex items-center gap-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                      <Globe size={13} />
                      服务地址
                    </span>
                    <Input
                      value={serviceBaseUrl}
                      onChange={(event) => {
                        setServiceBaseUrl(event.target.value);
                        setFormError(null);
                      }}
                      placeholder="https://your-wingent-host/api"
                      disabled={busy}
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="flex items-center gap-2 text-[12px]" style={{ color: "var(--text-secondary)" }}>
                      <Mail size={13} />
                      邮箱
                    </span>
                    <Input
                      type="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        setFormError(null);
                      }}
                      placeholder="name@example.com"
                      disabled={busy || step === "verify"}
                    />
                  </label>

                  {step === "verify" && (
                    <label className="block space-y-1.5">
                      <span className="text-[12px]" style={{ color: "var(--text-secondary)" }}>
                        验证码
                      </span>
                      <Input
                        value={code}
                        onChange={(event) => {
                          setCode(event.target.value);
                          setFormError(null);
                        }}
                        placeholder="输入 6 位验证码"
                        disabled={busy}
                        maxLength={8}
                      />
                    </label>
                  )}

                  <div
                    className="rounded-2xl border px-4 py-3 text-[12px] leading-5"
                    style={{
                      background: "var(--bg-raised)",
                      borderColor: "var(--border-muted)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {helperText}
                  </div>

                  {(notice || error || formError) && (
                    <div className="space-y-2">
                      {notice && (
                        <div
                          className="flex items-start gap-2 rounded-2xl px-4 py-3 text-[12px]"
                          style={{ background: "var(--accent-dim)", color: "var(--accent)" }}
                        >
                          <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
                          <span>{notice}</span>
                        </div>
                      )}
                      {(error || formError) && (
                        <div
                          className="rounded-2xl px-4 py-3 text-[12px] leading-5"
                          style={{ background: "var(--danger-dim)", color: "var(--danger)" }}
                        >
                          {error ?? formError}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex gap-3 pt-1">
                    <Button
                      className={cn("h-11 flex-1 rounded-xl text-[14px]", step === "verify" && "flex-[1.4]")}
                      disabled={busy}
                      onClick={() => {
                        void runAction(step === "email" ? handleContinue : handleLoginSubmit);
                      }}
                    >
                      {busy ? "处理中…" : step === "email" ? "发送验证码" : "登录并进入工作台"}
                      {!busy && <ArrowLeft size={14} className="rotate-180" />}
                    </Button>

                    {step === "verify" && (
                      <Button
                        variant="outline"
                        className="h-11 rounded-xl px-4 text-[13px]"
                        disabled={busy}
                        onClick={() => {
                          void runAction(handleContinue);
                        }}
                      >
                        重新发送
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="text-[12px]" style={{ color: "var(--text-muted)" }}>
            登录成功后仅在本地保存账号 token，用于后续接入 QingFlow / Wingent 能力。
          </p>
        </div>

        <div className="hidden p-6 lg:block lg:p-8">
          <div
            className="relative flex h-full min-h-[720px] flex-col overflow-hidden rounded-[36px] border"
            style={{
              background:
                "linear-gradient(160deg, color-mix(in srgb, var(--accent) 8%, var(--bg-surface)), var(--bg-surface) 36%, color-mix(in srgb, var(--accent) 5%, var(--bg-surface)))",
              borderColor: "var(--border)",
            }}
          >
            <div className="absolute inset-x-0 top-0 h-48 opacity-60" style={{ background: "radial-gradient(circle at top, color-mix(in srgb, var(--accent) 24%, transparent), transparent 68%)" }} />
            <div className="relative flex flex-1 flex-col px-8 py-8">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { icon: ShieldCheck, title: "账号隔离", text: "本地运行时与业务账号登录分离，迁移成本更低。" },
                  { icon: Sparkles, title: "双阶段登录", text: "先发验证码，再完成 token 兑换，流程与 wingent 保持一致。" },
                  { icon: Globe, title: "可配服务端", text: "支持绑定不同环境地址，不把域名写死在桌面端。" },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-3xl border px-4 py-4"
                    style={{ background: "color-mix(in srgb, var(--bg-surface) 86%, transparent)", borderColor: "var(--border-muted)" }}
                  >
                    <item.icon size={16} style={{ color: "var(--accent)" }} />
                    <p className="mt-4 text-[15px] font-semibold">{item.title}</p>
                    <p className="mt-2 text-[12px] leading-5" style={{ color: "var(--text-secondary)" }}>
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 grid flex-1 grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] gap-6">
                <div
                  className="overflow-hidden rounded-[32px] border"
                  style={{ background: "var(--bg-surface)", borderColor: "var(--border-muted)" }}
                >
                  <div className="flex h-full flex-col px-6 py-6">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-muted)" }}>
                        Product Direction
                      </p>
                      <h3 className="mt-2 text-[28px] leading-tight font-semibold tracking-[-0.03em]">
                        用迁入式登录页，给桌面端补齐账号入口
                      </h3>
                    </div>
                    <div className="mt-6 flex-1 overflow-hidden rounded-[24px]" style={{ background: "var(--bg-base)" }}>
                      <EmptyIllustration />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  {[
                    "复用邮箱验证码登录，而不是重造一套本地假表单。",
                    "保留 qingputer 现有的主题、按钮和输入框风格。",
                    "后续如果要接密码登录或 Google 登录，只需要继续扩展 account 模块。",
                  ].map((item, index) => (
                    <div
                      key={item}
                      className="rounded-[28px] border px-5 py-5"
                      style={{ background: "var(--bg-surface)", borderColor: "var(--border-muted)" }}
                    >
                      <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: "var(--text-muted)" }}>
                        0{index + 1}
                      </p>
                      <p className="mt-3 text-[14px] leading-6">{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
