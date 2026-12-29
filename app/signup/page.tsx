"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Could not create account.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-store py-16 max-w-md">
      <form onSubmit={handleSubmit} className="border border-[#e5e5e0] p-7 space-y-5">
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-widest text-[#5b6168]">Account</p>
          <h1 className="text-2xl font-bold">Create Customer Account</h1>
        </div>

        {error && (
          <div role="alert" className="p-3 text-xs bg-red-50 border border-red-200 text-red-800">
            {error}
          </div>
        )}

        <label className="block space-y-1 text-xs font-medium">
          <span>Full Name *</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium">
          <span>Email *</span>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium">
          <span>Mobile Number</span>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03001234567"
            className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
          />
        </label>

        <label className="block space-y-1 text-xs font-medium">
          <span>Password (min 8 chars) *</span>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-[#e5e5e0] px-3 py-2.5 text-sm outline-none focus:border-[#111315]"
          />
        </label>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? "Creating account..." : "Create Account"}
        </button>

        <p className="text-xs text-[#5b6168] text-center">
          Already registered?{" "}
          <Link href="/login" className="text-[#111315] font-semibold underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}