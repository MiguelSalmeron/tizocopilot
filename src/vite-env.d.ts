/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
  readonly VITE_N8N_TRIAGE_WEBHOOK: string
  readonly VITE_N8N_RESOLVE_WEBHOOK: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
