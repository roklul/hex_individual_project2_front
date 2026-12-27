import { describe, it, expect, beforeEach } from 'vitest'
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
