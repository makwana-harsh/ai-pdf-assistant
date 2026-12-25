import { useState, useCallback } from "react"
import { api, ApiError } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowRight, Sparkles } from "lucide-react"

export function RegisterPage({ onNavigate, notice, authError }) {
  const [form, setForm] = useState({ name: "", username: "", email: "", password: "" })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault()
    setError("")
    setBusy(true)
    try {
      await api.register(form)
      if (onNavigate) onNavigate("/login", { notice: "Account created. Sign in to continue." })
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : requestError.message
      setError(msg)
    } finally {
      setBusy(false)
    }
  }, [form, onNavigate])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md space-y-6 animate-[fade-in_0.3s_ease-out]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-ink" />
          <span className="text-lg font-bold text-ink tracking-tight">Folio<span className="text-accent">.</span></span>
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-bold text-ink tracking-tight">Create your account</h2>
          <p className="text-xs text-inkSecondary">Start a workspace for the documents you want to understand.</p>
        </div>

        {notice && (
          <div className="rounded-md border border-successBorder bg-successBg p-2 text-[10px] text-success">
            {notice}
          </div>
        )}
        {authError && (
          <div className="rounded-md border border-errorBorder bg-errorBg p-2 text-[10px] text-error">
            {authError}
          </div>
        )}
        {error && (
          <div className="rounded-md border border-errorBorder bg-errorBg p-2 text-[10px] text-error">
            {error}
          </div>
        )}

        <form className="space-y-3" onSubmit={handleSubmit}>
          <label className="label">Your name</label>
          <Input
            autoComplete="name"
            name="name"
            placeholder="e.g. Alex Morgan"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />

          <label className="label">Username</label>
          <Input
            autoComplete="username"
            name="username"
            placeholder="e.g. alex_morgan"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            minLength={3}
            maxLength={30}
            pattern="[A-Za-z0-9_]+"
            required
          />
          <p className="text-[10px] text-inkMuted">3–30 characters; letters, numbers, underscores.</p>

          <label className="label">Email address</label>
          <Input
            autoComplete="email"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />

          <label className="label">Password</label>
          <Input
            autoComplete="new-password"
            name="password"
            type="password"
            placeholder="Choose a password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />

          <Button type="submit" disabled={busy} variant="accent" className="w-full">
            {busy ? <><ArrowRight className="h-3 w-3 animate-spin" /> Creating account…</> : <><ArrowRight size={14} /> Create account</>}
          </Button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[10px] text-inkMuted">
          Already have an account?
          <button onClick={() => onNavigate("/login")} className="text-accent font-medium hover:underline">
            Sign in
          </button>
        </div>
        <p className="text-[10px] text-inkMuted text-center">Your workspace is personal. Your documents stay yours.</p>
      </div>
    </div>
  )
}
