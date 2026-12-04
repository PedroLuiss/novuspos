import { useSyncExternalStore } from 'react'
import {
  getNotificationUnreadCount,
  subscribeToNotificationUnreadCount
} from '../services/notificationUnreadCountStore'

export function useNotificationUnreadCount(): number {
  return useSyncExternalStore(
    subscribeToNotificationUnreadCount,
    getNotificationUnreadCount,
    getNotificationUnreadCount
  )
}
