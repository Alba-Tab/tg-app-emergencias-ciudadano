import Feather from '@expo/vector-icons/Feather'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { ReactNode } from 'react'
import { Button, H1, Paragraph, XStack, YStack, useTheme } from 'tamagui'

import { BotonPrincipal } from '@/shared/ui/BotonPrincipal'

import type { EstadoIncidente } from './api'
import { DIAS_DE_RETENCION } from './NotaUsoDeDatos'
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
  const tema = useTheme()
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
      // C6: el caso terminó bien o mal, pero terminó: salida oscura y lo que pasa con lo que mandó.
      oscuro
      alPie={
        <XStack items="center" gap={10} p={14} rounded={14} borderWidth={1} borderColor="$borde" bg="$superficie">
          <Feather name="lock" size={16} color={tema.textoSecundario?.val} />
          <Paragraph flex={1} color="$textoSecundario" fontSize={14} lineHeight={20}>
            {`Tus audios y fotos se guardan ${DIAS_DE_RETENCION} días y después se borran.`}
          </Paragraph>
        </XStack>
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
  /** Botón oscuro en vez del rojo: el rojo queda para pedir ayuda (C6). */
  oscuro?: boolean
  /** Algo más debajo del mensaje, como la nota de qué se guarda. */
  alPie?: ReactNode
}

/** Fin del caso para este teléfono: el mensaje al centro y una sola salida, volver al inicio. */
export function CierreDelCaso({ icono, positivo, titulo, detalle, nota, oscuro = false, alPie }: PropsCierre) {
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
        {alPie ? <YStack self="stretch" mt={8}>{alPie}</YStack> : null}
      </YStack>
      <YStack px={20} pb={margenes.bottom + 20}>
        {oscuro ? (
          <Button height={56} rounded={14} borderWidth={0} bg="$texto" pressStyle={{ bg: '$textoSecundario' }} onPress={volverAlInicio}>
            <Button.Text color="$fondo" fontSize={18} fontWeight="600">
              Volver al inicio
            </Button.Text>
          </Button>
        ) : (
          <BotonPrincipal onPress={volverAlInicio}>
            <Button.Text color="$primarioTexto" fontSize={18} fontWeight="600">
              Volver al inicio
            </Button.Text>
          </BotonPrincipal>
        )}
      </YStack>
    </YStack>
  )
}
