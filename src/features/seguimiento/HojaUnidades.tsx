import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { H1, Text, XStack, YStack } from 'tamagui'

import { haceCuanto, segundosDesde } from '@/shared/formato/tiempo'

import type { EstadoAtencion, UnidadSeguimiento } from './api'
import { TarjetaUnidad } from './TarjetaUnidad'
import { posicionDesactualizada } from './vista'

type Props = {
  unidades: UnidadSeguimiento[]
  etapa: EstadoAtencion
  ahora: number
}

/** PB-06 CA-02 a CA-04: todas las unidades que acuden, con su estado y qué tan reciente es su posición. */
export function HojaUnidades({ unidades, etapa, ahora }: Props) {
  if (etapa !== 'EN_CAMINO') {
    return <AvisoDeEtapa etapa={etapa} unidades={unidades} />
  }

  // C4: con una sola unidad y su posición al día basta la placa junto al título. Con varias, o si una dejó de
  // reportar, va una tarjeta por unidad (CS1), que es donde se avisa la posición vieja.
  const unica = unidades.length === 1 ? unidades[0] : null
  const enPosicion = unica?.posicion?.en
  const compacta = unica !== null && enPosicion !== undefined && !posicionDesactualizada(enPosicion, ahora)

  return (
    <YStack gap={14}>
      <XStack items="flex-end" gap={12}>
        <YStack flex={1} minW={0} gap={4}>
          <H1 color="$texto" fontSize={26} lineHeight={32} fontWeight="600">
            La ayuda está en camino
          </H1>
          <Text color="$textoSecundario" fontSize={16}>
            {unidades.length === 1 ? '1 unidad acude a tu alerta' : `${unidades.length} unidades acuden a tu alerta`}
          </Text>
        </YStack>
        {compacta && unica && enPosicion ? (
          <YStack items="flex-end" gap={6} pb={2}>
            <Text px={12} py={6} rounded={10} bg="$texto" color="$fondo" fontFamily="$mono" fontSize={16} fontWeight="600" overflow="hidden">
              {unica.placa}
            </Text>
            <XStack items="center" gap={6}>
              <YStack width={7} height={7} rounded={999} bg="$disponible" />
              <Text color="$disponibleTexto" fontSize={14} fontWeight="600">
                {`Posición ${haceCuanto(segundosDesde(enPosicion, ahora))}`}
              </Text>
            </XStack>
          </YStack>
        ) : null}
      </XStack>
      {compacta ? null : (
        <YStack gap={10}>
          {unidades.map((unidad) => (
            <TarjetaUnidad key={unidad.ambulanciaId} unidad={unidad} ahora={ahora} />
          ))}
        </YStack>
      )}
    </YStack>
  )
}

/** Desde que una unidad llegó, lo que importa es la etapa: un aviso grande en vez de la lista de unidades. */
function AvisoDeEtapa({ etapa, unidades }: { etapa: EstadoAtencion; unidades: UnidadSeguimiento[] }) {
  const placa = unidades.find((unidad) => unidad.estado === etapa)?.placa ?? unidades[0]?.placa ?? ''
  const llego = etapa === 'EN_EL_LUGAR'
  const { titulo, detalle } = llego
    ? { titulo: 'La ambulancia llegó', detalle: `${placa} está en tu ubicación.` }
    : etapa === 'PACIENTE_RECOGIDO'
      ? { titulo: 'Van camino al destino', detalle: `${placa} lleva al paciente.` }
      : { titulo: 'Llegaron al destino', detalle: 'Están entregando al paciente.' }

  return (
    // C5 y C5b: la etapa en un bloque de color lleno, que se lee de lejos.
    <XStack items="center" gap={16} p={20} rounded={20} bg={llego ? '$disponible' : '$enAtencion'} aria-live="polite">
      <YStack
        width={56}
        height={56}
        shrink={0}
        rounded={16}
        bg="rgba(255,255,255,0.2)"
        items="center"
        justify="center"
      >
        <MaterialCommunityIcons name="ambulance" size={30} color="#FFFFFF" />
      </YStack>
      <YStack flex={1} minW={0} gap={2}>
        <H1 color="#FFFFFF" fontSize={26} lineHeight={31} fontWeight="600">
          {titulo}
        </H1>
        <Text color="#FFFFFF" fontSize={15} lineHeight={21}>
          {detalle}
        </Text>
      </YStack>
    </XStack>
  )
}
