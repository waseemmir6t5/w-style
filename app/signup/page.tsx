"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";

type Step = "form" | "otp";

export default function SignupPage() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  async function requestOtp(isResend: boolean) {
    setError(null);
    setInfo(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!isResend && (!name.trim() || !normalizedEmail || password.length < 8)) {
      setError("Please enter your name, a valid email, and a password (at least 8 characters).");
      return;
    }

    if (isResend) {
      setResending(true);
    } else {
      setLoading(true);
    }

    try {
      const res = await fetch(isResend ? "/api/auth/resend-registration-otp" : "/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isResend
            ? { email: normalizedEmail }
            : {
                name: name.trim(),
                email: normalizedEmail,
                phone: phone.trim() || undefined,
                password,
              }
        ),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        const retryAfter =
          typeof data?.retryAfter === "number" ? data.retryAfter : 0;
        if (retryAfter > 0) {
          setCooldownSec(retryAfter);
        }
        setError(data?.error || "Could not send verification code.");
        return;
      }

      setEmail(normalizedEmail);
      setStep("otp");
      setOtp("");
      setCooldownSec(
        typeof data?.cooldownSeconds === "number" ? data.cooldownSeconds : 60
      );
      setInfo(
        data?.message ||
          "A 6-digit verification code has been sent to your email."
      );
    } catch {
      setError("Network error while sending verification code.");
    } finally {
      setLoading(false);
      setResending(false);
    }
  }

  async function handleSignupSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading || resending) return;
    await requestOtp(false);
  }

  async function handleVerifySubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    setError(null);
    setInfo(null);

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: cleanOtp,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Verification failed.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while verifying your account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-[var(--bg)] px-4 py-12 sm:px-6 sm:py-16">
      <div className="w-full max-w-xl border border-[var(--line)] bg-[var(--surface-elevated)] p-6 shadow-[0_24px_70px_rgba(23,23,23,0.08)] sm:p-10">
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">
          W-Style Account
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-[var(--ink)] sm:text-4xl">
          {step === "form" ? "Create your account" : "Verify your email"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          {step === "form"
            ? "Enter your details to receive a 6-digit email verification code."
            : `Enter the 6-digit code sent to ${email}.`}
        </p>

        {error ? (
          <div
            role="alert"
            className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        ) : null}

        {info ? (
          <div
            role="status"
            className="mt-5 border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {info}
          </div>
        ) : null}

        {step === "form" ? (
          <form onSubmit={handleSignupSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="signup-name"
                className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--ink)]"
              >
                Full Name
              </label>
              <input
                id="signup-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-13 w-full border border-[var(--line-strong)] bg-transparent px-4 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--subtle)] hover:border-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10"
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--ink)]"
              >
                Email Address
              </label>
              <input
                id="signup-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-13 w-full border border-[var(--line-strong)] bg-transparent px-4 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--subtle)] hover:border-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10"
              />
            </div>

            <div>
              <label
                htmlFor="signup-phone"
                className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--ink)]"
              >
                Phone (Optional)
              </label>
              <input
                id="signup-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-13 w-full border border-[var(--line-strong)] bg-transparent px-4 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--subtle)] hover:border-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10"
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--ink)]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="signup-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-13 w-full border border-[var(--line-strong)] bg-transparent px-4 pr-12 text-sm text-[var(--ink)] outline-none transition-colors hover:border-[var(--muted)] focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[var(--muted)] transition-colors hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || resending}
              className="flex h-14 w-full items-center justify-center bg-[var(--ink)] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Sending code..." : "Continue & Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifySubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="signup-otp"
                className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--ink)]"
              >
                6-Digit Verification Code
              </label>
              <input
                id="signup-otp"
                name="otp"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                autoComplete="one-time-code"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="123456"
                className="mt-2 h-14 w-full border border-[var(--line-strong)] bg-transparent px-4 text-center text-xl font-bold tracking-[0.4em] text-[var(--ink)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10"
              />
            </div>

            <button
              type="submit"
              disabled={loading || resending}
              className="flex h-14 w-full items-center justify-center bg-[var(--ink)] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify & Create Account"}
            </button>

            <div className="flex items-center justify-between gap-3 pt-1 text-sm">
              <button
                type="button"
                disabled={loading || resending || cooldownSec > 0}
                onClick={() => requestOtp(true)}
                className="font-bold text-[var(--accent)] underline underline-offset-4 disabled:cursor-not-allowed disabled:text-[var(--subtle)]"
              >
                {resending
                  ? "Resending..."
                  : cooldownSec > 0
                    ? `Resend in ${cooldownSec}s`
                    : "Resend code"}
              </button>

              <button
                type="button"
                disabled={loading || resending}
                onClick={() => {
                  setStep("form");
                  setOtp("");
                  setError(null);
                  setInfo(null);
                }}
                className="font-semibold text-[var(--muted)] transition-colors hover:text-[var(--accent)] disabled:opacity-50"
              >
                Change email
              </button>
            </div>
          </form>
        )}

        <p className="mt-8 border-t border-[var(--line)] pt-6 text-center text-sm text-[var(--muted)]">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-[var(--accent)] underline underline-offset-4 transition-colors hover:text-[var(--ink)]">
            Log in
          </Link>
        </p>
        <button type="button" disabled style={{ opacity: 0.5, cursor: "not-allowed" }}
          
          className="mt-4 flex min-h-11 items-center justify-center border border-[var(--line)] text-xs font-semibold text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          Admin Dashboard
        </button>
      </div>
    </main>
  );
}



