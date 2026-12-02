/** Mantiene el flujo de compra tras iniciar sesión o crear una cuenta. */
export function getPostAuthRedirectPath(): string {
  const params = new URLSearchParams(window.location.search)
  if (params.get('next') !== 'subscription') return '/panel'

  const planId = params.get('plan')
  return planId
    ? `/panel/suscripcion?plan=${encodeURIComponent(planId)}`
    : '/panel/suscripcion'
}
