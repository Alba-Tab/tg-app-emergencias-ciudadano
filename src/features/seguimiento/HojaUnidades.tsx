import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { H1, Text, XStack, YStack, useTheme } from 'tamagui'

import type { EstadoAtencion, UnidadSeguimiento } from './api'
import { TarjetaUnidad } from './TarjetaUnidad'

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

  return (
    <YStack gap={14}>
      <YStack gap={4}>
        <H1 color="$texto" fontSize={24} lineHeight={30} fontWeight="600">
          La ayuda está en camino
        </H1>
        <Text color="$textoSecundario" fontSize={15}>
          {unidades.length === 1 ? '1 unidad acude a tu alerta' : `${unidades.length} unidades acuden a tu alerta`}
        </Text>
      </YStack>
      <YStack gap={10}>
        {unidades.map((unidad) => (
          <TarjetaUnidad key={unidad.ambulanciaId} unidad={unidad} ahora={ahora} />
        ))}
      </YStack>
    </YStack>
  )
}

/** Desde que una unidad llegó, lo que importa es la etapa: un aviso grande en vez de la lista de unidades. */
function AvisoDeEtapa({ etapa, unidades }: { etapa: EstadoAtencion; unidades: UnidadSeguimiento[] }) {
  const tema = useTheme()
  const placa = unidades.find((unidad) => unidad.estado === etapa)?.placa ?? unidades[0]?.placa ?? ''
  const llego = etapa === 'EN_EL_LUGAR'
  const { titulo, detalle } = llego
    ? { titulo: 'La ambulancia llegó', detalle: `${placa} está en tu ubicación.` }
    : etapa === 'PACIENTE_RECOGIDO'
      ? { titulo: 'Van camino al destino', detalle: `${placa} lleva al paciente.` }
      : { titulo: 'Llegaron al destino', detalle: 'Están entregando al paciente.' }

  return (
    <XStack
      items="center"
      gap={16}
      p={20}
      rounded={20}
      borderWidth={2}
      borderColor={llego ? '$disponible' : '$enAtencion'}
      bg={llego ? '$disponibleTinte' : '$enAtencionTinte'}
      aria-live="polite"
    >
      <YStack
        width={56}
        height={56}
        shrink={0}
        rounded={16}
        bg={llego ? '$disponible' : '$enAtencion'}
        items="center"
        justify="center"
      >
        <MaterialCommunityIcons name="ambulance" size={30} color={tema.primarioTexto?.val} />
      </YStack>
      <YStack flex={1} minW={0} gap={2}>
        <H1 color={llego ? '$disponibleTexto' : '$enAtencionTexto'} fontSize={24} lineHeight={30} fontWeight="600">
          {titulo}
        </H1>
        <Text color="$texto" fontSize={15} lineHeight={21}>
          {detalle}
        </Text>
      </YStack>
    </XStack>
  )
}
