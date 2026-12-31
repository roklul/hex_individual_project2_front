function isPast(iso, now) {
  if (!iso) return false
  const time = new Date(iso).getTime()
  return !Number.isNaN(time) && time <= now
}

/** 活動是否已結束（依 endAt） */
export function isEventEnded(ev, now = Date.now()) {
  return isPast(ev?.endAt, now)
}

/** 是否已停止售票：saleEndAt 留空時賣到活動結束 */
export function isSaleEnded(ev, now = Date.now()) {
  return isPast(ev?.saleEndAt, now) || isEventEnded(ev, now)
}
