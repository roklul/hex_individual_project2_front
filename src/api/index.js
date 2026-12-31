import http from './http'

const useMock = () => import.meta.env.VITE_USE_MOCK === 'true'
const getMock = () => import('./mockServer').then((m) => m.mockApi)

// 對應 Notion「技術架構 > API 規格」
export const authApi = {
  register: async (data) =>
    useMock() ? (await getMock()).register(data) : http.post('/auth/register', data),
  login: async (data) =>
    useMock() ? (await getMock()).login(data) : http.post('/auth/login', data),
}

export const eventApi = {
  list: async (params) =>
    useMock() ? (await getMock()).listEvents(params) : http.get('/events', { params }),
  detail: async (id) => (useMock() ? (await getMock()).eventDetail(id) : http.get(`/events/${id}`)),
  comments: async (id) =>
    useMock() ? (await getMock()).comments(id) : http.get(`/events/${id}/comments`),
  addComment: async (id, data) =>
    useMock() ? (await getMock()).addComment(id, data) : http.post(`/events/${id}/comments`, data),
}

export const orderApi = {
  // P0 階段 Idempotency-Key 為選填；有傳入時才帶入標頭
  create: async (data, idempotencyKey) => {
    if (useMock()) return (await getMock()).createOrder(data, idempotencyKey)
    const config = idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
    return http.post('/orders', data, config)
  },
}

export const ticketApi = {
  mine: async () => (useMock() ? (await getMock()).mineTickets() : http.get('/tickets/me')),
  // eventId 是驗票人員在掃碼頁選的活動
  verify: async (code, eventId) =>
    useMock()
      ? (await getMock()).verifyTicket(code, eventId)
      : http.post(`/tickets/${encodeURIComponent(code)}/verify`, { eventId }),
}

export const organizerApi = {
  events: async () =>
    useMock() ? (await getMock()).organizerEvents() : http.get('/organizer/events'),
  eventDetail: async (id) =>
    useMock() ? (await getMock()).organizerEventDetail(id) : http.get(`/organizer/events/${id}`),
  createEvent: async (data) =>
    useMock() ? (await getMock()).createOrganizerEvent(data) : http.post('/organizer/events', data),
  updateEvent: async (id, data) =>
    useMock()
      ? (await getMock()).updateOrganizerEvent(id, data)
      : http.patch(`/organizer/events/${id}`, data),
  sales: (id) => http.get(`/organizer/events/${id}/sales`),
  comments: (params) => http.get('/organizer/comments', { params }),
  reply: (id, reply) => http.patch(`/organizer/comments/${id}/reply`, { reply }),
}
