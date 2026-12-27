import axios from 'axios'

const TOKEN_KEY = 'carnivaltix_token'
export const USER_KEY = 'carnivaltix_user'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

// Neon 免費層 + Cloud Run Scale-to-Zero 首連冷啟動約 1–3 秒，預留 25 秒容錯
const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1',
  timeout: 25000,
})

// 自動帶上 JWT（Authorization: Bearer <token>）
http.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export function getErrorMessage(err, fallback = '系統連線異常，請稍後再試') {
  if (err?.code === 'ECONNABORTED') {
    return '雲端服務與資料庫喚醒超時，請再試一次'
  }
  if (!err?.response) {
    return '無法連線到伺服器，請稍後再試'
  }
  const data = err.response.data
  if (typeof data?.message === 'string' && data.message.trim()) return data.message
  if (typeof data?.error === 'string' && data.error.trim()) return data.error
  if (Array.isArray(data?.errors) && data.errors[0]?.message) return data.errors[0].message
  return fallback
}

export default http
