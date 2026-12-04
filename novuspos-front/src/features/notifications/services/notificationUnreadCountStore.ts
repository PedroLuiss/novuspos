type Listener = () => void

let unreadCount = 0
const listeners = new Set<Listener>()

export function getNotificationUnreadCount(): number {
  return unreadCount
}

export function subscribeToNotificationUnreadCount(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setNotificationUnreadCount(count: number): void {
  const nextCount = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
  if (nextCount === unreadCount) return

  unreadCount = nextCount
  listeners.forEach((listener) => listener())
}
