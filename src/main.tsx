import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { CurrencyProvider } from './context/currency-provider'
import { ThemeProvider } from './context/theme-provider'
// Rutas generadas
import { routeTree } from './routeTree.gen'
// Estilos
import './styles/index.css'

// Lecturas contenidas para no saturar Supabase: los datos valen 30 s, se
// conservan 5 min en memoria y volver a la pestaña no dispara consultas.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 300_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <CurrencyProvider>
            <RouterProvider router={router} />
          </CurrencyProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </StrictMode>
  )
}
