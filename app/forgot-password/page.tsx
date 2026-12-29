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
    <div className="container-store py-16 max-w-md">
      <div className="border border-[#e5e5e0] bg-white p-8">
        <p className="text-xs uppercase tracking-widest text-[#5b6168]">Account Recovery</p>
        <h1 className="mt-2 text-2xl font-semibold text-[#111315]">Forgot Password</h1>

        {error && (
          <div className="mt-4 border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        {step === "email" && (
          <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-[#111315]">
              Email Address
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full border border-[#d4d4ce] px-3 py-2 text-sm"
                placeholder="you@example.com"
              />
            </label>
            <button
              disabled={loading}
              className="w-full bg-[#111315] py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? "Sending OTP..." : "Send Email OTP"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            {devOtp && (
              <p className="border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Local dev OTP: <strong>{devOtp}</strong>
              </p>
            )}
            <label className="block text-sm font-medium text-[#111315]">
              6-Digit Email OTP
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="mt-1 w-full border border-[#d4d4ce] px-3 py-2 text-sm tracking-widest"
                placeholder="123456"
              />
            </label>
            <button
              disabled={loading}
              className="w-full bg-[#111315] py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </form>
        )}

        {step === "password" && (
          <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-[#111315]">
              New Password (min 8 chars)
              <input
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full border border-[#d4d4ce] px-3 py-2 text-sm"
              />
            </label>
            <button
              disabled={loading}
              className="w-full bg-[#111315] py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-[#111315]">Password reset complete. You can now sign in.</p>
            <Link
              href="/login"
              className="block w-full bg-[#111315] py-2.5 text-center text-sm font-medium text-white"
            >
              Go to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}