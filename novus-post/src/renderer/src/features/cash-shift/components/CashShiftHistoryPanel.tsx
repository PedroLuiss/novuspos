import { useMemo, useState } from 'react'
import type { CashRegisterData } from '@shared/contracts'
import { formatCurrency, formatCurrencyTotals } from '../../../shared/lib/currency'
import { isWithinDateRange, matchesDifference } from '../cashShiftHistoryFilters'
import {
  CashShiftHistoryFilters,
  type CashShiftHistoryDateRange,
  type CashShiftHistoryDifferenceFilter
} from './CashShiftHistoryFilters'
import { CashShiftHistoryMetric } from './CashShiftHistoryMetric'
import { CashShiftHistoryPagination } from './CashShiftHistoryPagination'

interface CashShiftHistoryPanelProps {
  options: CashRegisterData['shiftOptions']
  selectedShiftId?: string
  disabled: boolean
  onSelect: (shiftId: string) => void
  onRefresh: () => void
  onClose: () => void
}

const formatDate = (date: string | undefined): string =>
  date ? new Date(date).toLocaleString('es-VE') : '—'

function formatDuration(openedAt: string, closedAt?: string): string {
  if (!closedAt) return '—'
  const start = new Date(openedAt).getTime()
  const end = new Date(closedAt).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end)) return '—'
  const durationMinutes = Math.max(0, Math.floor((end - start) / 60_000))
  const days = Math.floor(durationMinutes / 1440)
  const hours = Math.floor((durationMinutes % 1440) / 60)
  const minutes = durationMinutes % 60
  if (days > 0) return `${days} d ${hours} h`
  if (hours > 0) return `${hours} h ${minutes} min`
  return `${minutes} min`
}

export function CashShiftHistoryPanel({
  options,
  selectedShiftId,
  disabled,
  onSelect,
  onRefresh,
  onClose
}: CashShiftHistoryPanelProps): React.JSX.Element {
  const [cashierFilter, setCashierFilter] = useState('')
  const [dateRange, setDateRange] = useState<CashShiftHistoryDateRange>('ALL')
  const [differenceFilter, setDifferenceFilter] = useState<CashShiftHistoryDifferenceFilter>('ALL')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const closedShifts = useMemo(
    () =>
      options
        .filter((option) => option.closedAt)
        .sort((left, right) => {
          const leftDate = new Date(left.closedAt ?? '').getTime()
          const rightDate = new Date(right.closedAt ?? '').getTime()
          return (
            (Number.isFinite(rightDate) ? rightDate : 0) -
            (Number.isFinite(leftDate) ? leftDate : 0)
          )
        }),
    [options]
  )
  const filteredShifts = useMemo(
    () =>
      closedShifts.filter(
        (option) =>
          `${option.cashierName} ${option.stationName} ${option.id}`
            .toLocaleLowerCase()
            .includes(cashierFilter.trim().toLocaleLowerCase()) &&
          isWithinDateRange(option.closedAt, dateRange) &&
          matchesDifference(option.difference, differenceFilter)
      ),
    [cashierFilter, closedShifts, dateRange, differenceFilter]
  )
  const totalPages = Math.max(1, Math.ceil(filteredShifts.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const visibleShifts = filteredShifts.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const hasActiveFilters =
    Boolean(cashierFilter.trim()) || dateRange !== 'ALL' || differenceFilter !== 'ALL'
  const balancedCount = filteredShifts.filter((shift) => shift.difference === 0).length
  const shortfalls = filteredShifts.filter((shift) => (shift.difference ?? 0) < 0)
  const surpluses = filteredShifts.filter((shift) => (shift.difference ?? 0) > 0)
  const shortfallTotal = formatCurrencyTotals(
    shortfalls.map((shift) => ({
      amount: Math.abs(shift.difference ?? 0),
      currency: shift.currency
    }))
  )
  const surplusTotal = formatCurrencyTotals(
    surpluses.map((shift) => ({ amount: shift.difference ?? 0, currency: shift.currency }))
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <section className="flex max-h-[90vh] w-full max-w-7xl flex-col overflow-hidden rounded border border-[#D1D1D1] bg-white shadow-xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] bg-[#F9F9F9] px-4 py-3">
          <div>
            <h3 className="text-sm font-bold uppercase">Cajas cerradas de todos los cajeros</h3>
            <p className="mt-1 text-xs text-[#5C5C5C]">
              Auditoría de turnos · {filteredShifts.length} de {closedShifts.length} registros
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CashShiftHistoryFilters
              cashierFilter={cashierFilter}
              dateRange={dateRange}
              differenceFilter={differenceFilter}
              hasActiveFilters={hasActiveFilters}
              disabled={disabled}
              onCashierFilterChange={(value) => {
                setCashierFilter(value)
                setPage(1)
              }}
              onDateRangeChange={(value) => {
                setDateRange(value)
                setPage(1)
              }}
              onDifferenceFilterChange={(value) => {
                setDifferenceFilter(value)
                setPage(1)
              }}
              onReset={() => {
                setCashierFilter('')
                setDateRange('ALL')
                setDifferenceFilter('ALL')
                setPage(1)
              }}
              onRefresh={onRefresh}
            />
          </div>
        </header>
        <div className="grid gap-2 border-b border-[#E5E5E5] bg-[#F9F9F9] p-3 sm:grid-cols-2 xl:grid-cols-4">
          <CashShiftHistoryMetric
            label="Turnos cerrados"
            value={filteredShifts.length.toLocaleString('es-VE')}
          />
          <CashShiftHistoryMetric
            label="Cuadre exacto"
            value={balancedCount.toLocaleString('es-VE')}
            detail={`${filteredShifts.length ? ((balancedCount / filteredShifts.length) * 100).toFixed(0) : 0}% de los resultados`}
          />
          <CashShiftHistoryMetric
            label="Faltantes acumulados"
            value={shortfallTotal || '—'}
            detail={`${shortfalls.length} turnos con diferencia`}
            tone="danger"
          />
          <CashShiftHistoryMetric
            label="Sobrantes acumulados"
            value={surplusTotal || '—'}
            detail={`${surpluses.length} turnos con diferencia`}
            tone="warning"
          />
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[1250px] text-left text-xs">
            <thead className="sticky top-0 bg-white text-[10px] uppercase text-[#5C5C5C]">
              <tr className="border-b border-[#E5E5E5]">
                <th className="px-3 py-2">Cajero</th>
                <th className="px-3 py-2">Apertura</th>
                <th className="px-3 py-2">Cierre</th>
                <th className="px-3 py-2">Duración</th>
                <th className="px-3 py-2 text-right">Fondo inicial</th>
                <th className="px-3 py-2 text-right">Esperado</th>
                <th className="px-3 py-2 text-right">Contado</th>
                <th className="px-3 py-2 text-right">Desviación</th>
                <th className="px-3 py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {filteredShifts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-[#717783]">
                    {closedShifts.length === 0
                      ? 'Todavía no hay cajas cerradas registradas.'
                      : 'No hay turnos que coincidan con los filtros aplicados.'}
                  </td>
                </tr>
              ) : (
                visibleShifts.map((shift) => (
                  <tr
                    key={shift.id}
                    className={
                      shift.id === selectedShiftId ? 'bg-[#0067C0]/5' : 'hover:bg-[#F9F9F9]'
                    }
                  >
                    <td className="whitespace-nowrap px-3 py-2">
                      <strong className="block font-semibold">{shift.cashierName}</strong>
                      <span className="text-[10px] font-semibold text-[#0067C0]">
                        {shift.stationName}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{formatDate(shift.openedAt)}</td>
                    <td className="whitespace-nowrap px-3 py-2">{formatDate(shift.closedAt)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-[#5C5C5C]">
                      {formatDuration(shift.openedAt, shift.closedAt)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {formatCurrency(shift.openingAmount, shift.currency)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {formatCurrency(shift.expectedCash, shift.currency)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {shift.countedCash === undefined
                        ? '—'
                        : formatCurrency(shift.countedCash, shift.currency)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {shift.difference === undefined ? (
                        <span className="text-[#717783]">Sin dato</span>
                      ) : (
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`font-mono font-semibold ${
                              shift.difference < 0
                                ? 'text-[#C42B1C]'
                                : shift.difference > 0
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {shift.difference < 0 ? '−' : shift.difference > 0 ? '+' : ''}
                            {formatCurrency(Math.abs(shift.difference), shift.currency)}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                              shift.difference < 0
                                ? 'border-red-200 bg-red-50 text-[#C42B1C]'
                                : shift.difference > 0
                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {shift.difference < 0
                              ? 'Faltante'
                              : shift.difference > 0
                                ? 'Sobrante'
                                : 'Cuadrada'}
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          onSelect(shift.id)
                          onClose()
                        }}
                        className="rounded bg-[#0067C0] px-3 py-1.5 font-semibold text-white hover:bg-[#005A9E] disabled:opacity-50"
                      >
                        Ver detalle
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <CashShiftHistoryPagination
          page={currentPage}
          pageSize={pageSize}
          totalItems={filteredShifts.length}
          totalPages={totalPages}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size)
            setPage(1)
          }}
        />
        <footer className="flex justify-end border-t border-[#E5E5E5] bg-[#F9F9F9] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#D1D1D1] bg-white px-3 py-1.5 text-xs font-semibold"
          >
            Cerrar
          </button>
        </footer>
      </section>
    </div>
  )
}
