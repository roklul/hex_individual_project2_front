import { describe, it, expect, beforeEach, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import MyTicketsView from '@/views/MyTicketsView.vue'
import TicketScanView from '@/views/organizer/TicketScanView.vue'
import { ticketApi } from '@/api'

vi.mock('@/api', () => ({
  ticketApi: {
    mine: vi.fn(),
    verify: vi.fn(),
  },
}))

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,MOCK_QR'),
  },
}))

vi.mock('vue-qrcode-reader', () => ({
  setZXingModuleOverrides: vi.fn(),
  QrcodeStream: {
    name: 'QrcodeStream',
    props: ['paused'],
    template: '<div class="mock-qr-stream" />',
  },
}))

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<div />' } },
      { path: '/tickets', name: 'my-tickets', component: MyTicketsView },
      { path: '/organizer/scan', name: 'organizer-scan', component: TicketScanView },
    ],
  })
}

describe('MyTicketsView & TicketScanView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('以 endAt（而非 startAt）區分即將到來與已結束票券', async () => {
    const router = makeRouter()
    await router.push('/tickets')
    await router.isReady()

    // startAt 在過去，但 endAt 在未來 => 應歸類為「即將到來」
    vi.mocked(ticketApi.mine).mockResolvedValueOnce({
      data: [
        {
          id: 't-live',
          ticketCode: 'CTIX-LIVE-001',
          status: 'unused',
          eventTitle: '跨夜進行中活動',
          startAt: '2020-01-01T10:00:00+08:00',
          endAt: '2099-01-01T10:00:00+08:00',
        },
        {
          id: 't-past',
          ticketCode: 'CTIX-PAST-002',
          status: 'unused',
          eventTitle: '已結束活動',
          startAt: '2020-01-01T10:00:00+08:00',
          endAt: '2020-01-01T12:00:00+08:00',
        },
      ],
    })

    const wrapper = mount(MyTicketsView, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('跨夜進行中活動')
    expect(wrapper.text()).not.toContain('已結束活動')

    const endedBtn = wrapper.findAll('button').find((b) => b.text() === '已結束')
    await endedBtn.trigger('click')
    expect(wrapper.text()).toContain('已結束活動')
    expect(wrapper.text()).not.toContain('跨夜進行中活動')
  })

  it('票夾 API 失敗時顯示錯誤與重試按鈕，不顯示假資料', async () => {
    const router = makeRouter()
    await router.push('/tickets')
    await router.isReady()

    vi.mocked(ticketApi.mine).mockRejectedValueOnce(new Error('Network Error'))

    const wrapper = mount(MyTicketsView, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('電子票夾載入失敗')
    expect(wrapper.text()).toContain('重試')
    expect(wrapper.text()).not.toContain('CTIX-2027-A8F1')
  })

  it('掃碼頁支援手動輸入小寫票號並自動轉大寫核銷與顯示蓋章結果', async () => {
    const router = makeRouter()
    await router.push('/organizer/scan')
    await router.isReady()

    vi.mocked(ticketApi.verify).mockResolvedValueOnce({
      data: { ticketCode: 'CTIX-2027-A8F1', eventTitle: '午夜噪音祭' },
    })

    const wrapper = mount(TicketScanView, { global: { plugins: [router] } })
    await wrapper.find('#manualCode').setValue('ctix-2027-a8f1')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(ticketApi.verify).toHaveBeenCalledWith('CTIX-2027-A8F1')
    expect(wrapper.text()).toContain('驗票成功')
    expect(wrapper.text()).toContain('CTIX-2027-A8F1')
  })
})
