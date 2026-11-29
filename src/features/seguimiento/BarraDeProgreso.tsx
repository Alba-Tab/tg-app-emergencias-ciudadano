import { Text, XStack, YStack } from 'tamagui'

import type { VistaSeguimiento } from './vista'

const PASOS = ['Enviada', 'En camino', 'En el lugar', 'Concluido'] as const

/** Cuántos pasos ya se cumplieron y cuál está en marcha (`null` si ninguno). */
function avance(vista: VistaSeguimiento): { hechos: number; enMarcha: number | null } {
  if (vista.tipo === 'concluido' || vista.tipo === 'retirado') {
    return { hechos: 4, enMarcha: null }
  }
  if (vista.tipo === 'buscando') {
    return { hechos: 1, enMarcha: 1 }
  }
  return vista.etapa === 'EN_CAMINO' ? { hechos: 1, enMarcha: 1 } : { hechos: 3, enMarcha: null }
}

/** Dónde va el caso, siempre a la vista: Enviada → En camino → En el lugar → Concluido. */
export function BarraDeProgreso({ vista }: { vista: VistaSeguimiento }) {
  const { hechos, enMarcha } = avance(vista)

  return (
    <XStack gap={6} role="list" aria-label="Progreso de tu pedido">
      {PASOS.map((paso, indice) => {
        const hecho = indice < hechos
        const actual = indice === enMarcha
        return (
          <YStack key={paso} flex={1} gap={6} role="listitem" aria-current={actual ? 'step' : undefined}>
            <YStack height={6} rounded={999} bg={hecho ? '$disponible' : actual ? '$enAtencion' : '$borde'} />
            <Text
              color={hecho ? '$disponibleTexto' : actual ? '$enAtencionTexto' : '$textoSecundario'}
              fontSize={12}
              fontWeight={hecho || actual ? '600' : '400'}
            >
              {/* Mientras nadie tomó el caso, el segundo paso es la búsqueda, no el viaje. */}
              {indice === 1 && vista.tipo === 'buscando' ? 'Buscando' : paso}
            </Text>
          </YStack>
        )
      })}
    </XStack>
  )
}
