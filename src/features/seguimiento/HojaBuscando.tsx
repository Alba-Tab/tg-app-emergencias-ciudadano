import Feather from '@expo/vector-icons/Feather'
import { Button, Paragraph, Text, XStack, YStack, useTheme } from 'tamagui'

import { cronometro, horaCorta, segundosDesde } from '@/shared/formato/tiempo'

import { BarraDeProgreso } from './BarraDeProgreso'

type Props = {
  enviadaEn?: string
  /** Todavía no llegó el primer dato del seguimiento: no se afirma que se esté buscando unidad. */
  conectando: boolean
  sinTiempoReal: boolean
  ahora: number
  onVerMapa: () => void
}

/**
 * El incidente sigue sin unidades, o todavía no se sabe. Manda la confirmación de que la alerta salió; el cronómetro
 * de PB-06 CA-01 sigue corriendo debajo, en chico, porque el tiempo que pasa no es una buena noticia que destacar.
 */
export function HojaBuscando({ enviadaEn, conectando, sinTiempoReal, ahora, onVerMapa }: Props) {
  const tema = useTheme()

  return (
    <YStack gap={14} p={16} rounded={20} borderWidth={1} borderColor="$borde" bg="$superficie">
      <XStack items="center" gap={12}>
        <YStack width={40} height={40} shrink={0} rounded={999} bg="$disponibleTinte" items="center" justify="center">
          <Feather name="check" size={20} color={tema.disponibleTexto?.val} />
        </YStack>
        <YStack flex={1} minW={0} gap={2}>
          <Text color="$texto" fontSize={19} lineHeight={24} fontWeight="600">
            {enviadaEn ? `Tu alerta salió · ${horaCorta(enviadaEn)}` : 'Tu alerta salió'}
          </Text>
          {/* PB-06 CA-01: el tiempo transcurrido desde la emisión, aumentando. */}
          <Text color="$enAtencionTexto" fontSize={15} fontWeight="600" aria-live="polite">
            {conectando
              ? 'Conectando…'
              : enviadaEn
                ? `Buscando unidad · ${cronometro(segundosDesde(enviadaEn, ahora))}`
                : 'Buscando unidad'}
          </Text>
        </YStack>
        <Button
          width={48}
          height={48}
          p={0}
          rounded={12}
          borderWidth={1}
          borderColor="$borde"
          bg="$superficie"
          aria-label="Ver mapa"
          onPress={onVerMapa}
        >
          <Feather name="map" size={20} color={tema.texto?.val} />
        </Button>
      </XStack>

      <BarraDeProgreso vista={{ tipo: 'buscando' }} />

      {sinTiempoReal ? (
        <Paragraph color="$enAtencionTexto" fontSize={14} lineHeight={20}>
          No pudimos conectar con el seguimiento en tiempo real. Revisa tu conexión.
        </Paragraph>
      ) : null}
    </YStack>
  )
}
