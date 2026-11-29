import { CierreDelCaso } from './HojaConcluida'

/** El ciudadano retiró su pedido: el caso terminó para este teléfono, aunque el incidente siga abierto por otros. */
export function HojaPedidoRetirado() {
  return (
    <CierreDelCaso
      icono="flag"
      positivo={false}
      titulo="Retiraste tu pedido"
      detalle="Si vuelves a necesitar ayuda, pídela desde el inicio."
      nota="Dejamos de seguir la ubicación de las unidades."
    />
  )
}
