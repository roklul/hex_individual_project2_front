// 前後端共用的業務常數（與後端保持一致）
export const MAX_TICKETS_PER_ORDER = 4

export const ROLES = Object.freeze({
  MEMBER: 'member',
  ORGANIZER: 'organizer',
})

// 登入頁 Demo 快速帶入測試帳號（與後端 Seed Script 對齊）
export const DEMO_ACCOUNTS = Object.freeze({
  member: {
    label: '測試購票會員 (member)',
    email: 'member@carnivaltix.demo',
    password: 'Password123',
  },
  organizer: {
    label: '測試主辦方 (organizer)',
    email: 'organizer@carnivaltix.demo',
    password: 'Password123',
  },
})
