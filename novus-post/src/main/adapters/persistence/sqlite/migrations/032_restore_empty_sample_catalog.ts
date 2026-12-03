import type Database from 'better-sqlite3'
import type { Migration } from './index'
import { seedDemoCatalogCategories, seedDemoCatalogProducts } from './006_seed_products'

export const migration032RestoreEmptySampleCatalog: Migration = {
  version: 32,
  name: 'restore_empty_sample_catalog',
  up(db: Database.Database): void {
    seedDemoCatalogCategories(db)

    const productCount = db
      .prepare('SELECT COUNT(*) AS total FROM products')
      .get() as { total: number }
    if (productCount.total === 0) seedDemoCatalogProducts(db)
  }
}
