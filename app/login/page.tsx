"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Invalid credentials.");
        return;
      }
      const target = data.user?.role === "admin" ? "/admin" : "/dashboard";
      router.push(target);
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-store py-16 max-w-md">
      <form onSubmit={handleSubmit} className="border border-[#e5e5e0] p-7 space-y-5">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-widest text-[#5b6168]">Account</p>
          <h1 className="text-2xl font-bold">Sign in to W-Style</h1>
        </div>

        {error && (
          <div role="alert" className="p-3 text-xs bg-red-50 border border-red-200 text-red-800">
            {error}
          </div>
        )}

        <label className="block space-y-1 text-xs font-medium">
          <span>Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium">
          <span>Password</span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
          />
        </label>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <p className="text-xs text-[#5b6168] text-center">
          New to W-Style?{" "}
          <Link href="/signup" className="text-[#111315] font-semibold underline">
            Create an account
          </Link>
        </p>
              <div className="mt-3 text-right">
          <Link href="/forgot-password" className="text-xs font-medium text-[#5b6168] underline hover:text-[#111315]">
            Forgot password?
          </Link>
        </div>
      </form>
    </div>
  );
}