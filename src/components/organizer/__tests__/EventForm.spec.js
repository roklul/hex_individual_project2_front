import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EventForm from '@/components/organizer/EventForm.vue'
import { fromTaipeiDateTimeLocal, toTaipeiDateTimeLocal } from '@/utils/taipeiTime'

describe('EventForm & taipeiTime', () => {
  it('草稿只填名稱可存，空時間送 null 且不送出空白票種列', async () => {
    const wrapper = mount(EventForm)
    await wrapper.find('#evTitle').setValue('跨年暖身草稿')

    const draftBtn = wrapper.findAll('button').find((b) => b.text().includes('儲存草稿'))
    await draftBtn.trigger('click')

    const emitted = wrapper.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].title).toBe('跨年暖身草稿')
    expect(emitted[0][0].status).toBe('draft')
    expect(emitted[0][0].startAt).toBeNull()
    expect(emitted[0][0].endAt).toBeNull()
    expect(emitted[0][0].saleEndAt).toBeNull()
    expect(emitted[0][0].ticketTypes).toEqual([])
  })

  it('缺欄位不能上架並於欄位旁顯示錯誤', async () => {
    const wrapper = mount(EventForm)
    await wrapper.find('#evTitle').setValue('缺欄位活動')

    const publishBtn = wrapper.findAll('button').find((b) => b.text() === '上架')
    await publishBtn.trigger('click')

    expect(wrapper.emitted('submit')).toBeFalsy()
    expect(wrapper.text()).toContain('上架時活動類型為必填')
    expect(wrapper.text()).toContain('上架時活動介紹為必填')
  })

  it('結束時間早於開始時間會阻擋送出並顯示錯誤', async () => {
    const wrapper = mount(EventForm)
    await wrapper.find('#evTitle').setValue('時間錯誤活動')
    await wrapper.find('#evStartAt').setValue('2027-03-01T18:00')
    await wrapper.find('#evEndAt').setValue('2027-03-01T16:00')

    const draftBtn = wrapper.findAll('button').find((b) => b.text().includes('儲存草稿'))
    await draftBtn.trigger('click')

    expect(wrapper.emitted('submit')).toBeFalsy()
    expect(wrapper.text()).toContain('結束時間必須晚於開始時間')
  })

  it('停售時間晚於結束時間會阻擋送出，改正後送出台北時間', async () => {
    const wrapper = mount(EventForm)
    await wrapper.find('#evTitle').setValue('停售時間活動')
    await wrapper.find('#evStartAt').setValue('2027-03-20T18:00')
    await wrapper.find('#evEndAt').setValue('2027-03-20T20:00')
    await wrapper.find('#evSaleEndAt').setValue('2027-03-20T20:01')

    const draftBtn = wrapper.findAll('button').find((b) => b.text().includes('儲存草稿'))
    await draftBtn.trigger('click')
    expect(wrapper.emitted('submit')).toBeFalsy()
    expect(wrapper.text()).toContain('停售時間不可晚於結束時間')

    await wrapper.find('#evSaleEndAt').setValue('2027-03-19T23:59')
    await draftBtn.trigger('click')
    expect(wrapper.emitted('submit')[0][0].saleEndAt).toBe('2027-03-19T23:59:00+08:00')
  })

  it('台北時間 datetime-local 來回換算後不變', () => {
    const originalIso = '2027-01-18T19:30:00+08:00'
    const localStr = toTaipeiDateTimeLocal(originalIso)
    expect(localStr).toBe('2027-01-18T19:30')
    expect(fromTaipeiDateTimeLocal(localStr)).toBe(originalIso)

    // 即使傳入 UTC Z 字串也正確換算成台北 +08:00
    expect(toTaipeiDateTimeLocal('2027-01-18T11:30:00.000Z')).toBe('2027-01-18T19:30')
  })

  it('編輯已下架活動顯示「儲存變更」與「上架」，不顯示「儲存草稿」且套用必填驗證', async () => {
    const wrapper = mount(EventForm, {
      props: {
        initialEvent: {
          id: 'ev-closed',
          title: '已下架活動',
          description: '',
          category: '音樂演出',
          city: '台北',
          venue: 'Legacy Taipei',
          startAt: '2027-02-01T19:00:00+08:00',
          endAt: '2027-02-01T21:00:00+08:00',
          status: 'closed',
          ticketTypes: [
            { id: 't1', name: '一般票', price: 500, totalStock: 10, remainingStock: 10 },
          ],
        },
      },
    })

    const btnTexts = wrapper.findAll('button').map((b) => b.text())
    expect(btnTexts).toContain('儲存變更')
    expect(btnTexts).toContain('上架')
    expect(btnTexts).not.toContain('儲存草稿')

    // description 為空時按「儲存變更」會被擋
    const saveBtn = wrapper.findAll('button').find((b) => b.text() === '儲存變更')
    await saveBtn.trigger('click')
    expect(wrapper.emitted('submit')).toBeFalsy()
    expect(wrapper.text()).toContain('上架時活動介紹為必填')

    await wrapper.find('#evDescription').setValue('補齊介紹後儲存')
    await saveBtn.trigger('click')
    const emitted = wrapper.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].status).toBe('closed')
  })
})
