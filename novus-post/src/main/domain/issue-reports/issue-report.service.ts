import {
  ISSUE_REPORT_CATEGORIES,
  ISSUE_REPORT_IMAGE_MIME_TYPES,
  ISSUE_REPORT_MAX_IMAGE_BYTES,
  type IssueReportInput,
  type IssueReportResult
} from '@shared/contracts'
import type { DeviceAccountRepository } from '../../ports/device-account.repository'
import type { IssueReportPort } from '../../ports/issue-report.port'
import type { AuthService } from '../auth/auth.service'

const MIN_TITLE_LENGTH = 5
const MAX_TITLE_LENGTH = 120
const MIN_DESCRIPTION_LENGTH = 20
const MAX_DESCRIPTION_LENGTH = 4000
const VALID_CATEGORIES: ReadonlySet<string> = new Set(ISSUE_REPORT_CATEGORIES)

export class IssueReportService {
  constructor(
    private readonly reporter: IssueReportPort,
    private readonly auth: AuthService,
    private readonly accounts: DeviceAccountRepository
  ) {}

  async submit(input: IssueReportInput): Promise<IssueReportResult> {
    if (!this.auth.getSessionUser()) {
      return { success: false, error: 'Inicia sesión para enviar un reporte.' }
    }

    if (!input || typeof input !== 'object') {
      return { success: false, error: 'Los datos del reporte no son válidos.' }
    }

    const title = typeof input.title === 'string' ? input.title.trim() : ''
    const description = typeof input.description === 'string' ? input.description.trim() : ''

    if (title.length < MIN_TITLE_LENGTH || title.length > MAX_TITLE_LENGTH) {
      return {
        success: false,
        error: `El título debe tener entre ${MIN_TITLE_LENGTH} y ${MAX_TITLE_LENGTH} caracteres.`
      }
    }
    if (!VALID_CATEGORIES.has(input.category)) {
      return { success: false, error: 'Selecciona una categoría válida.' }
    }
    if (
      description.length < MIN_DESCRIPTION_LENGTH ||
      description.length > MAX_DESCRIPTION_LENGTH
    ) {
      return {
        success: false,
        error: `La descripción debe tener entre ${MIN_DESCRIPTION_LENGTH} y ${MAX_DESCRIPTION_LENGTH} caracteres.`
      }
    }
    if (input.image !== undefined) {
      const image = input.image
      if (
        typeof image !== 'object' ||
        image === null ||
        !ISSUE_REPORT_IMAGE_MIME_TYPES.some((mimeType) => mimeType === image.mimeType) ||
        !(image.data instanceof ArrayBuffer) ||
        image.data.byteLength === 0 ||
        image.data.byteLength > ISSUE_REPORT_MAX_IMAGE_BYTES
      ) {
        return {
          success: false,
          error: 'La imagen debe ser JPEG, PNG o WebP y no superar los 5 MB.'
        }
      }
    }

    const config = this.accounts.load()
    const account = config.accounts.find((item) => item.id === config.activeAccountId)
    if (!account?.token) {
      return {
        success: false,
        error: 'No hay una cuenta afiliada activa. Vincula tu cuenta para enviar reportes.'
      }
    }

    return this.reporter.submit(account.token, {
      title,
      category: input.category,
      description,
      ...(input.image ? { image: input.image } : {}),
      email: account.email
    })
  }
}
