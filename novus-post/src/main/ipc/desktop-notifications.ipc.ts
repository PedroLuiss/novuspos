import { guardedIpcMain as ipcMain } from './ipc-guard'
import {
  IPC_CHANNELS,
  type DesktopNotificationPreferences,
  type DesktopNotificationReadInput,
  type DesktopNotificationsSnapshot
} from '@shared/contracts'
import type { DesktopNotificationsService } from '../domain/desktop-notifications/desktop-notifications.service'

export function registerDesktopNotificationsIpc(service: DesktopNotificationsService): void {
  ipcMain.handle(
    IPC_CHANNELS.desktopNotifications.configure,
    (_event, preferences: DesktopNotificationPreferences): void => {
      service.configure(preferences)
    }
  )

  ipcMain.handle(
    IPC_CHANNELS.desktopNotifications.list,
    (): Promise<DesktopNotificationsSnapshot> => service.list()
  )

  ipcMain.handle(
    IPC_CHANNELS.desktopNotifications.markRead,
    (_event, input: DesktopNotificationReadInput): Promise<void> => service.markRead(input)
  )

  ipcMain.handle(IPC_CHANNELS.desktopNotifications.markAllRead, (): Promise<void> =>
    service.markAllRead()
  )
}
