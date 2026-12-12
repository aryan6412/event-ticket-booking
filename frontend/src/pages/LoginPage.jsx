import { useState } from "react";
import { useAuth } from "../lib/auth";

export default function LoginPage({ onNavigate, notice }) {
  const { login } = useAuth();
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
      await login(email.trim(), password);
      onNavigate("/events");
    } catch (err) {
      setError(err?.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white border border-[#E5DED3] rounded-2xl p-6 sm:p-8">
        <div className="mb-6">
          <p className="font-display text-lg font-extrabold tracking-tight text-[#1C1A17]">
            Stage<span className="text-[#C85A32]">Pass</span>
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1C1A17] mt-3">
            Sign in to book tickets
          </h1>
          <p className="text-sm text-[#524B42] mt-1">
            Access upcoming events and manage your bookings.
          </p>
        </div>

        {notice && (
          <p className="mb-4 rounded-xl bg-[#E5F2EA] border border-[#BBDAC6] px-3.5 py-2.5 text-sm text-[#164A2D]">
            {notice}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-semibold text-[#1C1A17] mb-1.5"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[44px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3.5 text-sm text-[#1C1A17] focus:outline-none focus:border-[#C85A32]"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-semibold text-[#1C1A17] mb-1.5"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full min-h-[44px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3.5 text-sm text-[#1C1A17] focus:outline-none focus:border-[#C85A32]"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[#FCEAE6] border border-[#F2C3B8] px-3.5 py-2.5 text-sm text-[#8F2A14]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-xl bg-[#C85A32] hover:bg-[#B24C27] text-white text-sm font-semibold disabled:bg-[#E5DED3] disabled:text-[#4B443B] cursor-pointer"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#524B42]">
          New here?{" "}
          <button
            type="button"
            onClick={() => onNavigate("/register")}
            className="font-semibold text-[#B24C27] hover:underline cursor-pointer"
          >
            Create an account
          </button>
        </p>
      </div>
    </main>
  );
}
