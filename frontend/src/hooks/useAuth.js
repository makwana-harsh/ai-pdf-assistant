import { useState, useEffect, useCallback } from "react"
import { api } from "@/lib/api"
import { navigateTo } from "@/router"

export function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadMe = useCallback(async () => {
    try {
      const u = await api.me()
      setUser(u)
    } catch (err) {
      if (err.status === 401) {
        setUser(null)
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) return loadMe()
    })
    return () => { active = false }
  }, [loadMe])

  const login = useCallback(async (credentials) => {
    const u = await api.login(credentials)
    setUser(u.user || u)
    navigateTo("/")
    return u
  }, [])

  const register = useCallback(async (data) => {
    await api.register(data)
    navigateTo("/login")
  }, [])

  const logout = useCallback(async () => {
    await api.logout()
    setUser(null)
    navigateTo("/login")
  }, [])

  return { user, loading, error, login, register, logout, refetch: loadMe }
}
