interface CashShiftHistoryPaginationProps {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

const pageSizes = [10, 25, 50, 100]
const buttonClass =
  'rounded border border-[#D1D1D1] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[#F3F3F3] disabled:cursor-not-allowed disabled:opacity-40'

export function CashShiftHistoryPagination({
  page,
  pageSize,
  totalItems,
  totalPages,
  onPageChange,
  onPageSizeChange
}: CashShiftHistoryPaginationProps): React.JSX.Element {
  const firstItem = totalItems === 0 ? 0 : (page - 1) * pageSize + 1
  const lastItem = Math.min(page * pageSize, totalItems)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5E5] bg-[#F9F9F9] px-4 py-2.5 text-xs text-[#5C5C5C]">
      <span aria-live="polite">
        Mostrando{' '}
        <strong className="text-[#1B1B1B]">
          {firstItem}–{lastItem}
        </strong>{' '}
        de <strong className="text-[#1B1B1B]">{totalItems}</strong> cajas
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">
          Filas por página
          <select
            aria-label="Filas por página"
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
            className="rounded border border-[#D1D1D1] bg-white px-2 py-1.5 text-[#1B1B1B]"
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <span className="min-w-[88px] text-center font-semibold text-[#1B1B1B]">
          Página {page} de {totalPages}
        </span>
        <button
          type="button"
          aria-label="Página anterior"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={buttonClass}
        >
          Anterior
        </button>
        <button
          type="button"
          aria-label="Página siguiente"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={buttonClass}
        >
          Siguiente
        </button>
      </div>
    </div>
  )
}
