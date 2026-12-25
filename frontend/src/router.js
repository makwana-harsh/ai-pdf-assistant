import { useState, useEffect } from "react"

let listeners = []
let currentPath = window.location.pathname

export function navigateTo(path, options = {}) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, "", path)
    currentPath = path
  }
  currentPath = path
  listeners.forEach((fn) => fn(path, options))
}

export function useRouter() {
  const [pathname, setPathname] = useState(currentPath)

  useEffect(() => {
    const handler = (path) => setPathname(path)
    listeners.push(handler)
    const popHandler = () => setPathname(window.location.pathname)
    window.addEventListener("popstate", popHandler)
    return () => {
      listeners = listeners.filter((fn) => fn !== handler)
      window.removeEventListener("popstate", popHandler)
    }
  }, [])

  const navigate = (path, options = {}) => navigateTo(path, options)

  return { pathname, navigate }
}
