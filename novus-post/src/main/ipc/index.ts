import {
  closeDatabase,
  getDatabase,
  getDatabaseFilePath
} from '../adapters/persistence/sqlite/database'
import { runMigrations } from '../adapters/persistence/sqlite/migrations'
import { SqliteProductRepository } from '../adapters/persistence/sqlite/products.sqlite'
import { SqliteDesktopNotificationRepository } from '../adapters/persistence/sqlite/desktop-notifications.sqlite'
import { SqliteTaxRepository } from '../adapters/persistence/sqlite/taxes.sqlite'
import { SqliteBrandRepository } from '../adapters/persistence/sqlite/brands.sqlite'
import { SqliteSupplierRepository } from '../adapters/persistence/sqlite/suppliers.sqlite'
import { SqliteProductTypeRepository } from '../adapters/persistence/sqlite/product-types.sqlite'
import { SqliteProductBarcodeRepository } from '../adapters/persistence/sqlite/product-barcode.sqlite'
import { SqliteProductPriceTierRepository } from '../adapters/persistence/sqlite/product-price-tier.sqlite'
import { SqliteComboItemRepository } from '../adapters/persistence/sqlite/combo-items.sqlite'
import { SqliteProductBatchRepository } from '../adapters/persistence/sqlite/product-batch.sqlite'
import { SqliteStockMovementRepository } from '../adapters/persistence/sqlite/stock-movements.sqlite'
import { SqliteCategoryRepository } from '../adapters/persistence/sqlite/categories.sqlite'
import { SqliteUserRepository } from '../adapters/persistence/sqlite/users.sqlite'
import { SqliteSettingsRepository } from '../adapters/persistence/sqlite/settings.sqlite'
import { SqliteCustomerRepository } from '../adapters/persistence/sqlite/customers.sqlite'
import { SqliteSalesRepository } from '../adapters/persistence/sqlite/sales.sqlite'
import { SqliteExchangeRateRepository } from '../adapters/persistence/sqlite/exchange-rates.sqlite'
import { SqliteCurrencyConversionRepository } from '../adapters/persistence/sqlite/currency-conversion.sqlite'
import { SqliteCashRepository } from '../adapters/persistence/sqlite/cash.sqlite'
import { SqliteReportsRepository } from '../adapters/persistence/sqlite/reports.sqlite'
import { SqliteDatabaseMaintenanceRepository } from '../adapters/persistence/sqlite/database-maintenance.sqlite'
import { ScryptPasswordHasher } from '../adapters/security/scrypt-password-hasher'
import { SqliteTransactionRunner } from '../adapters/persistence/sqlite/transaction.sqlite'
import { BarcodeLabelPrinter } from '../adapters/hardware/barcode-label-printer'
import { LaravelAuthAdapter } from '../adapters/remote/laravel-auth.adapter'
import { BcvExchangeRateAdapter } from '../adapters/remote/bcv-exchange-rate.adapter'
import { LaravelDatabaseBackupAdapter } from '../adapters/remote/laravel-database-backup.adapter'
import { LaravelBackupDownloadAdapter } from '../adapters/remote/laravel-backup-download.adapter'
import { LaravelIssueReportAdapter } from '../adapters/remote/laravel-issue-report.adapter'
import { LaravelPanelNotificationsAdapter } from '../adapters/remote/laravel-panel-notifications.adapter'
import { LaravelNotificationsRealtimeAdapter } from '../adapters/remote/laravel-notifications-realtime.adapter'
import { publishDesktopNotification } from '../adapters/system/electron-desktop-notification-publisher'
import { SmtpMailerAdapter } from '../adapters/mail/smtp-mailer.adapter'
import { ProductService } from '../domain/products/product.service'
import { TaxService } from '../domain/taxes/tax.service'
import { BrandService } from '../domain/brands/brand.service'
import { SupplierService } from '../domain/suppliers/supplier.service'
import { ProductTypeService } from '../domain/product-types/product-type.service'
import { ProductBarcodeService } from '../domain/product-barcodes/product-barcode.service'
import { ProductPriceTierService } from '../domain/product-price-tiers/product-price-tier.service'
import { ComboItemService } from '../domain/combo-items/combo-item.service'
import { ProductBatchService } from '../domain/product-batches/product-batch.service'
import { InventoryService } from '../domain/inventory/inventory.service'
import { CategoryService } from '../domain/categories/category.service'
import { AuthService } from '../domain/auth/auth.service'
import { UserService } from '../domain/users/user.service'
import { SettingsService } from '../domain/settings/settings.service'
import { CustomerService } from '../domain/customers/customer.service'
import { SalesService } from '../domain/sales/sales.service'
import { ExchangeRateService } from '../domain/exchange-rate/exchange-rate.service'
import { CashService } from '../domain/cash/cash.service'
import { ReportsService } from '../domain/reports/reports.service'
import { DatabaseMaintenanceService } from '../domain/settings/database-maintenance.service'
import { IssueReportService } from '../domain/issue-reports/issue-report.service'
import { DesktopNotificationsService } from '../domain/desktop-notifications/desktop-notifications.service'
import { BootstrapService } from '../domain/bootstrap/bootstrap.service'
import { AffiliateAuthService } from '../domain/bootstrap/affiliate-auth.service'
import { registerProductIpc } from './products.ipc'
import { registerTaxIpc } from './taxes.ipc'
import { registerBrandIpc } from './brands.ipc'
import { registerSupplierIpc } from './suppliers.ipc'
import { registerProductTypeIpc } from './product-types.ipc'
import { registerProductBarcodeIpc } from './product-barcode.ipc'
import { registerProductPriceTierIpc } from './product-price-tier.ipc'
import { registerComboItemIpc } from './combo-items.ipc'
import { registerProductBatchIpc } from './product-batch.ipc'
import { registerInventoryIpc } from './inventory.ipc'
import { registerCategoryIpc } from './categories.ipc'
import { registerAuthIpc } from './auth.ipc'
import { registerUsersIpc } from './users.ipc'
import { registerSettingsIpc } from './settings.ipc'
import { registerCustomerIpc } from './customers.ipc'
import { registerSalesIpc } from './sales.ipc'
import { registerExchangeRateIpc } from './exchange-rate.ipc'
import { registerCashIpc } from './cash.ipc'
import { registerReportsIpc } from './reports.ipc'
import { registerDatabaseIpc } from './database.ipc'
import { registerAppWindowIpc } from './window.ipc'
import { registerIssueReportsIpc } from './issue-reports.ipc'
import { registerDesktopNotificationsIpc } from './desktop-notifications.ipc'
import { registerAppUpdateIpc } from './app-update.ipc'
import { registerBootstrapIpc } from './bootstrap.ipc'
import { JsonDeviceAccountRepository } from '../adapters/persistence/device-account.json'
import { LaravelCloudAccountAdapter } from '../adapters/remote/laravel-cloud-account.adapter'
import { SqliteAccountDatabaseAdapter } from '../adapters/persistence/sqlite/account-database'
import { BootstrapEnvironmentAdapter } from '../adapters/system/bootstrap-environment.adapter'
import { getElectronAppUpdater } from '../adapters/system/electron-app-updater'
import { getDesktopPresence } from '../presence'
import { configureLanRuntime, getLanTerminal } from '../lan-runtime'
import { LATEST_MIGRATION_VERSION } from '../adapters/persistence/sqlite/migrations'
import { app, BrowserWindow, ipcMain } from 'electron'
import { IPC_CHANNELS } from '@shared/contracts'
import { join } from 'node:path'
import { clearLanIpcHandlers, setSubscriptionAccess } from './ipc-guard'

let disconnectDesktopNotifications: (() => void) | null = null

/** Recorre `IPC_CHANNELS` para obtener todos los nombres de canal registrados. */
function collectChannelNames(value: unknown, output: string[]): void {
  if (typeof value === 'string') {
    output.push(value)
    return
  }
  if (value && typeof value === 'object') {
    for (const nested of Object.values(value)) collectChannelNames(nested, output)
  }
}

/**
 * Libera los handlers IPC existentes para poder reconstruir el árbol completo
 * al cambiar de base de datos (cuenta afiliada) sin reiniciar la aplicación.
 */
export function releaseIpcHandlers(): void {
  disconnectDesktopNotifications?.()
  disconnectDesktopNotifications = null
  const channels: string[] = []
  collectChannelNames(IPC_CHANNELS, channels)
  for (const channel of channels) ipcMain.removeHandler(channel)
  clearLanIpcHandlers()
}

/**
 * Composition root: inicializa persistencia, migraciones, servicios y canales IPC.
 * Es idempotente: libera los handlers previos antes de registrarlos de nuevo.
 */
export function registerIpcHandlers(): void {
  releaseIpcHandlers()
  const db = getDatabase()
  runMigrations(db)

  const productRepository = new SqliteProductRepository(db)
  const taxRepository = new SqliteTaxRepository(db)
  const brandRepository = new SqliteBrandRepository(db)
  const supplierRepository = new SqliteSupplierRepository(db)
  const productTypeRepository = new SqliteProductTypeRepository(db)
  const productBarcodeRepository = new SqliteProductBarcodeRepository(db)
  const productPriceTierRepository = new SqliteProductPriceTierRepository(db)
  const comboItemRepository = new SqliteComboItemRepository(db)
  const productBatchRepository = new SqliteProductBatchRepository(db)
  const stockMovementRepository = new SqliteStockMovementRepository(db)
  const categoryRepository = new SqliteCategoryRepository(db)
  const userRepository = new SqliteUserRepository(db)
  const settingsRepository = new SqliteSettingsRepository(db)
  const cashRepository = new SqliteCashRepository(db)
  const reportsRepository = new SqliteReportsRepository(db)
  const transactionRunner = new SqliteTransactionRunner(db)
  const deviceAccounts = new JsonDeviceAccountRepository()
  const presence = getDesktopPresence()
  const affiliateAuth = new AffiliateAuthService(deviceAccounts, presence, () => {
    setSubscriptionAccess(false)
    for (const window of BrowserWindow.getAllWindows()) {
      if (!window.isDestroyed() && !window.webContents.isDestroyed()) {
        window.webContents.send(IPC_CHANNELS.bootstrap.reauthenticationRequired)
      }
    }
  })
  const onAffiliateTokenRejected = (token: string): void => affiliateAuth.handleRejectedToken(token)
  presence.setTokenRejectedHandler(onAffiliateTokenRejected)

  const authAdapter = new LaravelAuthAdapter(undefined, onAffiliateTokenRejected)
  const passwordHasher = new ScryptPasswordHasher()
  const authService = new AuthService(userRepository, passwordHasher, authAdapter)
  const exchangeRateRepository = new SqliteExchangeRateRepository(db)
  const exchangeRateService = new ExchangeRateService(
    exchangeRateRepository,
    new BcvExchangeRateAdapter()
  )
  const currencyConversionRepository = new SqliteCurrencyConversionRepository(db)

  const productService = new ProductService(
    productRepository,
    taxRepository,
    brandRepository,
    supplierRepository,
    productTypeRepository,
    productBatchRepository,
    productBarcodeRepository,
    authService,
    transactionRunner
  )
  const productBarcodeService = new ProductBarcodeService(
    productBarcodeRepository,
    authService,
    transactionRunner
  )
  const productPriceTierService = new ProductPriceTierService(
    productPriceTierRepository,
    authService
  )
  const comboItemService = new ComboItemService(comboItemRepository, productRepository, authService)
  const productBatchService = new ProductBatchService(
    productBatchRepository,
    productRepository,
    authService
  )
  const issueReportService = new IssueReportService(
    new LaravelIssueReportAdapter(onAffiliateTokenRejected),
    authService,
    new JsonDeviceAccountRepository()
  )
  const inventoryService = new InventoryService(
    productRepository,
    stockMovementRepository,
    productBatchRepository,
    authService,
    transactionRunner,
    settingsRepository
  )
  const categoryService = new CategoryService(categoryRepository, authService)
  const taxService = new TaxService(taxRepository, authService)
  const brandService = new BrandService(brandRepository, authService)
  const supplierService = new SupplierService(supplierRepository, authService)
  const productTypeService = new ProductTypeService(productTypeRepository, authService)
  const userService = new UserService(userRepository, authService, passwordHasher)
  const mailerAdapter = new SmtpMailerAdapter()
  const settingsService = new SettingsService(
    settingsRepository,
    authService,
    exchangeRateService,
    currencyConversionRepository,
    transactionRunner,
    mailerAdapter
  )
  const customerRepository = new SqliteCustomerRepository(db)
  const customerService = new CustomerService(
    customerRepository,
    authService,
    cashRepository,
    transactionRunner,
    settingsRepository
  )
  const salesRepository = new SqliteSalesRepository(db)
  const salesService = new SalesService(
    productRepository,
    productPriceTierRepository,
    comboItemRepository,
    productBatchRepository,
    stockMovementRepository,
    salesRepository,
    cashRepository,
    customerService,
    settingsRepository,
    exchangeRateRepository,
    authService,
    transactionRunner
  )
  const cashService = new CashService(
    cashRepository,
    salesRepository,
    productRepository,
    comboItemRepository,
    productBatchRepository,
    stockMovementRepository,
    customerService,
    authService,
    transactionRunner,
    settingsRepository
  )
  const reportsService = new ReportsService(
    reportsRepository,
    authService,
    customerService,
    settingsRepository,
    exchangeRateRepository
  )
  const backupUploadAdapter = new LaravelDatabaseBackupAdapter(onAffiliateTokenRejected)
  const backupDownloadAdapter = new LaravelBackupDownloadAdapter(onAffiliateTokenRejected)
  const bootstrapEnvironment = new BootstrapEnvironmentAdapter(() => registerIpcHandlers())

  const databaseMaintenanceService = new DatabaseMaintenanceService(
    new SqliteDatabaseMaintenanceRepository(
      db,
      join(app.getPath('userData'), 'backups'),
      LATEST_MIGRATION_VERSION,
      getDatabaseFilePath(),
      closeDatabase
    ),
    backupUploadAdapter,
    authService
  )
  databaseMaintenanceService.setDownloader(backupDownloadAdapter)

  // Las copias se asocian a la cuenta afiliada, no a la sesión local por PIN:
  // el token Bearer vive en novuspos-device.json y se inyecta al reconstruir IPC.
  const deviceConfig = deviceAccounts.load()
  const activeAccount = deviceConfig.accounts.find(
    (account) => account.id === deviceConfig.activeAccountId
  )
  if (activeAccount) {
    databaseMaintenanceService.setUploadToken(activeAccount.token)
    databaseMaintenanceService.setDownloadToken(activeAccount.token)
  }

  const realtimeNotifications = new LaravelNotificationsRealtimeAdapter(onAffiliateTokenRejected)
  const desktopNotifications = new DesktopNotificationsService(
    productRepository,
    new SqliteDesktopNotificationRepository(db),
    deviceAccounts,
    authService,
    new LaravelPanelNotificationsAdapter(onAffiliateTokenRejected),
    realtimeNotifications,
    publishDesktopNotification
  )
  const checkStockNotifications = (): void => desktopNotifications.checkLowStock()
  disconnectDesktopNotifications = () => realtimeNotifications.disconnect()

  const barcodeLabelPrinter = new BarcodeLabelPrinter()

  registerProductIpc(productService, checkStockNotifications)
  registerTaxIpc(taxService)
  registerBrandIpc(brandService)
  registerSupplierIpc(supplierService)
  registerProductTypeIpc(productTypeService, checkStockNotifications)
  registerProductBarcodeIpc(
    productBarcodeService,
    productService,
    barcodeLabelPrinter,
    activeAccount?.nodeRole === 'satellite',
    getLanTerminal()
  )
  registerProductPriceTierIpc(productPriceTierService)
  registerComboItemIpc(comboItemService, checkStockNotifications)
  registerProductBatchIpc(productBatchService, checkStockNotifications)
  registerInventoryIpc(inventoryService, settingsService, checkStockNotifications)
  registerCategoryIpc(categoryService)
  registerAuthIpc(authService)
  registerUsersIpc(userService)
  registerSettingsIpc(settingsService)
  registerCustomerIpc(customerService)
  registerSalesIpc(salesService, checkStockNotifications)
  registerExchangeRateIpc(exchangeRateService)
  registerCashIpc(cashService, checkStockNotifications)
  registerReportsIpc(reportsService)
  registerDatabaseIpc(databaseMaintenanceService, () =>
    bootstrapEnvironment.switchAccountDatabase(getDatabaseFilePath())
  )
  registerAppWindowIpc()
  registerIssueReportsIpc(issueReportService)
  registerDesktopNotificationsIpc(desktopNotifications)
  registerAppUpdateIpc(getElectronAppUpdater())

  const bootstrapService = new BootstrapService(
    deviceAccounts,
    new LaravelCloudAccountAdapter(onAffiliateTokenRejected),
    new SqliteAccountDatabaseAdapter(),
    bootstrapEnvironment,
    presence,
    getLanTerminal()
  )
  registerBootstrapIpc(bootstrapService)
  configureLanRuntime(activeAccount ?? null, deviceAccounts, authService)
}
