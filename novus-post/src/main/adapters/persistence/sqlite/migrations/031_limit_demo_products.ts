import type Database from 'better-sqlite3'
import type { Migration } from './index'

const RETAINED_DEMO_CODES = [
  '7501055300075',
  '7501020512341',
  '7501018310012',
  '7501011122334',
  '7501000111209'
]

export const migration031LimitDemoProducts: Migration = {
  version: 31,
  name: 'limit_demo_products',
  up(db: Database.Database): void {
    const now = new Date().toISOString()
    db.prepare(
      `UPDATE products
       SET active = 0, deleted = 1, updated_at = ?
       WHERE id LIKE 'prod-seed-%'
         AND code NOT IN (?, ?, ?, ?, ?)`
    ).run(now, ...RETAINED_DEMO_CODES)
  }
}
