import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockApi } from '@/api/mockServer'
import { DEMO_ACCOUNTS } from '@/constants'

async function loginAs(roleKey) {
  const acc = DEMO_ACCOUNTS[roleKey]
  const { data } = await mockApi.login({ email: acc.email, password: acc.password })
  localStorage.setItem('carnivaltix_token', data.token)
  localStorage.setItem('carnivaltix_user', JSON.stringify(data.user))
  return data.user
}

describe('mockServer organizer events & stock rules', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('總張數 50、已售 44，改成 60 後剩餘 16；改成 43 回 400 且資料不變', async () => {
    await loginAs('organizer')
    // demo-midnight-noise 的 tier-early 預設 totalStock: 50, remainingStock: 6 => 已售 44
    const { data: updated } = await mockApi.updateOrganizerEvent('demo-midnight-noise', {
      ticketTypes: [
        { id: 'tier-early', name: '早鳥搖滾票', price: 1200, totalStock: 60 },
        { id: 'tier-regular', name: '一般預售票', price: 1500, totalStock: 100 },
        { id: 'tier-vip', name: 'VIP 二樓座席', price: 2200, totalStock: 20 },
      ],
    })
    const early = updated.ticketTypes.find((t) => t.id === 'tier-early')
    expect(early.totalStock).toBe(60)
    expect(early.remainingStock).toBe(16)

    await expect(
      mockApi.updateOrganizerEvent('demo-midnight-noise', {
        ticketTypes: [
          { id: 'tier-early', name: '早鳥搖滾票', price: 1200, totalStock: 43 },
          { id: 'tier-regular', name: '一般預售票', price: 1500, totalStock: 100 },
          { id: 'tier-vip', name: 'VIP 二樓座席', price: 2200, totalStock: 20 },
        ],
      }),
    ).rejects.toMatchObject({ response: { status: 400 } })

    const { data: afterFail } = await mockApi.organizerEventDetail('demo-midnight-noise')
    expect(afterFail.ticketTypes.find((t) => t.id === 'tier-early').totalStock).toBe(60)
  })

  it('刪除已售票種回 400 且資料不變', async () => {
    await loginAs('organizer')
    await expect(
      mockApi.updateOrganizerEvent('demo-midnight-noise', {
        ticketTypes: [
          { id: 'tier-regular', name: '一般預售票', price: 1500, totalStock: 100 },
          { id: 'tier-vip', name: 'VIP 二樓座席', price: 2200, totalStock: 20 },
        ],
      }),
    ).rejects.toMatchObject({ response: { status: 400 } })

    const { data: detail } = await mockApi.organizerEventDetail('demo-midnight-noise')
    expect(detail.ticketTypes.some((t) => t.id === 'tier-early')).toBe(true)
  })

  it('create 和 update 的 payload 不能改掉 organizerId，草稿無票種 minPrice 為 null', async () => {
    const org = await loginAs('organizer')
    const { data: created } = await mockApi.createOrganizerEvent({
      title: '草稿測試',
      status: 'draft',
      organizerId: 'hacked-id',
      organizerName: '駭客',
      ticketTypes: [],
    })
    expect(created.organizerId).toBe(org.id)
    expect(created.organizerName).toBe(org.name)
    expect(created.minPrice).toBeNull()

    const { data: updated } = await mockApi.updateOrganizerEvent(created.id, {
      title: '草稿測試 2',
      organizerId: 'hacked-id-2',
    })
    expect(updated.organizerId).toBe(org.id)
  })

  it('售罄後增加總張數會將 status 改回 published 並可再次購買', async () => {
    await loginAs('organizer')
    const { data: updated } = await mockApi.updateOrganizerEvent('demo-riverside-market', {
      ticketTypes: [{ id: 'tier-market-1', name: '早鳥單人入場券', price: 350, totalStock: 105 }],
    })
    expect(updated.status).toBe('published')
    expect(updated.ticketTypes[0].remainingStock).toBe(5)

    await loginAs('member')
    const { data: order } = await mockApi.createOrder({
      ticketTypeId: 'tier-market-1',
      quantity: 2,
    })
    expect(order.quantity).toBe(2)
  })

  it('修改活動名稱後 mineTickets 回傳最新活動資料', async () => {
    await loginAs('organizer')
    await mockApi.updateOrganizerEvent('demo-midnight-noise', {
      title: '午夜噪音祭 Vol.7（改版場）',
    })

    await loginAs('member')
    const { data: myTickets } = await mockApi.mineTickets()
    const t = myTickets.find((item) => item.eventId === 'demo-midnight-noise')
    expect(t.eventTitle).toBe('午夜噪音祭 Vol.7（改版場）')
  })

  it('已發布或已下架的活動不能改回 draft，傳 sold_out 回 400', async () => {
    await loginAs('organizer')
    await expect(
      mockApi.updateOrganizerEvent('demo-midnight-noise', { status: 'draft' }),
    ).rejects.toMatchObject({ response: { status: 400 } })

    await expect(
      mockApi.updateOrganizerEvent('demo-winter-unplugged', { status: 'draft' }),
    ).rejects.toMatchObject({ response: { status: 400 } })

    await expect(
      mockApi.updateOrganizerEvent('demo-midnight-noise', { status: 'sold_out' }),
    ).rejects.toMatchObject({ response: { status: 400 } })
  })

  it('sold_out 活動下單回 409 OUT_OF_STOCK，draft 與 closed 維持 404', async () => {
    await loginAs('member')
    await expect(
      mockApi.createOrder({ ticketTypeId: 'tier-market-1', quantity: 1 }),
    ).rejects.toMatchObject({ response: { status: 409, data: { code: 'OUT_OF_STOCK' } } })

    await expect(
      mockApi.createOrder({ ticketTypeId: 'tier-winter-1', quantity: 1 }),
    ).rejects.toMatchObject({ response: { status: 404 } })
  })

  it('mineTickets 的 CTIX-2026-PAST 指向獨立已結束活動，endAt 維持在過去', async () => {
    await loginAs('member')
    const { data: myTickets } = await mockApi.mineTickets()
    const pastTicket = myTickets.find((t) => t.ticketCode === 'CTIX-2026-PAST')
    expect(pastTicket).toBeTruthy()
    expect(pastTicket.eventId).toBe('demo-winter-unplugged')
    expect(new Date(pastTicket.endAt).getTime()).toBeLessThan(Date.now())
  })

  it('已售罄活動只改名稱不加張數時，仍維持 sold_out', async () => {
    await loginAs('organizer')
    const { data: updated } = await mockApi.updateOrganizerEvent('demo-riverside-market', {
      title: '河岸星光手作市集（已售罄改名）',
    })
    expect(updated.status).toBe('sold_out')
    expect(updated.remainingTotal).toBe(0)
  })
})

describe('停售、活動結束與驗票規則', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-03-06T14:00:00+08:00'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('3/6 發表當天首頁三場示範活動都還在，並依開始時間排序', async () => {
    const { data } = await mockApi.listEvents()
    expect(data.map((ev) => [ev.id, ev.status])).toEqual([
      ['demo-midnight-noise', 'published'],
      ['demo-island-monologue', 'published'],
      ['demo-riverside-market', 'sold_out'],
    ])
  })

  it('過了 saleEndAt 下單回 409 SALE_ENDED，活動詳情仍可查看', async () => {
    await loginAs('member')
    vi.setSystemTime(new Date('2027-03-20T10:00:00+08:00'))
    await expect(
      mockApi.createOrder({ ticketTypeId: 'tier-early', quantity: 1 }),
    ).rejects.toMatchObject({ response: { status: 409, data: { code: 'SALE_ENDED' } } })
    const { data } = await mockApi.eventDetail('demo-midnight-noise')
    expect(data.ticketTypes[0].remainingStock).toBe(6)
  })

  it('saleEndAt 留空時賣到活動結束，結束後不能下單也不列在首頁', async () => {
    await loginAs('member')
    vi.setSystemTime(new Date('2027-03-27T15:00:00+08:00'))
    const { data: order } = await mockApi.createOrder({
      ticketTypeId: 'tier-dance-a',
      quantity: 1,
    })
    expect(order.orderNumber).toMatch(/^ORD-20270327-[A-Z0-9]{6}$/)
    expect(order.tickets[0].ticketCode).toMatch(/^CTIX-[A-Z0-9]{4}-[A-Z0-9]{4}$/)

    vi.setSystemTime(new Date('2027-03-27T16:30:00+08:00'))
    await expect(
      mockApi.createOrder({ ticketTypeId: 'tier-dance-a', quantity: 1 }),
    ).rejects.toMatchObject({ response: { status: 409, data: { code: 'SALE_ENDED' } } })
    const { data: list } = await mockApi.listEvents()
    expect(list.map((ev) => ev.id)).toEqual(['demo-riverside-market'])
  })

  it('主辦方帳號下單回 403', async () => {
    await loginAs('organizer')
    await expect(
      mockApi.createOrder({ ticketTypeId: 'tier-early', quantity: 1 }),
    ).rejects.toMatchObject({ response: { status: 403 } })
  })

  it('停售時間晚於結束時間回 400', async () => {
    await loginAs('organizer')
    await expect(
      mockApi.updateOrganizerEvent('demo-island-monologue', {
        saleEndAt: '2027-03-28T00:00:00+08:00',
      }),
    ).rejects.toMatchObject({ response: { status: 400 } })
  })

  it('驗票：沒選活動 400、別場票 403、成功回傳票種、重複 409', async () => {
    await loginAs('organizer')
    await expect(mockApi.verifyTicket('CTIX-2027-A8F1')).rejects.toMatchObject({
      response: { status: 400 },
    })
    await expect(
      mockApi.verifyTicket('CTIX-2027-A8F1', 'demo-island-monologue'),
    ).rejects.toMatchObject({ response: { status: 403, data: { code: 'TICKET_EVENT_MISMATCH' } } })

    const { data } = await mockApi.verifyTicket('CTIX-2027-A8F1', 'demo-midnight-noise')
    expect(data).toMatchObject({ status: 'used', ticketTypeName: '早鳥搖滾票' })

    await expect(
      mockApi.verifyTicket('CTIX-2027-A8F1', 'demo-midnight-noise'),
    ).rejects.toMatchObject({ response: { status: 409, data: { code: 'TICKET_ALREADY_USED' } } })
  })

  it('活動結束後驗票回 409 EVENT_ENDED，票券維持未使用', async () => {
    await loginAs('organizer')
    await expect(
      mockApi.verifyTicket('CTIX-2026-PAST', 'demo-winter-unplugged'),
    ).rejects.toMatchObject({ response: { status: 409, data: { code: 'EVENT_ENDED' } } })

    await loginAs('member')
    const { data } = await mockApi.mineTickets()
    expect(data.find((t) => t.ticketCode === 'CTIX-2026-PAST').status).toBe('unused')
  })
})
