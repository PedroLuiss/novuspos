export type DesktopAppUpdateState =
  | { status: 'idle' }
  | { status: 'available'; version: string }
  | { status: 'downloading'; version: string; percent: number }
  | { status: 'downloaded'; version: string }
  | { status: 'installing'; version: string }
  | { status: 'error'; version?: string; message: string }

export interface DesktopAppUpdateApi {
  getState(): Promise<DesktopAppUpdateState>
  install(): Promise<void>
  onState(callback: (state: DesktopAppUpdateState) => void): () => void
}
