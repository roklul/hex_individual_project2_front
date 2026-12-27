import { describe, it, expect, beforeEach, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import OrganizerDashboardView from '@/views/organizer/OrganizerDashboardView.vue'
import { organizerApi } from '@/api'

vi.mock('@/api', () => ({
  organizerApi: {
    events: vi.fn(),
    eventDetail: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
  },
}))

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/organizer', name: 'organizer', component: OrganizerDashboardView },
      { path: '/organizer/scan', name: 'organizer-scan', component: { template: '<div />' } },
    ],
  })
}

describe('OrganizerDashboardView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('API 失敗時顯示錯誤與重試按鈕，不顯示假資料', async () => {
    const router = makeRouter()
    await router.push('/organizer')
    await router.isReady()

    vi.mocked(organizerApi.events).mockRejectedValueOnce(new Error('Network Error'))

    const wrapper = mount(OrganizerDashboardView, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('活動列表載入失敗')
    expect(wrapper.text()).toContain('重試')
    expect(wrapper.text()).not.toContain('午夜噪音祭')
  })

  it('點下架先顯示頁面內確認對話框，確認後才呼叫 updateEvent 下架', async () => {
    const router = makeRouter()
    await router.push('/organizer')
    await router.isReady()

    vi.mocked(organizerApi.events)
      .mockResolvedValueOnce({
        data: [
          {
            id: 'ev-1',
            title: '測試音樂會',
            startAt: '2027-02-01T19:00:00+08:00',
            status: 'published',
            ticketTypes: [
              { id: 't1', name: '一般票', price: 500, totalStock: 50, remainingStock: 40 },
            ],
          },
        ],
      })
      .mockResolvedValueOnce({ data: [] })
    vi.mocked(organizerApi.updateEvent).mockResolvedValueOnce({
      data: { id: 'ev-1', status: 'closed' },
    })

    const wrapper = mount(OrganizerDashboardView, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('已上架')
    expect(wrapper.text()).toContain('已售 10 ／ 50 張')

    const closeBtn = wrapper.findAll('button').find((b) => b.text() === '下架')
    await closeBtn.trigger('click')

    // 尚未按確認前，不應呼叫 updateEvent
    expect(organizerApi.updateEvent).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('確定要下架「測試音樂會」嗎？')

    const confirmBtn = wrapper.findAll('button').find((b) => b.text() === '確認下架')
    await confirmBtn.trigger('click')
    await flushPromises()

    expect(organizerApi.updateEvent).toHaveBeenCalledWith('ev-1', { status: 'closed' })
  })
})
