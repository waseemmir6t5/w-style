"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<"email" | "otp" | "password" | "done">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Failed to send OTP");
      if (data.devOtp) setDevOtp(data.devOtp);
      setStep("otp");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Invalid OTP");
      setResetToken(data.resetToken);
      setStep("password");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, resetToken, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Password reset failed");
      setStep("done");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-80px)] items-center justify-center bg-[var(--bg)] px-4 py-12 sm:px-6 sm:py-16">
      <div className="w-full max-w-lg border border-[var(--line)] bg-[var(--surface-elevated)] p-6 shadow-[0_24px_70px_rgba(23,23,23,0.08)] sm:p-10">
        <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[var(--accent)]">Account Recovery</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-[var(--ink)] sm:text-4xl">Forgot Password</h1>

        {error && (
          <div className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {step === "email" && (
          <form onSubmit={handleRequestOtp} className="mt-8 space-y-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
              Email Address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-2 h-13 w-full border border-[var(--line-strong)] bg-transparent px-4 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10"
                placeholder="you@example.com"
              />
            </label>
            <button
              disabled={loading}
              className="flex h-14 w-full items-center justify-center bg-[var(--ink)] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Sending OTP..." : "Send Email OTP"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="mt-8 space-y-5">
            {devOtp && (
              <p className="border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                Local dev OTP: <strong>{devOtp}</strong>
              </p>
            )}
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
              6-Digit Email OTP
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="mt-2 h-14 w-full border border-[var(--line-strong)] bg-transparent px-4 text-center text-xl font-bold tracking-[0.4em] text-[var(--ink)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10"
                placeholder="123456"
              />
            </label>
            <button
              disabled={loading}
              className="flex h-14 w-full items-center justify-center bg-[var(--ink)] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </form>
        )}

        {step === "password" && (
          <form onSubmit={handleResetPassword} className="mt-8 space-y-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
              New Password (min 8 chars)
              <input
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-2 h-13 w-full border border-[var(--line-strong)] bg-transparent px-4 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/10"
              />
            </label>
            <button
              disabled={loading}
              className="flex h-14 w-full items-center justify-center bg-[var(--ink)] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="mt-8 space-y-5">
            <p className="text-sm text-[#141414]">Password reset complete. You can now sign in.</p>
            <Link
              href="/login"
              className="flex h-14 w-full items-center justify-center bg-[var(--ink)] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[var(--accent)]"
            >
              Go to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}