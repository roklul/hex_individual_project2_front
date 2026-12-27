import { DEMO_ACCOUNTS, MAX_TICKETS_PER_ORDER, ROLES } from '@/constants'
import { USER_KEY } from './http'

const MOCK_DB_KEY = 'carnivaltix_mock_db_v1'

function makeError(status, message, code) {
  const err = new Error(message)
  err.response = { status, data: { message, code } }
  return err
}

function createInitialDb() {
  return {
    users: [
      {
        id: 'u-member-1',
        name: '奇想測試會員',
        email: DEMO_ACCOUNTS.member.email,
        password: DEMO_ACCOUNTS.member.password,
        role: ROLES.MEMBER,
      },
      {
        id: 'u-org-1',
        name: '奇想音樂工作室',
        email: DEMO_ACCOUNTS.organizer.email,
        password: DEMO_ACCOUNTS.organizer.password,
        role: ROLES.ORGANIZER,
      },
    ],
    events: [
      {
        id: 'demo-midnight-noise',
        organizerId: 'u-org-1',
        organizerName: '奇想音樂工作室',
        title: '午夜噪音祭 Vol.7｜獨立樂團雙舞台夜',
        description:
          '集結六組獨立樂團雙舞台接力演出，現場出示手機電子票券 QR Code 即可快速蓋章入場。',
        category: '音樂演出',
        city: '台北',
        venue: 'Zepp New Taipei（新北市新莊區新北大道四段 3 號 8 樓）',
        coverUrl: '/images/event-midnight-noise-stage.jpg',
        startAt: '2027-01-18T19:30:00+08:00',
        endAt: '2027-01-18T22:30:00+08:00',
        status: 'published',
        ticketTypes: [
          { id: 'tier-early', name: '早鳥搖滾票', price: 1200, totalStock: 50, remainingStock: 6 },
          {
            id: 'tier-regular',
            name: '一般預售票',
            price: 1500,
            totalStock: 100,
            remainingStock: 42,
          },
          { id: 'tier-vip', name: 'VIP 二樓座席', price: 2200, totalStock: 20, remainingStock: 0 },
        ],
      },
      {
        id: 'demo-island-monologue',
        organizerId: 'u-org-1',
        organizerName: '奇想音樂工作室',
        title: '島嶼獨白｜現代舞與光影實驗劇場',
        description: '結合沉浸式投影與現場聲景，帶來 90 分鐘的劇場感官體驗。',
        category: '劇場與演出',
        city: '台中',
        venue: '臺中國家歌劇院小劇場',
        coverUrl: '/images/event-island-monologue.jpg',
        startAt: '2027-01-25T14:30:00+08:00',
        endAt: '2027-01-25T16:30:00+08:00',
        status: 'published',
        ticketTypes: [
          {
            id: 'tier-dance-a',
            name: '自由入座票',
            price: 950,
            totalStock: 80,
            remainingStock: 68,
          },
        ],
      },
      {
        id: 'demo-riverside-market',
        organizerId: 'u-org-1',
        organizerName: '奇想音樂工作室',
        title: '河岸星光手作市集＆插畫小誌展',
        description: '港邊微風與超過 60 攤原創品牌共聚，憑電子票入場兌換限定紀念徽章。',
        category: '市集與選物',
        city: '高雄',
        venue: '駁二藝術特區蓬萊倉庫',
        coverUrl: '/images/event-riverside-market.jpg',
        startAt: '2027-02-02T11:00:00+08:00',
        endAt: '2027-02-02T19:00:00+08:00',
        status: 'sold_out',
        ticketTypes: [
          {
            id: 'tier-market-1',
            name: '早鳥單人入場券',
            price: 350,
            totalStock: 100,
            remainingStock: 0,
          },
        ],
      },
    ],
    orders: [],
    tickets: [
      {
        id: 'demo-t1',
        userId: 'u-member-1',
        eventId: 'demo-midnight-noise',
        ticketCode: 'CTIX-2027-A8F1',
        status: 'unused',
        usedAt: null,
        eventTitle: '午夜噪音祭 Vol.7｜獨立樂團雙舞台夜',
        ticketTypeName: '早鳥搖滾票',
        venue: 'Zepp New Taipei',
        startAt: '2027-01-18T19:30:00+08:00',
        endAt: '2027-01-18T22:30:00+08:00',
      },
      {
        id: 'demo-t2',
        userId: 'u-member-1',
        eventId: 'demo-island-monologue',
        ticketCode: 'CTIX-2026-PAST',
        status: 'unused',
        usedAt: null,
        eventTitle: '冬夜不插電暖身場（已結束示範）',
        ticketTypeName: '一般票',
        venue: 'Legacy Taipei',
        startAt: '2026-11-15T19:30:00+08:00',
        endAt: '2026-11-15T21:30:00+08:00',
      },
    ],
    comments: [
      {
        id: 'c1',
        eventId: 'demo-midnight-noise',
        type: 'question',
        userName: '小安',
        content: '請問現場可以攜帶飲用水入場嗎？',
        organizerReply: '您好，場館內禁止飲食，但入口處設有飲水機可供使用！',
        createdAt: '2026-12-12T10:00:00+08:00',
      },
    ],
    idempotency: {},
  }
}

function loadDb() {
  try {
    const raw = localStorage.getItem(MOCK_DB_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore corrupted local storage
  }
  const init = createInitialDb()
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(init))
  return init
}

function saveDb(db) {
  localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db))
}

function getCurrentUser(db) {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return db.users.find((u) => u.id === parsed.id) || parsed
  } catch {
    return null
  }
}

function decorateEvent(ev) {
  const prices = (ev.ticketTypes || []).map((t) => Number(t.price))
  const remainingTotal = (ev.ticketTypes || []).reduce(
    (sum, t) => sum + Number(t.remainingStock || 0),
    0,
  )
  return {
    ...ev,
    minPrice: prices.length ? Math.min(...prices) : 0,
    remainingTotal,
  }
}

export const mockApi = {
  async register({ name, email, password }) {
    const db = loadDb()
    if (!email || !password || String(password).length < 8) {
      throw makeError(400, '請填寫有效 Email 與至少 8 碼密碼')
    }
    if (db.users.some((u) => u.email.toLowerCase() === String(email).toLowerCase())) {
      throw makeError(409, '此 Email 已被註冊')
    }
    const newUser = {
      id: `u-${Date.now()}`,
      name: name || String(email).split('@')[0],
      email,
      password,
      role: ROLES.MEMBER,
    }
    db.users.push(newUser)
    saveDb(db)
    const safeUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
    }
    return { data: { token: `mock-jwt.${newUser.id}.sig`, user: safeUser } }
  },

  async login({ email, password }) {
    const db = loadDb()
    const user = db.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase())
    if (!user || user.password !== password) {
      throw makeError(401, '帳號或密碼錯誤')
    }
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    }
    return { data: { token: `mock-jwt.${user.id}.sig`, user: safeUser } }
  },

  async listEvents(params = {}) {
    const db = loadDb()
    const q = String(params?.q || '')
      .trim()
      .toLowerCase()
    const list = db.events
      .filter((ev) => ev.status === 'published' || ev.status === 'sold_out')
      .map(decorateEvent)
      .filter((ev) => {
        const matchQ =
          !q || ev.title.toLowerCase().includes(q) || ev.venue.toLowerCase().includes(q)
        const matchCat = !params?.category || ev.category === params.category
        const matchCity = !params?.city || ev.city === params.city
        return matchQ && matchCat && matchCity
      })
    return { data: list }
  },

  async eventDetail(id) {
    const db = loadDb()
    const ev = db.events.find((e) => e.id === id)
    if (!ev || (ev.status !== 'published' && ev.status !== 'sold_out')) {
      throw makeError(404, '找不到此活動或活動尚未上架')
    }
    return { data: decorateEvent(ev) }
  },

  async comments(eventId) {
    const db = loadDb()
    return { data: db.comments.filter((c) => c.eventId === eventId) }
  },

  async addComment(eventId, payload) {
    const db = loadDb()
    const user = getCurrentUser(db)
    if (!user) throw makeError(401, '請先登入後再留言')
    if (payload.type === 'review') {
      const hasTicket = db.tickets.some((t) => t.userId === user.id && t.eventId === eventId)
      if (!hasTicket) throw makeError(403, '評論僅限持有本活動票券之會員')
    }
    const item = {
      id: `c-${Date.now()}`,
      eventId,
      type: payload.type || 'question',
      rating: payload.rating,
      userName: user.name,
      content: payload.content,
      organizerReply: null,
      createdAt: new Date().toISOString(),
    }
    db.comments.unshift(item)
    saveDb(db)
    return { data: item }
  },

  async createOrder({ ticketTypeId, quantity }, idempotencyKey) {
    const db = loadDb()
    const user = getCurrentUser(db)
    if (!user) throw makeError(401, '請先登入會員')
    const qty = Number(quantity)
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_TICKETS_PER_ORDER) {
      throw makeError(400, `單筆限購 1～${MAX_TICKETS_PER_ORDER} 張整數`)
    }

    if (idempotencyKey) {
      const existingKey = db.idempotency[idempotencyKey]
      if (existingKey) {
        if (existingKey.ticketTypeId !== ticketTypeId || existingKey.quantity !== qty) {
          throw makeError(409, 'Idempotency-Key 與前次購買內容衝突', 'IDEMPOTENCY_KEY_CONFLICT')
        }
        return { data: existingKey.response }
      }
    }

    let targetEvent = null
    let targetTier = null
    for (const ev of db.events) {
      const found = ev.ticketTypes.find((t) => t.id === ticketTypeId)
      if (found) {
        targetEvent = ev
        targetTier = found
        break
      }
    }
    if (!targetEvent || !targetTier || targetEvent.status !== 'published') {
      throw makeError(404, '票種不存在或活動已下架')
    }
    if (targetTier.remainingStock < qty) {
      throw makeError(409, '票券剩餘庫存不足', 'OUT_OF_STOCK')
    }

    targetTier.remainingStock -= qty
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}`
    const totalAmount = targetTier.price * qty
    const createdTickets = Array.from({ length: qty }, (_, idx) => ({
      id: `t-${Date.now()}-${idx}`,
      userId: user.id,
      eventId: targetEvent.id,
      ticketCode: `CTIX-2027-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      status: 'unused',
      usedAt: null,
      eventTitle: targetEvent.title,
      ticketTypeName: targetTier.name,
      venue: targetEvent.venue,
      startAt: targetEvent.startAt,
      endAt: targetEvent.endAt,
    }))
    db.tickets.unshift(...createdTickets)
    const orderResp = {
      id: orderNumber,
      orderId: orderNumber,
      orderNumber,
      totalAmount,
      quantity: qty,
      status: 'paid',
      tickets: createdTickets,
    }
    db.orders.push({ ...orderResp, userId: user.id, eventId: targetEvent.id })
    if (idempotencyKey) {
      db.idempotency[idempotencyKey] = { ticketTypeId, quantity: qty, response: orderResp }
    }
    saveDb(db)
    return { data: orderResp }
  },

  async mineTickets() {
    const db = loadDb()
    const user = getCurrentUser(db)
    if (!user) throw makeError(401, '請先登入')
    return { data: db.tickets.filter((t) => t.userId === user.id) }
  },

  async verifyTicket(code) {
    const db = loadDb()
    const user = getCurrentUser(db)
    if (!user || user.role !== ROLES.ORGANIZER) {
      throw makeError(403, '僅限活動主辦方執行核銷')
    }
    const ticket = db.tickets.find((t) => t.ticketCode === code)
    if (!ticket) throw makeError(404, '查無此票號')
    const ev = db.events.find((e) => e.id === ticket.eventId)
    if (ev && ev.organizerId !== user.id) {
      throw makeError(403, '非本主辦方活動票券')
    }
    if (ticket.status === 'used') {
      throw makeError(409, '此票券已於稍早核銷使用', 'TICKET_ALREADY_USED')
    }
    ticket.status = 'used'
    ticket.usedAt = new Date().toISOString()
    saveDb(db)
    return { data: ticket }
  },

  async organizerEvents() {
    const db = loadDb()
    const user = getCurrentUser(db)
    if (!user || user.role !== ROLES.ORGANIZER) throw makeError(403, '無主辦方權限')
    return { data: db.events.filter((e) => e.organizerId === user.id).map(decorateEvent) }
  },

  async organizerEventDetail(id) {
    const db = loadDb()
    const user = getCurrentUser(db)
    if (!user || user.role !== ROLES.ORGANIZER) throw makeError(403, '無主辦方權限')
    const ev = db.events.find((e) => e.id === id)
    if (!ev) throw makeError(404, '找不到活動')
    if (ev.organizerId !== user.id) throw makeError(403, '無權限檢視此活動')
    return { data: decorateEvent(ev) }
  },

  async createOrganizerEvent(payload) {
    const db = loadDb()
    const user = getCurrentUser(db)
    if (!user || user.role !== ROLES.ORGANIZER) throw makeError(403, '無主辦方權限')
    const newEv = {
      id: `ev-${Date.now()}`,
      organizerId: user.id,
      organizerName: user.name,
      coverUrl: '/images/hero-live-crowd.jpg',
      status: payload.status || 'draft',
      ...payload,
      ticketTypes: (payload.ticketTypes || []).map((t, i) => ({
        id: `tier-${Date.now()}-${i}`,
        name: t.name,
        price: Number(t.price),
        totalStock: Number(t.totalStock),
        remainingStock: Number(t.totalStock),
      })),
    }
    db.events.unshift(newEv)
    saveDb(db)
    return { data: decorateEvent(newEv) }
  },

  async updateOrganizerEvent(id, payload) {
    const db = loadDb()
    const user = getCurrentUser(db)
    const ev = db.events.find((e) => e.id === id)
    if (!ev) throw makeError(404, '找不到活動')
    if (!user || ev.organizerId !== user.id) throw makeError(403, '無權限編輯此活動')
    Object.assign(ev, payload)
    saveDb(db)
    return { data: decorateEvent(ev) }
  },
}
