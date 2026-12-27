import { describe, expect, it } from 'vitest'
import { getErrorMessage } from '@/api/http'

describe('getErrorMessage', () => {
  it('逾時錯誤回傳喚醒超時訊息', () => {
    expect(getErrorMessage({ code: 'ECONNABORTED', message: 'timeout of 25000ms exceeded' })).toBe(
      '雲端服務與資料庫喚醒超時，請再試一次',
    )
  })

  it('沒有 response（網路斷線／伺服器未開）時回傳無法連線提示而非英文 Network Error', () => {
    expect(getErrorMessage({ message: 'Network Error' })).toBe('無法連線到伺服器，請稍後再試')
  })

  it('有 response 但無後端訊息時回傳呼叫端 fallback 而非 err.message', () => {
    const err = {
      message: 'Request failed with status code 401',
      response: { status: 401, data: {} },
    }
    expect(getErrorMessage(err, '帳號或密碼錯誤')).toBe('帳號或密碼錯誤')
  })

  it('有 response.data.message 時優先回傳後端訊息', () => {
    const err = {
      message: 'Request failed with status code 409',
      response: { status: 409, data: { message: '此 Email 已被註冊' } },
    }
    expect(getErrorMessage(err, '註冊失敗')).toBe('此 Email 已被註冊')
  })
})
