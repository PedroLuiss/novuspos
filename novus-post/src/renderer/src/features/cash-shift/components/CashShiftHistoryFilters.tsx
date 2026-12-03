export type CashShiftHistoryDateRange = 'ALL' | 'TODAY' | '7D' | '30D'
export type CashShiftHistoryDifferenceFilter =
  'ALL' | 'BALANCED' | 'SHORTFALL' | 'SURPLUS' | 'NO_DATA'

interface CashShiftHistoryFiltersProps {
  cashierFilter: string
  dateRange: CashShiftHistoryDateRange
  differenceFilter: CashShiftHistoryDifferenceFilter
  hasActiveFilters: boolean
  disabled: boolean
  onCashierFilterChange: (value: string) => void
  onDateRangeChange: (value: CashShiftHistoryDateRange) => void
  onDifferenceFilterChange: (value: CashShiftHistoryDifferenceFilter) => void
  onReset: () => void
  onRefresh: () => void
}

const fieldClass =
  'min-w-0 rounded border border-[#D1D1D1] bg-white px-2 py-1.5 font-normal text-[#1B1B1B]'
const labelClass = 'flex items-center gap-2 text-xs font-semibold text-[#5C5C5C]'

export function CashShiftHistoryFilters({
  cashierFilter,
  dateRange,
  differenceFilter,
  hasActiveFilters,
  disabled,
  onCashierFilterChange,
  onDateRangeChange,
  onDifferenceFilterChange,
  onReset,
  onRefresh
}: CashShiftHistoryFiltersProps): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className={`${labelClass} min-w-[220px] flex-1 flex-col items-start gap-1`}>
        Cajero o caja
        <input
          type="search"
          value={cashierFilter}
          onChange={(event) => onCashierFilterChange(event.target.value)}
          placeholder="Buscar por nombre o estación"
          className={`${fieldClass} w-full`}
        />
      </label>
      <label className={`${labelClass} flex-col items-start gap-1`}>
        Fecha de cierre
        <select
          value={dateRange}
          onChange={(event) => onDateRangeChange(event.target.value as CashShiftHistoryDateRange)}
          className={fieldClass}
        >
          <option value="ALL">Todo el historial</option>
          <option value="TODAY">Hoy</option>
          <option value="7D">Últimos 7 días</option>
          <option value="30D">Últimos 30 días</option>
        </select>
      </label>
      <label className={`${labelClass} flex-col items-start gap-1`}>
        Resultado de caja
        <select
          value={differenceFilter}
          onChange={(event) =>
            onDifferenceFilterChange(event.target.value as CashShiftHistoryDifferenceFilter)
          }
          className={fieldClass}
        >
          <option value="ALL">Todos</option>
          <option value="BALANCED">Cuadre exacto</option>
          <option value="SHORTFALL">Faltante</option>
          <option value="SURPLUS">Sobrante</option>
          <option value="NO_DATA">Sin dato de cierre</option>
        </select>
      </label>
      <button
        type="button"
        onClick={onReset}
        disabled={!hasActiveFilters}
        className="rounded border border-[#D1D1D1] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[#F3F3F3] disabled:cursor-not-allowed disabled:opacity-50"
      >
        Limpiar filtros
      </button>
      <button
        type="button"
        onClick={onRefresh}
        disabled={disabled}
        className="rounded border border-[#D1D1D1] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-[#F3F3F3] disabled:opacity-50"
      >
        {disabled ? 'Actualizando…' : 'Actualizar'}
      </button>
    </div>
  )
}
