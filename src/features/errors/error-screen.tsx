import { Link, useRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Wordmark } from '@/components/brand'

export function ErrorScreen({
  title,
  description,
}: {
  title: string
  description: string
}) {
  const { history } = useRouter()

  return (
    <main className='flex min-h-svh flex-col items-start justify-center gap-6 px-6 sm:mx-auto sm:max-w-md'>
      <Wordmark className='h-9' />
      <div className='space-y-2'>
        <h1 className='text-2xl font-bold tracking-tight'>{title}</h1>
        <p className='text-sm leading-relaxed text-muted-foreground'>
          {description}
        </p>
      </div>
      <div className='flex gap-3'>
        <Button asChild>
          <Link to='/'>Ir a la bandeja</Link>
        </Button>
        <Button variant='outline' onClick={() => history.back()}>
          Volver
        </Button>
      </div>
    </main>
  )
}
