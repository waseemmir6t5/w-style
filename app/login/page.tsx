"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <main className="min-h-[calc(100vh-80px)] bg-[#F4F0E8] px-4 py-10 sm:px-6 lg:py-16">
      <div className="mx-auto grid min-h-[680px] max-w-6xl overflow-hidden rounded-sm border border-[#DDD7CC] bg-[#FFFDF8] shadow-[0_24px_70px_rgba(23,23,23,0.10)] lg:grid-cols-2">

        <section className="relative flex min-h-[300px] flex-col justify-between overflow-hidden bg-[#242321] p-8 text-white sm:p-12 lg:min-h-full lg:p-14">
          <div className="pointer-events-none absolute -right-28 top-20 h-80 w-80 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-16 top-32 h-56 w-56 rounded-full border border-white/10" />

          <div className="relative z-10">
            <Link href="/" className="inline-block text-xl font-black tracking-[0.22em]">
              W-STYLE<span className="text-[#A52B32]">.</span>
            </Link>
            <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-white/50">
              Modern menswear
            </p>
          </div>

          <div className="relative z-10 my-12 max-w-lg">
            <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.3em] text-[#C5A58B]">
              Confidence in every detail
            </p>
            <h2 className="text-4xl font-black uppercase leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Made for
              <br />
              the way
              <br />
              <span className="text-[#C5A58B]">you move.</span>
            </h2>
            <p className="mt-7 max-w-sm text-sm leading-7 text-white/65">
              Discover considered essentials and modern menswear designed to make everyday dressing feel effortless.
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5">
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/50">
              W-STYLE / EST. FOR EVERYDAY
            </span>
            <span className="h-1 w-12 bg-[#A52B32]" />
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16">
          <div className="w-full max-w-md">

            <div className="mb-10">
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.25em] text-[#A52B32]">
                Welcome back
              </p>
              <h1 className="text-4xl font-black tracking-tight text-[#171717] sm:text-5xl">
                Sign in<span className="text-[#A52B32]">.</span>
              </h1>
              <p className="mt-4 text-sm leading-6 text-[#6A655E]">
                Access your account to manage orders and continue your W-Style experience.
              </p>
            </div>

            {error && (
              <div role="alert" aria-live="polite" className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="login-email" className="mb-2 block text-xs font-bold uppercase tracking-wider text-[#393631]">
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-13 w-full border border-[#CFC8BC] bg-transparent px-4 text-sm text-[#171717] outline-none transition-colors placeholder:text-[#A49C90] hover:border-[#8A8177] focus:border-[#A52B32] focus:ring-2 focus:ring-[#A52B32]/10"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-[#393631]">
                    Password
                  </label>
                  <Link href="/forgot-password" className="text-xs font-semibold text-[#6A655E] underline decoration-[#CFC8BC] underline-offset-4 transition-colors hover:text-[#A52B32]">
                    Forgot password?
                  </Link>
                </div>

                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="h-13 w-full border border-[#CFC8BC] bg-transparent px-4 pr-12 text-sm text-[#171717] outline-none transition-colors placeholder:text-[#A49C90] hover:border-[#8A8177] focus:border-[#A52B32] focus:ring-2 focus:ring-[#A52B32]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#6A655E] transition-colors hover:text-[#A52B32] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#A52B32]"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group flex h-14 w-full items-center justify-center gap-3 bg-[#171717] px-6 text-xs font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#A52B32] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A52B32] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign in to your account"}
                {!loading && <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />}
              </button>
            </form>

            <div className="my-8 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#DDD7CC]" />
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#A49C90]">New here?</span>
              <div className="h-px flex-1 bg-[#DDD7CC]" />
            </div>

            <Link
              href="/signup"
              className="flex h-13 w-full items-center justify-center border border-[#BDB4A7] text-xs font-bold uppercase tracking-[0.16em] text-[#171717] transition-colors hover:border-[#171717] hover:bg-[#EEEAE1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A52B32]"
            >
              Create your W-Style account
            </Link>

            <div className="mt-8 flex items-center justify-center gap-2 text-[#777168]">
              <ShieldCheck size={16} />
              <span className="text-[10px] font-medium tracking-wide">
                Secure account access
              </span>
            </div>

            <p className="mt-8 text-center text-[10px] leading-5 text-[#A49C90]">
              By signing in, you continue to use W-Style under our applicable account and privacy policies.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

