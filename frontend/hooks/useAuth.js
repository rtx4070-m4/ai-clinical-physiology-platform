import { useState, useEffect, useCallback } from 'react'
import Cookies from 'js-cookie'
import { authAPI } from '../lib/api'

export function useAuth() {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedUser = Cookies.get('user')
    if (storedUser) {
      try { setUser(JSON.parse(storedUser)) } catch {}
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (email, password) => {
    const { data } = await authAPI.login({ email, password })
    Cookies.set('token', data.access_token, { expires: 1 })
    Cookies.set('user',  JSON.stringify(data.user), { expires: 1 })
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(() => {
    Cookies.remove('token')
    Cookies.remove('user')
    setUser(null)
    window.location.href = '/login'
  }, [])

  const register = useCallback(async (payload) => {
    await authAPI.register(payload)
  }, [])

  return { user, loading, login, logout, register }
}
