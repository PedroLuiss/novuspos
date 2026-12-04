import type Database from 'better-sqlite3'
import type { Migration } from './index'

export const migration033DesktopNotifications: Migration = {
  version: 33,
  name: 'desktop_notifications',
  up(db: Database.Database): void {
    db.exec(`
      CREATE TABLE IF NOT EXISTS desktop_notifications (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL CHECK (source = 'stock'),
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        type TEXT NOT NULL,
        product_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        read_at TEXT
      );

      CREATE INDEX IF NOT EXISTS idx_desktop_notifications_created
        ON desktop_notifications(created_at DESC);

      CREATE TABLE IF NOT EXISTS desktop_low_stock_state (
        product_id TEXT PRIMARY KEY,
        is_low INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT NOT NULL
      );
    `)
  }
}
