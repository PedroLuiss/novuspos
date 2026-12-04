import type {
  AdjustStockInput,
  AdjustStockResult,
  KardexMovement,
  KardexMovementPage,
  KardexMovementQuery,
  KardexReason
} from '@shared/contracts'
import type { ProductRepository } from '../../ports/product.repository'
import type { StockMovementRepository } from '../../ports/stock-movement.repository'
import type { ProductBatchRepository } from '../../ports/product-batch.repository'
import type { TransactionRunner } from '../../ports/transaction'
import type { SettingsRepository } from '../../ports/settings.repository'
import type { AuthService } from '../auth/auth.service'
import { NotFoundError, ValidationError } from '../shared/errors'
import { isValidProductQuantity } from '@shared/lib/product-quantity'
import { issueFromBatches } from '@shared/lib/product-batches'
import { roundMoney } from '../shared/money'

/** Servicio de dominio de inventario: registra movimientos y ajusta stock. */
export class InventoryService {
  constructor(
    private readonly products: ProductRepository,
    private readonly movements: StockMovementRepository,
    private readonly batches: ProductBatchRepository,
    private readonly auth: AuthService,
    private readonly tx: TransactionRunner,
    private readonly settings: SettingsRepository
  ) {}

  adjustStock(input: AdjustStockInput): AdjustStockResult {
    this.auth.requirePermission('inventory', 'El usuario no tiene acceso al módulo de inventario.')
    const user = this.auth.requirePermission(
      'CAN_ADJUST_STOCK',
      'El usuario no tiene permiso para ajustar el inventario.'
    )

    const product = this.products.findById(input.productId)
    if (!product) throw new NotFoundError('Producto no encontrado')

    // Los servicios no controlan existencias: ajustar sería un dato sin sentido.
    if (product.trackStock === false) {
      throw new ValidationError(
        `"${product.name}" es un servicio y no maneja stock; no se pueden registrar entradas o salidas.`
      )
    }
    // El stock de un combo se deriva de sus componentes (MIN stock/cantidad). Escribir
    // directamente en products.stock sería ignorado por la consulta efectiva: se bloquea
    // con un mensaje claro en lugar de "ajustar" sin efecto.
    if (product.typeKind === 'combo') {
      throw new ValidationError(
        `El stock de "${product.name}" se calcula desde sus componentes. Ajuste el stock de los componentes del combo.`
      )
    }

    if (!isValidProductQuantity(input.quantity, product.unit)) {
      throw new ValidationError(
        'La cantidad debe ser positiva; solo los productos medibles aceptan fracciones de hasta 3 decimales.'
      )
    }

    if (input.type !== 'ENTRADA' && input.type !== 'SALIDA') {
      throw new ValidationError('El tipo de movimiento no es válido.')
    }

    const inbound = input.type === 'ENTRADA'
    const validReason = inbound
      ? input.reason === 'ENTRADA_MASIVA' ||
        input.reason === 'INVENTARIO_INICIAL' ||
        input.reason === 'DEVOLUCION'
      : input.reason === 'SALIDA_AJUSTE' ||
        input.reason === 'MERMA' ||
        input.reason === 'DEVOLUCION'
    if (!validReason) {
      throw new ValidationError('El motivo seleccionado no corresponde al tipo de movimiento.')
    }

    if (input.costPrice !== undefined) {
      if (input.type !== 'ENTRADA' || input.reason !== 'ENTRADA_MASIVA') {
        throw new ValidationError(
          'El costo de compra solo se puede actualizar en entradas masivas de inventario.'
        )
      }
      if (
        typeof input.costPrice !== 'number' ||
        !Number.isFinite(input.costPrice) ||
        input.costPrice < 0
      ) {
        throw new ValidationError('El costo unitario debe ser un monto válido y no negativo.')
      }
    }
    if (input.profitMarginPercent !== undefined && input.costPrice === undefined) {
      throw new ValidationError('El porcentaje de ganancia requiere un nuevo costo de compra.')
    }

    const unitCost = input.costPrice === undefined ? product.costPrice : roundMoney(input.costPrice)
    let salePrice = product.salePrice
    if (input.costPrice !== undefined && unitCost > 0) {
      const currentMargin =
        product.costPrice > 0
          ? Math.max(
              0,
              Number(
                (((product.salePrice - product.costPrice) / product.costPrice) * 100).toFixed(1)
              )
            )
          : 10
      const margin = input.profitMarginPercent ?? currentMargin
      if (typeof margin !== 'number' || !Number.isFinite(margin) || margin < 0) {
        throw new ValidationError('El porcentaje de ganancia debe ser un número no negativo.')
      }
      salePrice = roundMoney(unitCost * (1 + margin / 100))
      if (salePrice <= 0) {
        throw new ValidationError('El precio de venta calculado debe ser mayor que cero.')
      }
    }
    const previousStock = product.stock
    if (!inbound && input.quantity > previousStock) {
      throw new ValidationError(
        `Stock insuficiente para "${product.name}". Disponible: ${previousStock}.`
      )
    }
    const newStock = inbound ? previousStock + input.quantity : previousStock - input.quantity

    let batchNumber: string | undefined
    const timestamp = new Date().toISOString()
    if (product.trackBatches && inbound) {
      batchNumber = `AJUSTE-${timestamp.slice(0, 10)}`
    }

    const movement: KardexMovement = {
      id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp,
      productId: product.id,
      productName: product.name,
      productCode: product.code,
      type: input.type,
      reason: input.reason,
      previousStock,
      quantity: input.quantity,
      newStock,
      responsibleUser: user.name,
      notes: input.notes,
      source: 'INVENTORY',
      unit: product.unit,
      batchNumber,
      unitCost,
      valuationBasis: 'PRODUCT_COST',
      currency: this.settings.getBusiness().currency
    }

    return this.tx.run(() => {
      let movementToPersist = movement
      // Productos con lotes: reflejar el ajuste en los lotes (FEFO para salidas).
      if (product.trackBatches && !inbound) {
        const batchRows = this.batches.findByProductId(product.id, true)
        const result = issueFromBatches(batchRows, input.quantity, 'FEFO')
        if (result.shortfall > 0) {
          throw new ValidationError(
            `Stock insuficiente en los lotes de "${product.name}" (faltan ${result.shortfall}).`
          )
        }
        for (const issue of result.issues) {
          const batch = this.batches.findById(issue.batchId)
          if (batch) {
            this.batches.update({
              ...batch,
              quantity: batch.quantity - issue.quantity,
              updatedAt: new Date().toISOString()
            })
          }
        }
        movementToPersist = {
          ...movement,
          batchNumber: result.issues.map((issue) => issue.batchNumber).join(', ') || undefined
        }
      } else if (product.trackBatches && inbound) {
        // Entrada manual: crear un lote genérico con la fecha de hoy.
        const now = timestamp
        const inboundBatchNumber = `AJUSTE-${now.slice(0, 10)}`
        this.batches.create({
          id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          productId: product.id,
          batchNumber: inboundBatchNumber,
          quantity: input.quantity,
          active: true,
          enteredAt: now,
          createdAt: now,
          updatedAt: now
        })
      }

      if (unitCost !== product.costPrice || salePrice !== product.salePrice) {
        this.products.setPricing(product.id, unitCost, salePrice)
      }
      const updated = this.products.setStock(product.id, newStock)
      this.movements.insert(movementToPersist)
      return { product: updated, movement: movementToPersist }
    })
  }

  listMovements(query: KardexMovementQuery): KardexMovementPage {
    return this.movements.findPage(this.normalizeMovementQuery(query))
  }

  listAllMovements(query: KardexMovementQuery): KardexMovement[] {
    const normalized = this.normalizeMovementQuery(query)
    return this.movements.findAll({ ...normalized, page: 1, pageSize: 100 })
  }

  private normalizeMovementQuery(query: KardexMovementQuery): KardexMovementQuery {
    if (!query || typeof query !== 'object') {
      throw new ValidationError('Los filtros del Kardex no son válidos.')
    }

    const periods = ['WEEK', 'MONTH', 'YEAR', 'ALL']
    const types = ['ALL', 'ENTRADA', 'SALIDA']
    const reasons: Array<KardexReason | 'ALL'> = [
      'ALL',
      'VENTA',
      'COMBO',
      'ENTRADA_MASIVA',
      'SALIDA_AJUSTE',
      'MERMA',
      'DEVOLUCION',
      'INVENTARIO_INICIAL'
    ]
    if (
      !periods.includes(query.period) ||
      !types.includes(query.type) ||
      !reasons.includes(query.reason)
    ) {
      throw new ValidationError('Uno o más filtros del Kardex no son válidos.')
    }
    if (!Number.isSafeInteger(query.page) || query.page < 1 || query.page > 1_000_000) {
      throw new ValidationError('La página solicitada no es válida.')
    }
    if (![25, 50, 100].includes(query.pageSize)) {
      throw new ValidationError('El tamaño de página debe ser 25, 50 o 100 movimientos.')
    }
    if (typeof query.search !== 'string' || query.search.length > 120) {
      throw new ValidationError('La búsqueda debe tener como máximo 120 caracteres.')
    }

    if (query.period !== 'ALL') {
      const from = typeof query.from === 'string' ? new Date(query.from).getTime() : Number.NaN
      const to = typeof query.to === 'string' ? new Date(query.to).getTime() : Number.NaN
      if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) {
        throw new ValidationError('El rango de fechas del Kardex no es válido.')
      }
    }

    return {
      ...query,
      search: query.search.trim(),
      from: query.period === 'ALL' ? undefined : query.from,
      to: query.period === 'ALL' ? undefined : query.to
    }
  }
}
