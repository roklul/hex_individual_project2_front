import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '@/api'
import { tokenStorage, USER_KEY } from '@/api/http'
import { ROLES } from '@/constants'

function isJwtExpired(token) {
  if (!token || typeof token !== 'string') return true
  const parts = token.split('.')
  if (parts.length !== 3) return false
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (typeof payload.exp === 'number') {
      return payload.exp * 1000 <= Date.now()
    }
    return false
  } catch {
    return false
  }
}

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const storedToken = tokenStorage.get()
  const validToken = storedToken && !isJwtExpired(storedToken) ? storedToken : null
  const storedUser = validToken ? loadStoredUser() : null

  if (storedToken && (!validToken || !storedUser)) {
    tokenStorage.clear()
    localStorage.removeItem(USER_KEY)
  }

  const token = ref(storedUser ? validToken : null)
  const user = ref(storedUser)

  const isLoggedIn = computed(() => Boolean(token.value && user.value))
  const role = computed(() => user.value?.role ?? null)
  const isOrganizer = computed(() => role.value === ROLES.ORGANIZER)

  function setSession(payload) {
    token.value = payload.token
    user.value = payload.user
    tokenStorage.set(payload.token)
    localStorage.setItem(USER_KEY, JSON.stringify(payload.user))
  }

  async function login(credentials) {
    const { data } = await authApi.login(credentials)
    setSession(data)
    return data.user
  }

  async function register(payload) {
    const { data } = await authApi.register(payload)
    if (data?.token && data?.user) {
      setSession(data)
    }
    return data
  }

  function logout() {
    token.value = null
    user.value = null
    tokenStorage.clear()
    localStorage.removeItem(USER_KEY)
  }

  return { token, user, isLoggedIn, role, isOrganizer, login, register, logout }
})
