interface DatabaseBackupActionsProps {
  busyAction: string | null
  onCreateBackup: () => void
  onVerify: () => void
  onOptimize: () => void
}

export function DatabaseBackupActions({
  busyAction,
  onCreateBackup,
  onVerify,
  onOptimize
}: DatabaseBackupActionsProps): React.JSX.Element {
  return (
    <section className="grid gap-2 sm:grid-cols-3">
      <ActionButton
        title="Crear respaldo"
        description="Guarda una copia verificada en este equipo y, si hay una cuenta vinculada, conserva otra copia allí."
        label={busyAction === 'backup' ? 'Creando…' : 'Crear respaldo ahora'}
        disabled={busyAction !== null}
        onClick={onCreateBackup}
      />
      <ActionButton
        title="Verificar integridad"
        description="Comprueba que la información pueda utilizarse correctamente."
        label={busyAction === 'verify' ? 'Verificando…' : 'Verificar datos'}
        disabled={busyAction !== null}
        onClick={onVerify}
      />
      <ActionButton
        title="Optimizar almacenamiento"
        description="Ordena la base de datos después de crear una copia preventiva."
        label={busyAction === 'optimize' ? 'Optimizando…' : 'Optimizar ahora'}
        disabled={busyAction !== null}
        onClick={onOptimize}
      />
    </section>
  )
}

export function DatabaseBackupRecoveryActions({
  busyAction,
  onRestoreLocal,
  onRestoreAccount
}: {
  busyAction: string | null
  onRestoreLocal: () => void
  onRestoreAccount: () => void
}): React.JSX.Element {
  return (
    <section className="space-y-2">
      <div>
        <h4 className="font-bold text-[#1B1B1B]">Opciones de recuperación</h4>
        <p className="mt-1 text-[11px] text-[#5C5C5C]">
          Se conserva una copia preventiva antes de reemplazar los datos actuales.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <RecoveryAction
          title="Restaurar desde archivo"
          description="Seleccione una copia válida de NovusPOS. La aplicación se reiniciará al finalizar."
          label={
            busyAction === 'restore'
              ? 'Preparando restauración…'
              : 'Seleccionar archivo y restaurar'
          }
          onClick={onRestoreLocal}
          disabled={busyAction !== null}
          tone="danger"
        />
        <RecoveryAction
          title="Recuperar desde la cuenta vinculada"
          description="Recupera la copia más reciente asociada a su cuenta. Requiere conexión a Internet."
          label={
            busyAction === 'restore-account' ? 'Recuperando copia…' : 'Recuperar copia de la cuenta'
          }
          onClick={onRestoreAccount}
          disabled={busyAction !== null}
          tone="primary"
        />
      </div>
    </section>
  )
}

function ActionButton({
  title,
  description,
  label,
  disabled,
  onClick
}: {
  title: string
  description: string
  label: string
  disabled: boolean
  onClick: () => void
}): React.JSX.Element {
  return (
    <article className="rounded border border-[#E5E5E5] p-3">
      <h4 className="font-bold">{title}</h4>
      <p className="my-2 min-h-10 text-[10px] text-[#5C5C5C]">{description}</p>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="w-full rounded bg-[#0067C0] py-2 font-bold text-white hover:bg-[#005A9E] disabled:opacity-50"
      >
        {label}
      </button>
    </article>
  )
}

function RecoveryAction({
  title,
  description,
  label,
  disabled,
  onClick,
  tone
}: {
  title: string
  description: string
  label: string
  disabled: boolean
  onClick: () => void
  tone: 'danger' | 'primary'
}): React.JSX.Element {
  const styles =
    tone === 'danger'
      ? {
          container: 'border-red-200 bg-red-50/50',
          title: 'text-[#C42B1C]',
          button: 'border-red-300 text-[#C42B1C] hover:bg-red-50'
        }
      : {
          container: 'border-blue-200 bg-blue-50/50',
          title: 'text-[#0067C0]',
          button: 'border-blue-300 text-[#0067C0] hover:bg-blue-50'
        }

  return (
    <article className={`rounded border p-3 ${styles.container}`}>
      <h4 className={`font-bold ${styles.title}`}>{title}</h4>
      <p className="my-2 min-h-14 text-[11px] text-[#5C5C5C]">{description}</p>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={`w-full rounded border bg-white py-2 font-bold disabled:opacity-50 ${styles.button}`}
      >
        {label}
      </button>
    </article>
  )
}
