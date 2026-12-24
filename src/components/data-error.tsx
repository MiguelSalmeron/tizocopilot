import { AlertCircle } from 'lucide-react'
import { describeError } from '@/lib/errors'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

export function DataError({
  error,
  onRetry,
}: {
  error: unknown
  onRetry: () => void
}) {
  return (
    <Alert variant='destructive'>
      <AlertCircle />
      <AlertTitle>No se pudieron cargar los datos</AlertTitle>
      <AlertDescription>
        <p>{describeError(error)}</p>
        <Button variant='outline' size='sm' className='mt-2' onClick={onRetry}>
          Reintentar
        </Button>
      </AlertDescription>
    </Alert>
  )
}
