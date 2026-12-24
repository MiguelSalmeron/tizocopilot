import { ErrorScreen } from './error-screen'

export function NotFoundError() {
  return (
    <ErrorScreen
      title='Esta página no existe'
      description='La dirección no corresponde a ninguna vista de tizo Ops Copilot o fue movida.'
    />
  )
}
