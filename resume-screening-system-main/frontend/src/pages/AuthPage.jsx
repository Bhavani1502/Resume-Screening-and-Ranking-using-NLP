// frontend/src/pages/AuthPage.jsx
import { useState } from "react"
import { useAuth } from "../context/AuthContext"
import { login, signup } from "../api"

export default function AuthPage() {
  const { saveSession } = useAuth()
  const [mode, setMode]       = useState("login")
  const [error, setError]     = useState("")
  const [loading, setLoading] = useState(false)
  const [form, setForm]       = useState({
    full_name: "", email: "", password: "", confirm_password: "", role: "recruiter"
  })

  function update(e) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
    setError("")
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")

    if (mode === "signup") {
      if (!form.full_name.trim()) return setError("Full name is required.")
      if (form.password.length < 6) return setError("Password must be at least 6 characters.")
      if (form.password !== form.confirm_password) return setError("Passwords do not match.")
    }

    setLoading(true)
    try {
      const fn   = mode === "login" ? login : signup
      const body = mode === "login"
        ? { email: form.email, password: form.password }
        : { full_name: form.full_name, email: form.email, password: form.password, role: form.role }

      const res = await fn(body)
      if (!res.data.success) throw new Error(res.data.error || "Something went wrong.")
      saveSession(res.data.token, res.data.user)
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Something went wrong.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl shadow-2xl mb-4 ring-4 ring-blue-500/30">
            <svg className="w-9 h-9 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Resume Screening System</h1>
          <p className="text-blue-300 text-sm mt-1">
            {mode === "login" ? "Welcome back — sign in to continue" : "Create your account"}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl px-8 py-10">

          {/* Tabs */}
          <div className="flex rounded-xl bg-black/20 p-1 mb-8">
            {["login", "signup"].map(m => (
              <button key={m} onClick={() => { setMode(m); setError("") }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200
                  ${mode === m ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30" : "text-blue-300 hover:text-white"}`}>
                {m === "login" ? "Sign In" : "Sign Up"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            {mode === "signup" && (
              <div>
                <label className="block text-sm font-medium text-blue-200 mb-1.5">Full Name</label>
                <input name="full_name" type="text" value={form.full_name} onChange={update}
                  placeholder="Jane Smith" required
                  className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/30
                             text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-blue-200 mb-1.5">Email Address</label>
              <input name="email" type="email" value={form.email} onChange={update}
                placeholder="you@company.com" required
                className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/30
                           text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
            </div>

            <div>
              <label className="block text-sm font-medium text-blue-200 mb-1.5">Password</label>
              <input name="password" type="password" value={form.password} onChange={update}
                placeholder={mode === "signup" ? "At least 6 characters" : "••••••••"} required
                className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/30
                           text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
            </div>

            {mode === "signup" && (
              <>
                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-1.5">Confirm Password</label>
                  <input name="confirm_password" type="password" value={form.confirm_password} onChange={update}
                    placeholder="Re-enter password" required
                    className="w-full px-4 py-2.5 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/30
                               text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-1.5">Role</label>
                  <select name="role" value={form.role} onChange={update}
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-800 border border-white/20 text-white
                               text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                    <option value="recruiter">Recruiter</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </>
            )}

            {error && (
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-4 py-3 rounded-lg">
                <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/50 text-white font-semibold
                         rounded-lg transition-colors duration-200 shadow-lg shadow-blue-600/30 mt-2
                         focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-transparent">
              {loading
                ? <span className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                    {mode === "login" ? "Signing in…" : "Creating account…"}
                  </span>
                : (mode === "login" ? "Sign In" : "Create Account")}
            </button>
          </form>

          <p className="text-center text-sm text-blue-300/70 mt-6">
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError("") }}
              className="text-blue-400 font-semibold hover:text-white transition-colors">
              {mode === "login" ? "Sign up" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}