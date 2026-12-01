import type { IssueReportInput, IssueReportResult } from '@shared/contracts'

/** Reporte listo para enviar: incluye el correo del comercio afiliado. */
export interface IssueReportSubmission extends IssueReportInput {
  email: string
}

export interface IssueReportPort {
  submit(token: string, input: IssueReportSubmission): Promise<IssueReportResult>
}
