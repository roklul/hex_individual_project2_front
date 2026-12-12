import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import router from '@/router'
import { useAuthStore } from '@/stores/auth'

describe('router navigation guard', () => {
  beforeEach(async () => {
    localStorage.clear()
    setActivePinia(createPinia())
    await router.push('/')
  })

  it('未登入進入我的票夾會導向登入頁並帶 redirect', async () => {
    await router.push('/tickets')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/tickets')
  })

  it('會員不能進主辦方後台', async () => {
    const auth = useAuthStore()
    auth.token = 'fake'
    auth.user = { role: 'member' }
    await router.push('/organizer/scan')
    expect(router.currentRoute.value.name).toBe('home')
  })

  it('主辦方可以進掃碼驗票頁', async () => {
    const auth = useAuthStore()
    auth.token = 'fake'
    auth.user = { role: 'organizer' }
    await router.push('/organizer/scan')
    expect(router.currentRoute.value.name).toBe('organizer-scan')
  })
})
