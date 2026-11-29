import Feather from '@expo/vector-icons/Feather'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, H1, Paragraph, YStack, useTheme } from 'tamagui'

import { BotonPrincipal } from '@/shared/ui/BotonPrincipal'

import type { EstadoIncidente } from './api'
import { volverAlInicio } from './navegacion'

/**
 * Todos los estados finales se dan como "Servicio concluido", con una línea neutra que dice cómo terminó. CANCELADO y
 * cualquier otro estado final llevan la línea genérica, sin atribuirle el cierre a nadie.
 */
const DETALLES: Partial<Record<EstadoIncidente, string>> = {
  ATENDIDO: 'La unidad atendió la emergencia.',
  FALSA_ALARMA: 'La unidad fue al lugar y no encontró a nadie.',
  ATENDIDO_EXTERNAMENTE: 'Ya lo habían llevado por otro medio.',
}

/** PB-06 R4 y CA-07: el incidente llegó a un estado final y el seguimiento terminó. */
export function HojaConcluida({ estado }: { estado: EstadoIncidente }) {
  const atendido = estado === 'ATENDIDO'

  return (
    <CierreDelCaso
      icono={atendido ? 'check' : 'flag'}
      positivo={atendido}
      titulo="Servicio concluido"
      detalle={DETALLES[estado] ?? 'El caso se cerró.'}
      // Cerrar por falsa alarma no es un reproche a quien pidió ayuda: avisar estuvo bien.
      nota={
        estado === 'FALSA_ALARMA'
          ? 'Hiciste bien en avisar. Dejamos de seguir la ubicación de las unidades.'
          : 'Dejamos de seguir la ubicación de las unidades.'
      }
    />
  )
}

type PropsCierre = {
  icono: 'check' | 'flag'
  positivo: boolean
  titulo: string
  detalle: string
  nota: string
}

/** Fin del caso para este teléfono: el mensaje al centro y una sola salida, volver al inicio. */
export function CierreDelCaso({ icono, positivo, titulo, detalle, nota }: PropsCierre) {
  const tema = useTheme()
  const margenes = useSafeAreaInsets()

  return (
    <YStack flex={1}>
      <YStack flex={1} items="center" justify="center" gap={16} px={32}>
        <YStack
          width={88}
          height={88}
          rounded={999}
          bg={positivo ? '$disponibleTinte' : '$fueraServicioTinte'}
          items="center"
          justify="center"
        >
          <Feather
            name={icono}
            size={44}
            color={positivo ? tema.disponibleTexto?.val : tema.fueraServicioTexto?.val}
          />
        </YStack>
        <H1 color="$texto" fontSize={28} lineHeight={34} fontWeight="600" text="center">
          {titulo}
        </H1>
        <Paragraph color="$texto" fontSize={17} lineHeight={25} fontWeight="500" text="center">
          {detalle}
        </Paragraph>
        <Paragraph color="$textoSecundario" fontSize={15} lineHeight={22} text="center">
          {nota}
        </Paragraph>
      </YStack>
      <YStack px={20} pb={margenes.bottom + 20}>
        <BotonPrincipal onPress={volverAlInicio}>
          <Button.Text color="$primarioTexto" fontSize={18} fontWeight="600">
            Volver al inicio
          </Button.Text>
        </BotonPrincipal>
      </YStack>
    </YStack>
  )
}
