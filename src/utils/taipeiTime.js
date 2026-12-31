const taipeiFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Taipei',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/**
 * 將 ISO 時間字串轉換為台北時區 (Asia/Taipei) 的 datetime-local 格式 (YYYY-MM-DDTHH:mm)
 * 不受執行環境本機時區影響
 */
export function toTaipeiDateTimeLocal(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const parts = Object.fromEntries(
    taipeiFormatter.formatToParts(date).map((p) => [p.type, p.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

/**
 * 將 datetime-local 字串視為台北時間，補上 +08:00 轉為 ISO 字串
 */
export function fromTaipeiDateTimeLocal(localStr) {
  const raw = String(localStr || '').trim()
  if (!raw) return ''
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw)) {
    return `${raw}:00+08:00`
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(raw)) {
    return `${raw}+08:00`
  }
  return raw
}

export function formatTaipeiDateTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('zh-TW', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** 活動時間區間；同一天結束時只重複顯示時間，不重複日期 */
export function formatTaipeiDateTimeRange(startIso, endIso) {
  const start = formatTaipeiDateTime(startIso)
  const end = formatTaipeiDateTime(endIso)
  if (!start || !end) return start || end
  const sameDay =
    toTaipeiDateTimeLocal(startIso).slice(0, 10) === toTaipeiDateTimeLocal(endIso).slice(0, 10)
  if (!sameDay) return `${start} – ${end}`
  const endTime = new Date(endIso).toLocaleTimeString('zh-TW', {
    timeZone: 'Asia/Taipei',
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${start} – ${endTime}`
}
