import { DEMO_ACCOUNTS, MAX_TICKETS_PER_ORDER, ROLES } from '@/constants'
import { isEventEnded, isSaleEnded } from '@/utils/eventStatus'
import { toTaipeiDateTimeLocal } from '@/utils/taipeiTime'
import { USER_KEY } from './http'

// 示範資料或結構有變動時要升版，已開過網站的瀏覽器才會拿到新資料
const MOCK_DB_KEY = 'carnivaltix_mock_db_v3'
const OLD_MOCK_DB_KEYS = ['carnivaltix_mock_db_v2']
const DEFAULT_COVER_URL = '/images/hero-live-crowd.jpg'
const ALLOWED_EVENT_STATUSES = new Set(['draft', 'published', 'closed'])

function makeError(status, message, code) {
  const err = new Error(message)
  err.response = { status, data: { message, code } }
  return err
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function randomCode(length) {
  return Array.from(
    { length },
    () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)],
  ).join('')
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
        city: '新北',
        venue: 'Zepp New Taipei（新北市新莊區新北大道四段 3 號 8 樓）',
        coverUrl: '/images/event-midnight-noise-stage.jpg',
        startAt: '2027-03-20T19:30:00+08:00',
        endAt: '2027-03-20T22:30:00+08:00',
        saleEndAt: '2027-03-19T23:59:00+08:00',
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
        startAt: '2027-03-27T14:30:00+08:00',
        endAt: '2027-03-27T16:30:00+08:00',
        saleEndAt: null,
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
        startAt: '2027-04-10T11:00:00+08:00',
        endAt: '2027-04-10T19:00:00+08:00',
        saleEndAt: null,
        status: 'published',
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
      {
        id: 'demo-winter-unplugged',
        organizerId: 'u-org-1',
        organizerName: '奇想音樂工作室',
        title: '冬夜不插電暖身場（已結束示範）',
        description: '冬季限定不插電演出。',
        category: '音樂演出',
        city: '台北',
        venue: 'Legacy Taipei',
        coverUrl: '/images/hero-live-crowd.jpg',
        startAt: '2026-11-15T19:30:00+08:00',
        endAt: '2026-11-15T21:30:00+08:00',
        saleEndAt: null,
        status: 'closed',
        ticketTypes: [
          {
            id: 'tier-winter-1',
            name: '一般票',
            price: 600,
            totalStock: 50,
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
        ticketTypeId: 'tier-early',
        ticketCode: 'CTIX-2027-A8F1',
        status: 'unused',
        usedAt: null,
        eventTitle: '午夜噪音祭 Vol.7｜獨立樂團雙舞台夜',
        ticketTypeName: '早鳥搖滾票',
        venue: 'Zepp New Taipei',
        startAt: '2027-03-20T19:30:00+08:00',
        endAt: '2027-03-20T22:30:00+08:00',
      },
      {
        id: 'demo-t2',
        userId: 'u-member-1',
        eventId: 'demo-winter-unplugged',
        ticketTypeId: 'tier-winter-1',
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
  OLD_MOCK_DB_KEYS.forEach((key) => localStorage.removeItem(key))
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
  const tiers = ev.ticketTypes || []
  const prices = tiers.map((t) => Number(t.price))
  const remainingTotal = tiers.reduce((sum, t) => sum + Number(t.remainingStock || 0), 0)
  return {
    ...ev,
    // 已售罄由剩餘張數算出，不存進資料
    status: ev.status === 'published' && remainingTotal <= 0 ? 'sold_out' : ev.status,
    minPrice: prices.length ? Math.min(...prices) : null,
    remainingTotal,
  }
}

function requireOrganizer(db) {
  const user = getCurrentUser(db)
  if (!user) throw makeError(401, '請先登入')
  if (user.role !== ROLES.ORGANIZER) throw makeError(403, '無主辦方權限')
  return user
}

function strVal(v) {
  return typeof v === 'string' ? v.trim() : ''
}

function validateAndBuildEvent(candidate, targetStatus) {
  if (!ALLOWED_EVENT_STATUSES.has(targetStatus)) {
    throw makeError(400, '不合法的活動狀態')
  }

  const requireAll = targetStatus === 'published' || targetStatus === 'closed'
  const title = strVal(candidate.title)
  const description = strVal(candidate.description)
  const category = strVal(candidate.category)
  const city = strVal(candidate.city)
  const venue = strVal(candidate.venue)
  const coverUrlRaw = strVal(candidate.coverUrl)
  const startAt = candidate.startAt === null ? null : strVal(candidate.startAt) || null
  const endAt = candidate.endAt === null ? null : strVal(candidate.endAt) || null
  const saleEndAt = strVal(candidate.saleEndAt) || null

  if (!title) throw makeError(400, '請填寫活動名稱')
  if (title.length > 120) throw makeError(400, '活動名稱不可超過 120 字')
  if (category.length > 40) throw makeError(400, '活動類型不可超過 40 字')
  if (city.length > 20) throw makeError(400, '城市不可超過 20 字')
  if (venue.length > 200) throw makeError(400, '場地不可超過 200 字')
  if (coverUrlRaw.length > 500) throw makeError(400, '封面圖片網址不可超過 500 字')

  if (startAt && Number.isNaN(new Date(startAt).getTime())) {
    throw makeError(400, '開始時間格式不正確')
  }
  if (endAt && Number.isNaN(new Date(endAt).getTime())) {
    throw makeError(400, '結束時間格式不正確')
  }
  if (startAt && endAt && new Date(endAt).getTime() <= new Date(startAt).getTime()) {
    throw makeError(400, '結束時間必須晚於開始時間')
  }
  if (saleEndAt && Number.isNaN(new Date(saleEndAt).getTime())) {
    throw makeError(400, '停售時間格式不正確')
  }
  if (saleEndAt && endAt && new Date(saleEndAt).getTime() > new Date(endAt).getTime()) {
    throw makeError(400, '停售時間不可晚於結束時間')
  }

  const tiers = candidate.ticketTypes || []
  for (const t of tiers) {
    const tName = strVal(t.name)
    const price = Number(t.price)
    const totalStock = Number(t.totalStock)
    if (requireAll && !tName) {
      throw makeError(400, '票種名稱為必填')
    }
    if (tName.length > 80) throw makeError(400, '票種名稱不可超過 80 字')
    if (!Number.isInteger(price) || price < 0) {
      throw makeError(400, '票價須為 0 以上整數')
    }
    if (!Number.isInteger(totalStock) || totalStock < 0) {
      throw makeError(400, '總張數須為 0 以上整數')
    }
  }

  if (requireAll) {
    if (!description) throw makeError(400, '活動介紹為必填')
    if (!category) throw makeError(400, '活動類型為必填')
    if (!city) throw makeError(400, '城市為必填')
    if (!venue) throw makeError(400, '場地為必填')
    if (!startAt) throw makeError(400, '開始時間為必填')
    if (!endAt) throw makeError(400, '結束時間為必填')
    if (tiers.length === 0) throw makeError(400, '至少需要一個票種')
    const sumStock = tiers.reduce((acc, t) => acc + Number(t.totalStock), 0)
    if (sumStock < 1) throw makeError(400, '總張數至少須為 1 張')
  }

  return {
    title,
    description,
    category,
    city,
    venue,
    coverUrl: coverUrlRaw || DEFAULT_COVER_URL,
    startAt,
    endAt,
    saleEndAt,
    status: targetStatus,
    ticketTypes: tiers,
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
      .filter((ev) => ev.status === 'published' && !isEventEnded(ev))
      .sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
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
    if (!ev || ev.status !== 'published') {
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
    if (user.role !== ROLES.MEMBER) throw makeError(403, '只有會員可以購票', 'FORBIDDEN')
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
    if (isSaleEnded(targetEvent)) {
      throw makeError(409, '此活動已停止售票', 'SALE_ENDED')
    }
    if (targetTier.remainingStock < qty) {
      throw makeError(409, '票券剩餘庫存不足', 'OUT_OF_STOCK')
    }

    targetTier.remainingStock -= qty

    const today = toTaipeiDateTimeLocal(new Date().toISOString()).slice(0, 10).replaceAll('-', '')
    const orderNumber = `ORD-${today}-${randomCode(6)}`
    const totalAmount = targetTier.price * qty
    const createdTickets = Array.from({ length: qty }, (_, idx) => ({
      id: `t-${Date.now()}-${idx}`,
      userId: user.id,
      eventId: targetEvent.id,
      ticketTypeId: targetTier.id,
      ticketCode: `CTIX-${randomCode(4)}-${randomCode(4)}`,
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
    const list = db.tickets
      .filter((t) => t.userId === user.id)
      .map((t) => {
        const ev = db.events.find((e) => e.id === t.eventId)
        const tier = ev?.ticketTypes?.find((tt) => tt.id === t.ticketTypeId)
        return {
          ...t,
          eventTitle: ev?.title ?? t.eventTitle,
          ticketTypeName: tier?.name ?? t.ticketTypeName,
          venue: ev?.venue ?? t.venue,
          startAt: ev?.startAt ?? t.startAt,
          endAt: ev?.endAt ?? t.endAt,
        }
      })
    return { data: list }
  },

  // 檢查順序與里程碑 5 規格 #9 相同
  async verifyTicket(code, eventId) {
    const db = loadDb()
    const user = requireOrganizer(db)
    if (!eventId) throw makeError(400, '請先選擇要驗票的活動', 'VALIDATION_ERROR')
    const ticket = db.tickets.find((t) => t.ticketCode === code)
    if (!ticket) throw makeError(404, '查無此票號')
    const ev = db.events.find((e) => e.id === ticket.eventId)
    if (ev && ev.organizerId !== user.id) {
      throw makeError(403, '非本主辦方活動票券', 'FORBIDDEN')
    }
    if (ticket.eventId !== eventId) {
      throw makeError(403, '此票券不屬於本活動', 'TICKET_EVENT_MISMATCH')
    }
    if (ticket.status === 'used') {
      throw makeError(409, '此票券已於稍早核銷使用', 'TICKET_ALREADY_USED')
    }
    if (isEventEnded(ev)) {
      throw makeError(409, '活動已結束，無法驗票', 'EVENT_ENDED')
    }
    ticket.status = 'used'
    ticket.usedAt = new Date().toISOString()
    saveDb(db)
    const tier = ev?.ticketTypes.find((t) => t.id === ticket.ticketTypeId)
    return {
      data: {
        ticketCode: ticket.ticketCode,
        status: ticket.status,
        usedAt: ticket.usedAt,
        eventTitle: ev?.title ?? ticket.eventTitle,
        ticketTypeName: tier?.name ?? ticket.ticketTypeName,
      },
    }
  },

  async organizerEvents() {
    const db = loadDb()
    const user = requireOrganizer(db)
    return { data: db.events.filter((e) => e.organizerId === user.id).map(decorateEvent) }
  },

  async organizerEventDetail(id) {
    const db = loadDb()
    const user = requireOrganizer(db)
    const ev = db.events.find((e) => e.id === id)
    if (!ev) throw makeError(404, '找不到活動')
    if (ev.organizerId !== user.id) throw makeError(403, '無權限檢視此活動')
    return { data: decorateEvent(ev) }
  },

  async createOrganizerEvent(payload = {}) {
    const db = loadDb()
    const user = requireOrganizer(db)
    const targetStatus = payload.status || 'draft'
    const rawTiers = Array.isArray(payload.ticketTypes) ? payload.ticketTypes : []
    const builtTiers = rawTiers.map((t, i) => ({
      id: `tier-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
      name: strVal(t.name),
      price: Number(t.price),
      totalStock: Number(t.totalStock),
      remainingStock: Number(t.totalStock),
    }))

    const validated = validateAndBuildEvent(
      {
        title: payload.title,
        description: payload.description,
        category: payload.category,
        city: payload.city,
        venue: payload.venue,
        coverUrl: payload.coverUrl,
        startAt: payload.startAt,
        endAt: payload.endAt,
        saleEndAt: payload.saleEndAt,
        ticketTypes: builtTiers,
      },
      targetStatus,
    )

    const newEv = {
      id: `ev-${Date.now()}`,
      organizerId: user.id,
      organizerName: user.name,
      ...validated,
    }
    db.events.unshift(newEv)
    saveDb(db)
    return { data: decorateEvent(newEv) }
  },

  async updateOrganizerEvent(id, payload = {}) {
    const db = loadDb()
    const user = requireOrganizer(db)
    const ev = db.events.find((e) => e.id === id)
    if (!ev) throw makeError(404, '找不到活動')
    if (ev.organizerId !== user.id) throw makeError(403, '無權限編輯此活動')

    let nextTiers = ev.ticketTypes.map((t) => ({ ...t }))
    if (payload.ticketTypes !== undefined) {
      if (!Array.isArray(payload.ticketTypes)) {
        throw makeError(400, '票種格式不正確')
      }
      const oldById = new Map(ev.ticketTypes.map((t) => [t.id, t]))
      const incomingIds = new Set(payload.ticketTypes.filter((t) => t.id).map((t) => t.id))

      for (const oldTier of ev.ticketTypes) {
        const sold = Number(oldTier.totalStock) - Number(oldTier.remainingStock)
        if (sold > 0 && !incomingIds.has(oldTier.id)) {
          throw makeError(400, '已售出的票種不能刪除')
        }
      }

      nextTiers = payload.ticketTypes.map((t, i) => {
        if (t.id) {
          const oldTier = oldById.get(t.id)
          if (!oldTier) {
            throw makeError(400, '票種不屬於此活動')
          }
          const sold = Number(oldTier.totalStock) - Number(oldTier.remainingStock)
          const newTotal = Number(t.totalStock)
          if (!Number.isInteger(newTotal) || newTotal < 0) {
            throw makeError(400, '總張數須為 0 以上整數')
          }
          if (newTotal < sold) {
            throw makeError(400, '總張數不得低於已售張數')
          }
          return {
            id: oldTier.id,
            name: strVal(t.name),
            price: Number(t.price),
            totalStock: newTotal,
            remainingStock: newTotal - sold,
          }
        }
        const newTotal = Number(t.totalStock)
        return {
          id: `tier-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          name: strVal(t.name),
          price: Number(t.price),
          totalStock: newTotal,
          remainingStock: newTotal,
        }
      })
    }

    if (payload.status !== undefined && !ALLOWED_EVENT_STATUSES.has(payload.status)) {
      throw makeError(400, '不合法的活動狀態')
    }
    if (ev.status !== 'draft' && payload.status === 'draft') {
      throw makeError(400, '已發布或下架的活動不能改回草稿')
    }

    const requestedStatus = payload.status !== undefined ? payload.status : ev.status

    const candidate = {
      title: payload.title !== undefined ? payload.title : ev.title,
      description: payload.description !== undefined ? payload.description : ev.description,
      category: payload.category !== undefined ? payload.category : ev.category,
      city: payload.city !== undefined ? payload.city : ev.city,
      venue: payload.venue !== undefined ? payload.venue : ev.venue,
      coverUrl: payload.coverUrl !== undefined ? payload.coverUrl : ev.coverUrl,
      startAt: payload.startAt !== undefined ? payload.startAt : ev.startAt,
      endAt: payload.endAt !== undefined ? payload.endAt : ev.endAt,
      saleEndAt: payload.saleEndAt !== undefined ? payload.saleEndAt : ev.saleEndAt,
      ticketTypes: nextTiers,
    }

    Object.assign(ev, validateAndBuildEvent(candidate, requestedStatus))
    saveDb(db)
    return { data: decorateEvent(ev) }
  },
}
