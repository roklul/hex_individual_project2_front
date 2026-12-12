import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '@/api'
import { tokenStorage } from '@/api/http'
import { ROLES } from '@/constants'

const USER_KEY = 'carnivaltix_user'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(tokenStorage.get())
  const user = ref(JSON.parse(localStorage.getItem(USER_KEY) || 'null'))

  const isLoggedIn = computed(() => Boolean(token.value))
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

  function logout() {
    token.value = null
    user.value = null
    tokenStorage.clear()
    localStorage.removeItem(USER_KEY)
  }

  return { token, user, isLoggedIn, role, isOrganizer, login, logout }
})
