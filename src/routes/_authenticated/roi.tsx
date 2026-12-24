import { createFileRoute } from '@tanstack/react-router'
import { RoiPage } from '@/features/roi'

export const Route = createFileRoute('/_authenticated/roi')({
  component: RoiPage,
})
