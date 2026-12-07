import { API_CONFIG } from '@shared/config/api.config'
import type { IssueReportCategory, IssueReportResult } from '@shared/contracts'
import type { IssueReportPort, IssueReportSubmission } from '../../ports/issue-report.port'

/** Categorías del escritorio traducidas al catálogo de temas de Laravel. */
const TOPIC_BY_CATEGORY: Record<IssueReportCategory, string> = {
  sales: 'ventas',
  inventory: 'inventario',
  cash: 'caja',
  customers: 'clientes',
  reports: 'reportes',
  settings: 'ajustes',
  other: 'otro'
}

interface LaravelSupportTicketResponse {
  id?: string
  reference?: string
  message?: string
  errors?: Record<string, string[]>
}

export class LaravelIssueReportAdapter implements IssueReportPort {
  constructor(private readonly onTokenRejected?: (token: string) => void) {}

  async submit(token: string, input: IssueReportSubmission): Promise<IssueReportResult> {
    if (!token) {
      return {
        success: false,
        error: 'No hay una cuenta afiliada activa para enviar el reporte.'
      }
    }

    const url = new URL(
      `${API_CONFIG.baseUrl.replace(/\/+$/, '')}${API_CONFIG.endpoints.issueReports}`
    )
    const isLocalDevelopmentHost = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocalDevelopmentHost)) {
      return {
        success: false,
        error: 'La API de reportes debe usar HTTPS fuera del equipo local.'
      }
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs)

    try {
      const reportFields = {
        email: input.email,
        topic: TOPIC_BY_CATEGORY[input.category] ?? 'otro',
        subject: input.title,
        description: input.description,
        source: 'desktop'
      }
      const headers: Record<string, string> = {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`
      }
      let body: BodyInit

      if (input.image) {
        const formData = new FormData()
        for (const [key, value] of Object.entries(reportFields)) {
          formData.append(key, value)
        }
        formData.append(
          'image',
          new Blob([input.image.data], { type: input.image.mimeType }),
          'report-image'
        )
        body = formData
      } else {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(reportFields)
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body,
        signal: controller.signal
      })

      const payload = (await response
        .json()
        .catch(() => null)) as LaravelSupportTicketResponse | null

      if (response.status === 401) {
        this.onTokenRejected?.(token)
        return {
          success: false,
          error: 'La sesión afiliada expiró. Inicia sesión nuevamente para continuar.'
        }
      }

      if (response.status === 404) {
        return {
          success: false,
          error: 'El servicio de reportes aún no está disponible en el servidor.'
        }
      }

      if (!response.ok) {
        const validationError = payload?.errors ? Object.values(payload.errors)[0]?.[0] : undefined
        return {
          success: false,
          error:
            validationError ||
            (typeof payload?.message === 'string' && payload.message) ||
            `No se pudo enviar el reporte (HTTP ${response.status}).`
        }
      }

      const reference = typeof payload?.reference === 'string' ? payload.reference : null
      const message =
        (typeof payload?.message === 'string' && payload.message) ||
        'Tu reporte fue enviado correctamente.'

      return {
        success: true,
        message: reference ? `${message} Referencia: ${reference}.` : message
      }
    } catch (error: unknown) {
      if (error instanceof Error && error.name === 'AbortError') {
        return {
          success: false,
          error: 'Se agotó el tiempo de espera al enviar el reporte. Intenta nuevamente.'
        }
      }

      return {
        success: false,
        error:
          'No se pudo conectar con el servidor. Verifica tu conexión a internet e intenta nuevamente.'
      }
    } finally {
      clearTimeout(timeout)
    }
  }
}
