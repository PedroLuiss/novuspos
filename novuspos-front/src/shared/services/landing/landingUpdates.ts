const CHANNEL_NAME = 'novuspos:landing-updates'
const PUBLISHED_MESSAGE = 'published'

let channel: BroadcastChannel | null = null

function getChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') return null
  if (!channel) channel = new BroadcastChannel(CHANNEL_NAME)
  return channel
}

export function notifyLandingPublished(): void {
  getChannel()?.postMessage(PUBLISHED_MESSAGE)
}

export function subscribeToLandingUpdates(onPublished: () => void): () => void {
  const updates = getChannel()
  if (!updates) return () => {}

  const handler = (event: MessageEvent<unknown>) => {
    if (event.data === PUBLISHED_MESSAGE) onPublished()
  }
  updates.addEventListener('message', handler)
  return () => updates.removeEventListener('message', handler)
}
