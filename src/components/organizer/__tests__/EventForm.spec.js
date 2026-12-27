import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EventForm from '@/components/organizer/EventForm.vue'
import { fromTaipeiDateTimeLocal, toTaipeiDateTimeLocal } from '@/utils/taipeiTime'

describe('EventForm & taipeiTime', () => {
  it('草稿只填名稱可存並觸發 submit', async () => {
    const wrapper = mount(EventForm)
    await wrapper.find('#evTitle').setValue('跨年暖身草稿')

    const draftBtn = wrapper.findAll('button').find((b) => b.text().includes('儲存草稿'))
    await draftBtn.trigger('click')

    const emitted = wrapper.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].title).toBe('跨年暖身草稿')
    expect(emitted[0][0].status).toBe('draft')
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

  it('台北時間 datetime-local 來回換算後不變', () => {
    const originalIso = '2027-01-18T19:30:00+08:00'
    const localStr = toTaipeiDateTimeLocal(originalIso)
    expect(localStr).toBe('2027-01-18T19:30')
    expect(fromTaipeiDateTimeLocal(localStr)).toBe(originalIso)

    // 即使傳入 UTC Z 字串也正確換算成台北 +08:00
    expect(toTaipeiDateTimeLocal('2027-01-18T11:30:00.000Z')).toBe('2027-01-18T19:30')
  })
})
