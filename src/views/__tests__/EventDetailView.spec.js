import { describe, it, expect, beforeEach, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import EventDetailView from '@/views/EventDetailView.vue'
import { useAuthStore } from '@/stores/auth'
import { eventApi, orderApi } from '@/api'

vi.mock('@/api', () => ({
  eventApi: {
    detail: vi.fn(),
  },
  orderApi: {
    create: vi.fn(),
  },
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
  },
}))

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div />' } },
      { path: '/events/:id', name: 'event-detail', component: EventDetailView },
      { path: '/tickets', name: 'my-tickets', component: { template: '<div />' } },
      { path: '/login', name: 'login', component: { template: '<div />' } },
    ],
  })
}

const sampleEvent = {
  id: 'ev-1',
  title: '午夜噪音祭 Vol.7',
  organizerName: '奇想音樂工作室',
  description: '現場演出測試',
  venue: 'Zepp New Taipei',
  city: '台北',
  category: '音樂演出',
  startAt: '2099-01-18T19:30:00+08:00',
  endAt: '2099-01-18T22:30:00+08:00',
  saleEndAt: null,
  ticketTypes: [
    { id: 'tier-1', name: '早鳥搖滾票', price: 1200, totalStock: 10, remainingStock: 5 },
  ],
}

describe('EventDetailView', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('下單成功後背景重新載入失敗時，保留原畫面與成功訂單資訊', async () => {
    const router = makeRouter()
    await router.push('/events/ev-1')
    await router.isReady()

    const auth = useAuthStore()
    auth.token = 'fake-jwt'
    auth.user = { id: 'u1', role: 'member', name: '測試會員' }

    vi.mocked(eventApi.detail)
      .mockResolvedValueOnce({ data: sampleEvent })
      .mockRejectedValueOnce(new Error('Network Error'))
    vi.mocked(orderApi.create).mockResolvedValueOnce({
      data: {
        orderId: 'order-uuid',
        orderNumber: 'ORD-20270105-7K3M9Q',
        quantity: 1,
        totalAmount: 1200,
        status: 'paid',
      },
    })

    const wrapper = mount(EventDetailView, {
      global: { plugins: [router] },
    })
    await flushPromises()

    await wrapper.find('button.btn-primary.btn-lg').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('購票成功')
    expect(wrapper.text()).toContain('ORD-20270105-7K3M9Q')
    expect(wrapper.text()).not.toContain('活動詳情載入失敗')

    // 成功後收起選票區，避免誤按再買一次
    expect(wrapper.find('button.btn-primary.btn-lg').exists()).toBe(false)
    expect(wrapper.find('input[type="radio"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('前往我的票夾')

    await wrapper
      .findAll('button')
      .find((b) => b.text() === '再買一筆')
      .trigger('click')
    expect(wrapper.find('button.btn-primary.btn-lg').exists()).toBe(true)
    expect(orderApi.create).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['已停止售票', { saleEndAt: '2020-01-01T00:00:00+08:00' }],
    ['活動已結束', { startAt: '2020-01-01T10:00:00+08:00', endAt: '2020-01-01T12:00:00+08:00' }],
  ])('%s時停用票種與購票按鈕', async (label, override) => {
    const router = makeRouter()
    await router.push('/events/ev-1')
    await router.isReady()
    vi.mocked(eventApi.detail).mockResolvedValueOnce({ data: { ...sampleEvent, ...override } })

    const wrapper = mount(EventDetailView, { global: { plugins: [router] } })
    await flushPromises()

    const buyBtn = wrapper.find('button.btn-primary.btn-lg')
    expect(buyBtn.text()).toBe(label)
    expect(buyBtn.attributes('disabled')).toBeDefined()
    expect(wrapper.find('input[type="radio"]').attributes('disabled')).toBeDefined()
  })

  it('下單回 409 庫存不足時，背景更新庫存並保留錯誤訊息', async () => {
    const router = makeRouter()
    await router.push('/events/ev-1')
    await router.isReady()

    const auth = useAuthStore()
    auth.token = 'fake-jwt'
    auth.user = { id: 'u1', role: 'member', name: '測試會員' }

    const updatedEvent = {
      ...sampleEvent,
      ticketTypes: [
        { id: 'tier-1', name: '早鳥搖滾票', price: 1200, totalStock: 10, remainingStock: 0 },
      ],
    }

    vi.mocked(eventApi.detail)
      .mockResolvedValueOnce({ data: sampleEvent })
      .mockResolvedValueOnce({ data: updatedEvent })

    const err409 = {
      response: { status: 409, data: { message: '票券剩餘庫存不足', code: 'OUT_OF_STOCK' } },
    }
    vi.mocked(orderApi.create).mockRejectedValueOnce(err409)

    const wrapper = mount(EventDetailView, {
      global: { plugins: [router] },
    })
    await flushPromises()

    await wrapper.find('button.btn-primary.btn-lg').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('票券剩餘庫存不足')
    expect(wrapper.text()).toContain('已售罄')
  })
})
