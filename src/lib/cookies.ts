const DEFAULT_MAX_AGE = 60 * 60 * 24 * 7 // 7 días

export function getCookie(name: string): string | undefined {
  const parts = `; ${document.cookie}`.split(`; ${name}=`)
  return parts.length === 2 ? parts[1].split(';')[0] : undefined
}

export function setCookie(
  name: string,
  value: string,
  maxAge: number = DEFAULT_MAX_AGE
): void {
  document.cookie = `${name}=${value}; path=/; max-age=${maxAge}`
}
