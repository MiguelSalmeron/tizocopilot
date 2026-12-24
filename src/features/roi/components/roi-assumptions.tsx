export function RoiAssumptions() {
  return (
    <section className='border-t pt-5'>
      <h2 className='mb-3 text-sm font-semibold'>Cómo se calcula</h2>
      <ul className='grid gap-x-10 gap-y-2 text-sm leading-relaxed text-muted-foreground @3xl/content:grid-cols-2'>
        <li>
          El valor pasa a protegido solo cuando la orden se confirma como
          entregada, y se le resta la compensación que se haya dado.
        </li>
        <li>
          La tasa de rescate compara las órdenes entregadas con las canceladas.
          Las que siguen en verificación no cuentan.
        </li>
        <li>
          Los minutos ahorrados salen de restar el tiempo real al baseline
          manual de cada categoría.
        </li>
        <li>
          Las incidencias resueltas antes de la verificación en dos estados no
          entran en el embudo.
        </li>
        <li>
          NIO y GTQ nunca se suman entre sí. El total regional existe solo como
          equivalente en USD, con las tasas vigentes o, si no hay conexión, con
          las tasas referenciales.
        </li>
        <li>
          Todas las cifras se calculan en SQL y esta pantalla solo las lee. Los
          datos son ficticios, de demostración.
        </li>
      </ul>
    </section>
  )
}
