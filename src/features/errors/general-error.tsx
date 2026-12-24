import { ErrorScreen } from './error-screen'

export function GeneralError() {
  return (
    <ErrorScreen
      title='Algo salió mal'
      description='Ocurrió un error inesperado. Volvé a la bandeja y probá de nuevo; si se repite, avisá al equipo técnico.'
    />
  )
}
