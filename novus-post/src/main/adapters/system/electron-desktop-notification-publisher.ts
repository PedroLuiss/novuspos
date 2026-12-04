import { BrowserWindow } from 'electron'
import { IPC_CHANNELS } from '@shared/contracts'
import type { DesktopNotificationPublisher } from '../../ports/desktop-notification.repository'

export const publishDesktopNotification: DesktopNotificationPublisher = (notification) => {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed() && !window.webContents.isDestroyed()) {
      window.webContents.send(IPC_CHANNELS.desktopNotifications.event, notification)
    }
  }
}
