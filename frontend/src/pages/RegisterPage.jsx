import { useState } from "react";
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
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white border border-[#E5DED3] rounded-2xl p-6 sm:p-8">
        <div className="mb-6">
          <p className="font-display text-lg font-extrabold tracking-tight text-[#1C1A17]">
            Stage<span className="text-[#C85A32]">Pass</span>
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#1C1A17] mt-3">
            Create your account
          </h1>
          <p className="text-sm text-[#524B42] mt-1">
            Register with your email and an 8+ character password.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="register-name"
              className="block text-sm font-semibold text-[#1C1A17] mb-1.5"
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
              className="w-full min-h-[44px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3.5 text-sm text-[#1C1A17] focus:outline-none focus:border-[#C85A32]"
            />
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-sm font-semibold text-[#1C1A17] mb-1.5"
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
              className="w-full min-h-[44px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3.5 text-sm text-[#1C1A17] focus:outline-none focus:border-[#C85A32]"
            />
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-sm font-semibold text-[#1C1A17] mb-1.5"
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
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#524B42]">
          Already have an account?{" "}
          <button
            type="button"
            onClick={() => onNavigate("/login")}
            className="font-semibold text-[#B24C27] hover:underline cursor-pointer"
          >
            Sign in
          </button>
        </p>
      </div>
    </main>
  );
}
