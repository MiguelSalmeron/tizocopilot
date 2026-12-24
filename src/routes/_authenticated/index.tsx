import { createFileRoute } from '@tanstack/react-router'
import { TriagePage } from '@/features/triage'

export const Route = createFileRoute('/_authenticated/')({
  component: TriagePage,
})
