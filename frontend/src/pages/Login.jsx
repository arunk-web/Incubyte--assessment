import { useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";

export default function Login() {
  const { login } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const isLogin = mode === "login";
      const data = await api(isLogin ? "/auth/login" : "/auth/register", {
        method: "POST",
        body: isLogin ? { email: form.email, password: form.password } : form,
      });
      login(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const input = "mt-1 w-full rounded-xl border border-slate-300 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
        <div className="text-center">
          <div className="text-4xl">🎟️</div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="text-sm text-slate-500">Book tickets for the best events in town.</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === "register" && (
            <label className="block text-sm font-medium text-slate-700">Name
              <input className={input} required value={form.name} onChange={set("name")} />
            </label>
          )}
          <label className="block text-sm font-medium text-slate-700">Email
            <input type="email" className={input} required value={form.email} onChange={set("email")} />
          </label>
          <label className="block text-sm font-medium text-slate-700">Password
            <input type="password" className={input} required minLength={6} value={form.password} onChange={set("password")} />
          </label>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 py-3 font-semibold text-white shadow hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Please wait..." : mode === "login" ? "Log in" : "Register"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          {mode === "login" ? "New here?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setError("");
              setMode(mode === "login" ? "register" : "login");
            }}
            className="font-semibold text-indigo-600 hover:underline"
          >
            {mode === "login" ? "Create an account" : "Log in"}
          </button>
        </p>
      </div>
    </div>
  );
}
