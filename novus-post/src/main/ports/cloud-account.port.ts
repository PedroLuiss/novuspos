export interface CloudIdentity {
  token: string
  id: string
  email: string
  name: string
  organizationName: string
}

export interface CloudOverview {
  organizationName: string
  planName: string
  subscriptionStatus: string
  dueAt: string | null
  activationKey: string
  activationKeyRenewsAt?: string | null
  lastBackupAt?: string | null
}

export type CloudResult<T> =
  { ok: true; data: T } | { ok: false; error: string; isNetworkError?: boolean }

/** Comunicación con la API de la landing para arranque, licencia y respaldos. */
export interface CloudAccountPort {
  login(email: string, password: string): Promise<CloudResult<CloudIdentity>>
  getOverview(token: string): Promise<CloudResult<CloudOverview>>
  uploadBackup(
    token: string,
    backup: { fileName: string; createdAt: string; sha256?: string },
    filePath: string
  ): Promise<void>
}
