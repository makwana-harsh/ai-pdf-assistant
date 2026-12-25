import { useState, useCallback } from "react"
import { api, ApiError } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ArrowRight, Sparkles } from "lucide-react"

export function LoginPage({ onNavigate, onAuthenticated, notice, authError }) {
  const [form, setForm] = useState({ username: "", password: "" })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault()
    setError("")
    setBusy(true)
    try {
      const result = await api.login({ username: form.username, password: form.password })
      onAuthenticated(result.user)
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : requestError.message
      setError(msg)
    } finally {
      setBusy(false)
    }
  }, [form.username, form.password, onAuthenticated])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md space-y-6 animate-[fade-in_0.3s_ease-out]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-ink" />
          <span className="text-lg font-bold text-ink tracking-tight">Folio<span className="text-accent">.</span></span>
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-bold text-ink tracking-tight">Welcome back.</h2>
          <p className="text-xs text-inkSecondary">Sign in to pick up where you left off.</p>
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
          <label className="label">Username</label>
          <Input
            autoComplete="username"
            name="username"
            placeholder="Your username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            required
          />
          <p className="text-[10px] text-inkMuted">Existing accounts can also sign in with email.</p>

          <label className="label">Password</label>
          <Input
            autoComplete="current-password"
            name="password"
            type="password"
            placeholder="Your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
          />

          <Button type="submit" disabled={busy} variant="accent" className="w-full">
            {busy ? <><ArrowRight className="h-3 w-3 animate-spin" /> Signing in…</> : <><ArrowRight size={14} /> Sign in</>}
          </Button>
        </form>

        <div className="flex items-center justify-center gap-1.5 text-[10px] text-inkMuted">
          New to Folio?
          <button onClick={() => onNavigate("/register")} className="text-accent font-medium hover:underline">
            Create an account
          </button>
        </div>
        <p className="text-[10px] text-inkMuted text-center">Your workspace is personal. Your documents stay yours.</p>
      </div>
    </div>
  )
}
