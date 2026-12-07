export const ISSUE_REPORT_CATEGORIES = [
  'sales',
  'inventory',
  'cash',
  'customers',
  'reports',
  'settings',
  'other'
] as const

export type IssueReportCategory = (typeof ISSUE_REPORT_CATEGORIES)[number]

export const ISSUE_REPORT_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const ISSUE_REPORT_MAX_IMAGE_BYTES = 5 * 1024 * 1024

export interface IssueReportInput {
  title: string
  category: IssueReportCategory
  description: string
  image?: {
    mimeType: string
    data: ArrayBuffer
  }
}

export interface IssueReportResult {
  success: boolean
  message?: string
  error?: string
}

export interface IssueReportsApi {
  submit(input: IssueReportInput): Promise<IssueReportResult>
}
