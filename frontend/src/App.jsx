import { useEffect, useState } from "react"
import { useRouter } from "@/router"
import { api, ApiError } from "@/lib/api"
import { LoginPage } from "@/pages/Login"
import { RegisterPage } from "@/pages/Register"
import { Dashboard } from "@/pages/Dashboard"
import { Loader2 } from "lucide-react"

export default function App() {
  const { pathname, navigate } = useRouter()
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [notice, setNotice] = useState("")
  const [authError, setAuthError] = useState("")

  useEffect(() => {
    let mounted = true
    api.me()
      .then((currentUser) => {
        if (mounted) setUser(currentUser)
      })
      .catch((requestError) => {
        if (mounted && !(requestError instanceof ApiError && requestError.status === 401)) {
          setAuthError(`Could not connect: ${requestError.message}`)
        }
      })
      .finally(() => {
        if (mounted) setAuthLoading(false)
      })
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (user && (pathname === "/login" || pathname === "/register")) {
      window.history.replaceState({}, "", "/")
      navigate("/")
    } else if (!user && pathname !== "/login" && pathname !== "/register") {
      window.history.replaceState({}, "", "/login")
      navigate("/login")
    }
  }, [authLoading, user, pathname, navigate])

  const logout = async () => {
    try {
      await api.logout()
    } catch (requestError) {
      setAuthError(`Could not sign out: ${requestError.message}`)
    }
    setUser(null)
    navigate("/login")
  }

  const handleAuthenticated = (authenticatedUser) => {
    setUser(authenticatedUser)
    setNotice("")
    setAuthError("")
    window.history.replaceState({}, "", "/")
    navigate("/")
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-ink" />
          <p className="text-xs text-inkSecondary">Opening your workspace…</p>
        </div>
      </div>
    )
  }

  if (user) {
    return <Dashboard user={user} onLogout={logout} />
  }

  const mode = pathname === "/register" ? "register" : "login"
  return (
    <div className="relative min-h-screen bg-canvas">
      {mode === "login" ? (
        <LoginPage onNavigate={(p, options) => { setNotice(options?.notice || ""); navigate(p, options) }} onAuthenticated={handleAuthenticated} notice={notice} authError={authError} />
      ) : (
        <RegisterPage onNavigate={(p, options) => { setNotice(options?.notice || ""); navigate(p, options) }} notice={notice} authError={authError} />
      )}
    </div>
  )
}
