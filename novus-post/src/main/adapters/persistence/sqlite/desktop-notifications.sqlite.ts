import type Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import type { DesktopNotification } from '@shared/contracts'
import type {
  DesktopNotificationRepository,
  LowStockProduct
} from '../../../ports/desktop-notification.repository'

interface NotificationRow {
  id: string
  source: 'stock'
  title: string
  description: string
  type: string
  created_at: string
  read_at: string | null
}

export class SqliteDesktopNotificationRepository implements DesktopNotificationRepository {
  constructor(private readonly db: Database.Database) {}

  listLocal(limit: number): DesktopNotification[] {
    const rows = this.db
      .prepare(
        `SELECT id, source, title, description, type, created_at, read_at
         FROM desktop_notifications
         ORDER BY created_at DESC, rowid DESC
         LIMIT ?`
      )
      .all(limit) as NotificationRow[]

    return rows.map((row) => ({
      id: row.id,
      source: row.source,
      title: row.title,
      description: row.description,
      type: row.type,
      createdAt: row.created_at,
      isRead: row.read_at !== null
    }))
  }

  countLocalUnread(): number {
    const result = this.db
      .prepare('SELECT COUNT(*) AS total FROM desktop_notifications WHERE read_at IS NULL')
      .get() as { total: number }
    return result.total
  }

  recordLowStockTransitions(
    products: LowStockProduct[],
    options: { enabled: boolean; notifyExistingLowStock: boolean }
  ): DesktopNotification[] {
    const now = new Date().toISOString()
    const currentIds = new Set(products.map((product) => product.id))
    const insertState = this.db.prepare(
      `INSERT INTO desktop_low_stock_state (product_id, is_low, updated_at)
       VALUES (?, 1, ?)
       ON CONFLICT(product_id) DO UPDATE SET is_low = 1, updated_at = excluded.updated_at`
    )
    const clearState = this.db.prepare(
      `UPDATE desktop_low_stock_state SET is_low = 0, updated_at = ? WHERE product_id = ?`
    )
    const insertNotification = this.db.prepare(
      `INSERT INTO desktop_notifications
       (id, source, title, description, type, product_id, created_at, read_at)
       VALUES (?, 'stock', ?, ?, 'warning', ?, ?, NULL)`
    )
    const transaction = this.db.transaction((): DesktopNotification[] => {
      const previousLow = new Set(
        (
          this.db
            .prepare('SELECT product_id FROM desktop_low_stock_state WHERE is_low = 1')
            .all() as {
            product_id: string
          }[]
        ).map((row) => row.product_id)
      )
      const knownIds = (
        this.db.prepare('SELECT product_id FROM desktop_low_stock_state').all() as {
          product_id: string
        }[]
      ).map((row) => row.product_id)
      for (const id of knownIds) {
        if (!currentIds.has(id)) clearState.run(now, id)
      }

      const notifications: DesktopNotification[] = []
      for (const product of products) {
        insertState.run(product.id, now)
        if (!options.enabled || (previousLow.has(product.id) && !options.notifyExistingLowStock)) {
          continue
        }
        const id = randomUUID()
        const title = 'Stock mínimo alcanzado'
        const description = `${product.name}: stock ${product.stock} ${product.unit} (mínimo: ${product.minStock} ${product.unit}).`
        insertNotification.run(id, title, description, product.id, now)
        notifications.push({
          id,
          source: 'stock',
          title,
          description,
          type: 'warning',
          createdAt: now,
          isRead: false
        })
      }
      return notifications
    })

    return transaction()
  }

  markLocalRead(id: string): void {
    this.db
      .prepare(`UPDATE desktop_notifications SET read_at = ? WHERE id = ? AND read_at IS NULL`)
      .run(new Date().toISOString(), id)
  }

  markAllLocalRead(): void {
    this.db
      .prepare('UPDATE desktop_notifications SET read_at = ? WHERE read_at IS NULL')
      .run(new Date().toISOString())
  }
}
