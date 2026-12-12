import { useState } from "react";
import Logo from "../components/Logo";
import { useAuth } from "../lib/auth";

export default function RegisterPage({ onNavigate, onRegistered }) {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) {
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await register(name.trim(), email.trim(), password);
      onRegistered("Account created! Please sign in.");
    } catch (err) {
      setError(err?.message || "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-[1020px] bg-white border border-[#d9ece4] rounded-[28px] overflow-hidden grid grid-cols-1 md:grid-cols-2 shadow-[0_24px_46px_-16px_rgba(6,60,52,0.28)]">
        {/* Left Brand Panel */}
        <section className="relative art-concert p-8 sm:p-10 text-white flex flex-col justify-between min-h-[260px] md:min-h-[540px] overflow-hidden">
          <div aria-hidden="true" className="stage-beam stage-beam-a" />
          <div aria-hidden="true" className="stage-beam stage-beam-b" />
          <div aria-hidden="true" className="art-veil absolute inset-0" />

          <div className="relative z-10">
            <Logo dark size="lg" />
          </div>

          <div className="relative z-10 my-8 space-y-4">
            <h1 className="text-3xl sm:text-[40px] font-extrabold leading-[1.08] tracking-tight">
              Your seat is waiting.
            </h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed max-w-md">
              Concerts, conferences, derby days and opening nights — booked in
              under a minute, no queues, no chaos.
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-3 pt-4 border-t border-white/20 text-xs">
            <div>
              <p className="font-bold text-sm text-white">4 Categories</p>
              <p className="text-white/75">Curated live</p>
            </div>
            <div>
              <p className="font-bold text-sm text-white">Live seat counts</p>
              <p className="text-white/75">Atomic locking</p>
            </div>
            <div>
              <p className="font-bold text-sm text-white">60s To book</p>
              <p className="text-white/75">Instant pass</p>
            </div>
          </div>
        </section>

        {/* Right Form Panel */}
        <section className="p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#0d2622]">
              Create your account
            </h2>
            <p className="text-sm text-[#5f7a73] mt-1">
              Register with your email and an 8+ character password.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="register-name"
                className="block text-sm font-semibold text-[#0d2622] mb-1.5"
              >
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                required
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aryan Patel"
                className="w-full h-[52px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-4 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20"
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-semibold text-[#0d2622] mb-1.5"
              >
                Email
              </label>
              <input
                id="register-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-[52px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-4 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20"
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="block text-sm font-semibold text-[#0d2622] mb-1.5"
              >
                Password
              </label>
              <input
                id="register-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full h-[52px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-4 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e] focus:ring-2 focus:ring-[#0f766e]/20"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-[14px] bg-[#ffe9e2] border border-[#b3261e]/25 px-4 py-3 text-sm text-[#b3261e]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-[54px] rounded-[14px] bg-[#ff6b4a] hover:bg-[#e8502f] text-white text-sm font-bold transition-colors disabled:bg-[#d9ece4] disabled:text-[#33524c] cursor-pointer"
            >
              {submitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#5f7a73]">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => onNavigate("/login")}
              className="font-semibold text-[#e8502f] hover:underline cursor-pointer"
            >
              Sign in
            </button>
          </p>
        </section>
      </div>
    </main>
  );
}
