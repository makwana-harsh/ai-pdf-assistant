import { useState, useCallback, useEffect, useRef } from "react"

export function usePagination(fetchPage, initialPage = 0, pageSize = 20) {
  const [items, setItems] = useState([])
  const [page, setPage] = useState(initialPage)
  const [hasMore, setHasMore] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const mountedRef = useRef(true)
  const loadingRef = useRef(false)

  const load = useCallback(async (pageNum, append = false) => {
    if (loadingRef.current) return
    loadingRef.current = true
    setLoading(true)
    setError(null)
    try {
      const result = await fetchPage(pageNum, pageSize)
      if (!mountedRef.current) return
      const newItems = result.items || result.chats || result.messages || []
      setItems((prev) => (append ? [...prev, ...newItems] : newItems))
      setHasMore(result.hasMore ?? result.has_more ?? false)
      setPage(pageNum)
    } catch (err) {
      if (!mountedRef.current) return
      setError(err.message)
    } finally {
      loadingRef.current = false
      if (mountedRef.current) setLoading(false)
    }
  }, [fetchPage, pageSize])

  const loadMore = useCallback(() => {
    if (!hasMore || loading) return
    load(page + 1, true)
  }, [page, hasMore, loading, load])

  const reset = useCallback(() => {
    setItems([])
    setPage(initialPage)
    setHasMore(true)
    setError(null)
  }, [initialPage])

  useEffect(() => {
    mountedRef.current = true
    Promise.resolve().then(() => {
      if (mountedRef.current) return load(initialPage)
    })
    return () => { mountedRef.current = false }
  }, [initialPage, load])

  return { items, page, hasMore, loading, error, load, loadMore, reset, setItems }
}
