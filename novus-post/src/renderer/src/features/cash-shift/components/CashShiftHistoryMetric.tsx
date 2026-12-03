interface CashShiftHistoryMetricProps {
  label: string
  value: string
  detail?: string
  tone?: 'default' | 'danger' | 'warning'
}

export function CashShiftHistoryMetric({
  label,
  value,
  detail,
  tone = 'default'
}: CashShiftHistoryMetricProps): React.JSX.Element {
  const valueColor =
    tone === 'danger' ? 'text-[#C42B1C]' : tone === 'warning' ? 'text-amber-700' : 'text-[#1B1B1B]'

  return (
    <article className="rounded border border-[#E5E5E5] bg-white px-3 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-wide text-[#5C5C5C]">{label}</p>
      <p className={`mt-1 font-mono text-lg font-bold ${valueColor}`}>{value}</p>
      {detail && <p className="mt-0.5 text-[10px] text-[#717783]">{detail}</p>}
    </article>
  )
}
