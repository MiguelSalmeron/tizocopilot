import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { getCookie, setCookie } from '@/lib/cookies'

type Theme = 'light' | 'dark'

const THEME_COOKIE_NAME = 'tizo-tema'
const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 // 1 año
const CANVAS_COLOR: Record<Theme, string> = {
  light: '#F8FAFC',
  dark: '#0A0A0D',
}

type ThemeContextValue = {
  theme: Theme
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

/** El modo claro es la identidad base de tizo; el oscuro se elige a mano. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() =>
    getCookie(THEME_COOKIE_NAME) === 'dark' ? 'dark' : 'light'
  )

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', CANVAS_COLOR[theme])
  }, [theme])

  const toggleTheme = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setCookie(THEME_COOKIE_NAME, next, THEME_COOKIE_MAX_AGE)
    setTheme(next)
  }, [theme])

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme])

  return <ThemeContext value={value}>{children}</ThemeContext>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const context = useContext(ThemeContext)

  if (!context) throw new Error('useTheme debe usarse dentro de ThemeProvider')

  return context
}
