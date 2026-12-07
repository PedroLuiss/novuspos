import { useState, type ChangeEvent, type JSX } from 'react'
import { ISSUE_REPORT_IMAGE_MIME_TYPES, ISSUE_REPORT_MAX_IMAGE_BYTES } from '@shared/contracts'

interface Props {
  image: File | null
  disabled: boolean
  onImageChange: (image: File | null) => void
  onError: (message: string | null) => void
}

export function IssueReportAttachmentField({
  image,
  disabled,
  onImageChange,
  onError
}: Props): JSX.Element {
  const [inputKey, setInputKey] = useState(0)

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const selected = event.currentTarget.files?.[0]
    if (!selected) {
      onImageChange(null)
      onError(null)
      return
    }

    if (
      !ISSUE_REPORT_IMAGE_MIME_TYPES.some((mimeType) => mimeType === selected.type) ||
      selected.size === 0 ||
      selected.size > ISSUE_REPORT_MAX_IMAGE_BYTES
    ) {
      onError('Elige una imagen JPEG, PNG o WebP de hasta 5 MB.')
      event.currentTarget.value = ''
      onImageChange(null)
      return
    }

    onError(null)
    onImageChange(selected)
  }

  const removeImage = (): void => {
    onImageChange(null)
    setInputKey((key) => key + 1)
  }

  return (
    <div>
      <label
        htmlFor="issue-report-image"
        className="mb-1.5 block text-xs font-semibold text-[#1B1B1B]"
      >
        Imagen (opcional)
      </label>
      <input
        key={inputKey}
        id="issue-report-image"
        type="file"
        accept={ISSUE_REPORT_IMAGE_MIME_TYPES.join(',')}
        disabled={disabled}
        onChange={handleChange}
        className="w-full rounded border border-[#D1D1D1] bg-white px-3 py-2 text-xs file:mr-3 file:rounded file:border-0 file:bg-[#F0F6FC] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#0067C0]"
      />
      <p className="mt-1 text-[10px] text-[#717783]">JPEG, PNG o WebP; máximo 5 MB.</p>
      {image && (
        <div className="mt-2 flex items-center gap-3 rounded border border-[#E5E5E5] bg-[#F9F9F9] p-2">
          <span className="min-w-0 flex-1 truncate text-xs text-[#5C5C5C]">{image.name}</span>
          <button
            type="button"
            onClick={removeImage}
            disabled={disabled}
            className="text-xs font-semibold text-[#0067C0] hover:underline"
          >
            Quitar
          </button>
        </div>
      )}
    </div>
  )
}
