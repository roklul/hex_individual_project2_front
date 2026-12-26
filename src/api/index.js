import http from './http'

// 對應 Notion「技術架構 > API 規格」，實作後端時再補齊
export const authApi = {
  register: (data) => http.post('/auth/register', data),
  login: (data) => http.post('/auth/login', data),
}

export const eventApi = {
  list: (params) => http.get('/events', { params }),
  detail: (id) => http.get(`/events/${id}`),
  comments: (id) => http.get(`/events/${id}/comments`),
  addComment: (id, data) => http.post(`/events/${id}/comments`, data),
}

export const orderApi = {
  // 送出前由呼叫端產生 crypto.randomUUID() 作為 Idempotency-Key，重試時沿用同一個 Key
  create: (data, idempotencyKey) =>
    http.post('/orders', data, { headers: { 'Idempotency-Key': idempotencyKey } }),
}

export const ticketApi = {
  mine: () => http.get('/tickets/me'),
  verify: (code) => http.post(`/tickets/${encodeURIComponent(code)}/verify`),
}

export const organizerApi = {
  events: () => http.get('/organizer/events'),
  createEvent: (data) => http.post('/organizer/events', data),
  updateEvent: (id, data) => http.patch(`/organizer/events/${id}`, data),
  sales: (id) => http.get(`/organizer/events/${id}/sales`),
  comments: (params) => http.get('/organizer/comments', { params }),
  reply: (id, reply) => http.patch(`/organizer/comments/${id}/reply`, { reply }),
}
