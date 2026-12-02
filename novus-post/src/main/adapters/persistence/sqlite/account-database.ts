import Database from 'better-sqlite3'
import { app } from 'electron'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { BootstrapCompanyInput } from '@shared/contracts'
import { ROLE_DEFAULT_PERMISSIONS } from '@shared/contracts'
import type {
  AccountDatabasePort,
  AccountDatabaseSetupResult
} from '../../../ports/account-database.port'
import { ScryptPasswordHasher } from '../../security/scrypt-password-hasher'
import { runMigrations } from './migrations'
import { SqliteSettingsRepository } from './settings.sqlite'
import { SqliteUserRepository } from './users.sqlite'

const DEMO_EMAILS = ['admin@novuspos.pe', 'cajero.central@novuspos.pe']

/** Ruta aislada de SQLite para una cuenta de la landing. */
export function getAccountDatabasePath(accountId: string): string {
  const safeId = accountId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'account'
  return join(app.getPath('userData'), 'accounts', safeId, 'novuspos.sqlite')
}

/** Adaptador SQLite que crea o reutiliza la base exclusiva de una cuenta. */
export class SqliteAccountDatabaseAdapter implements AccountDatabasePort {
  getPath(accountId: string): string {
    return getAccountDatabasePath(accountId)
  }

  setup(
    accountId: string,
    identity: { email: string; name: string; password: string },
    company: BootstrapCompanyInput
  ): AccountDatabaseSetupResult {
    return this.prepare(accountId, identity, company)
  }

  exists(dbPath: string): boolean {
    return existsSync(dbPath)
  }

  syncAdminCredentials(
    dbPath: string,
    identity: { email: string; name: string; password: string },
    company: BootstrapCompanyInput
  ): void {
    const db = new Database(dbPath)
    try {
      db.pragma('foreign_keys = ON')
      const email = identity.email.trim().toLowerCase()
      const existing = db
        .prepare("SELECT id FROM users WHERE LOWER(email) = ? AND role = 'ADMIN'")
        .get(email) as { id: string } | undefined
      const passwordHash = new ScryptPasswordHasher().hash(identity.password)
      const now = new Date().toISOString()

      if (existing) {
        db.prepare(
          `UPDATE users
           SET password_hash = ?, pin = ?, name = ?, branch = ?, station = ?, updated_at = ?
           WHERE id = ?`
        ).run(
          passwordHash,
          company.pin,
          identity.name || 'Administrador',
          company.branch || 'Sucursal Central',
          company.station || 'CAJA-01',
          now,
          existing.id
        )
        return
      }

      db.prepare(
        `INSERT INTO users (
          id, username, email, password_hash, pin, name, role, active,
          permissions, branch, station, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'ADMIN', 1, ?, ?, ?, ?, ?)`
      ).run(
        `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        email.split('@')[0] || 'admin',
        email,
        passwordHash,
        company.pin,
        identity.name || 'Administrador',
        JSON.stringify([...ROLE_DEFAULT_PERMISSIONS.ADMIN]),
        company.branch || 'Sucursal Central',
        company.station || 'CAJA-01',
        now,
        now
      )
    } finally {
      db.close()
    }
  }

  private prepare(
    accountId: string,
    identity: { email: string; name: string; password: string },
    company: BootstrapCompanyInput
  ): AccountDatabaseSetupResult {
    const dbPath = getAccountDatabasePath(accountId)
    mkdirSync(dirname(dbPath), { recursive: true })
    const created = !existsSync(dbPath)

    const db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    db.pragma('busy_timeout = 5000')

    try {
      runMigrations(db)

      if (created) {
        db.transaction(() => {
          db.exec(`
            DELETE FROM stock_movements WHERE product_id LIKE 'prod-seed-%';
            DELETE FROM product_barcodes WHERE product_id LIKE 'prod-seed-%';
            DELETE FROM product_price_tiers WHERE product_id LIKE 'prod-seed-%';
            DELETE FROM sale_items WHERE product_id LIKE 'prod-seed-%';
            DELETE FROM product_batches WHERE product_id LIKE 'prod-seed-%';
            DELETE FROM combo_items
            WHERE combo_id LIKE 'prod-seed-%' OR component_id LIKE 'prod-seed-%';
            DELETE FROM products WHERE parent_id LIKE 'prod-seed-%';
            DELETE FROM products WHERE id LIKE 'prod-seed-%';
            DELETE FROM categories WHERE id LIKE 'cat-seed-%';
          `)
          db.prepare(`DELETE FROM users WHERE LOWER(email) IN (?, ?)`).run(
            DEMO_EMAILS[0],
            DEMO_EMAILS[1]
          )
        })()
      }

      const users = new SqliteUserRepository(db)
      const email = identity.email.trim().toLowerCase()
      if (!users.findByEmail(email)) {
        const hasher = new ScryptPasswordHasher()
        users.create({
          username: email.split('@')[0] || 'admin',
          email,
          name: identity.name || 'Administrador',
          password: hasher.hash(identity.password),
          pin: company.pin,
          role: 'ADMIN',
          permissions: [...ROLE_DEFAULT_PERMISSIONS.ADMIN],
          branch: company.branch || 'Sucursal Central',
          station: company.station || 'CAJA-01'
        })
      }

      const settings = new SqliteSettingsRepository(db)
      const current = settings.getBusiness()
      settings.updateBusiness(
        {
          ...current,
          legalName: company.legalName,
          tradeName: company.tradeName,
          taxIdType: company.taxIdType,
          taxId: company.taxId,
          taxRegime: company.taxRegime,
          ownerName: company.ownerName,
          ownerTaxId: company.ownerTaxId,
          address: company.address,
          district: company.district,
          city: company.city,
          state: company.state,
          municipality: company.municipality,
          parish: company.parish,
          country: company.country,
          postalCode: company.postalCode,
          currency: company.currency,
          email: company.email || email,
          phone: company.phone,
          mobile: company.mobile,
          website: company.website
        },
        email
      )
    } finally {
      db.close()
    }

    return { dbPath, created }
  }
}
