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
  activationKey: string | null
  activationKeyRenewsAt?: string | null
  lastBackupAt?: string | null
}

/** Metadatos del respaldo vigente de la cuenta en la API. */
export interface CloudBackupInfo {
  createdAt: string
  sizeBytes: number
  sha256?: string | null
  source?: string
}

export interface CloudDownloadedBackup {
  filePath: string
  fileName: string
  createdAt: string
  sha256?: string
}

export type CloudResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; isNetworkError?: boolean; authRejected?: boolean }

/** Comunicación con la API de la landing para arranque, licencia y respaldos. */
export interface CloudAccountPort {
  login(email: string, password: string): Promise<CloudResult<CloudIdentity>>
  getOverview(token: string): Promise<CloudResult<CloudOverview>>
  getOnlineDesktopAddresses(token: string): Promise<CloudResult<string[]>>
  getLatestBackup(token: string): Promise<CloudResult<CloudBackupInfo | null>>
  downloadBackup(
    token: string,
    destinationPath: string,
    expectedSha256?: string | null
  ): Promise<CloudResult<CloudDownloadedBackup>>
  uploadBackup(
    token: string,
    backup: { fileName: string; createdAt: string; sha256?: string },
    filePath: string
  ): Promise<void>
}
