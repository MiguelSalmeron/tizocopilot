const NETWORK_ERROR = /failed to fetch|networkerror|load failed|fetch failed/i

/** Los navegadores reportan los cortes de red en inglés; acá se traducen. */
export function describeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '')

  if (NETWORK_ERROR.test(message)) {
    return 'No hubo conexión con el servicio. Revisá tu red y volvé a intentar.'
  }

  return message || 'Error desconocido'
}
