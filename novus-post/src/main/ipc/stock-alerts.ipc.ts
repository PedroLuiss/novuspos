export async function executeWithStockAlert<T>(
  operation: () => T | Promise<T>,
  checkStock: () => void
): Promise<T> {
  const result = await operation()
  try {
    checkStock()
  } catch (error) {
    console.error('[desktop-notifications] No se pudieron actualizar las alertas de stock:', error)
  }
  return result
}
