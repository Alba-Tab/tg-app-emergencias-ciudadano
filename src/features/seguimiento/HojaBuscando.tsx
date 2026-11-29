import Feather from '@expo/vector-icons/Feather'
import { Button, Paragraph, Text, XStack, YStack, useTheme } from 'tamagui'

import { cronometro, horaCorta, segundosDesde } from '@/shared/formato/tiempo'

import { BarraDeProgreso } from './BarraDeProgreso'

type Props = {
  enviadaEn?: string
  origen?: string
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
export function HojaBuscando({ enviadaEn, origen, conectando, sinTiempoReal, ahora, onVerMapa }: Props) {
  const tema = useTheme()

  return (
    <YStack gap={14} p={16} rounded={16} borderWidth={1} borderColor="$borde" bg="$superficie">
      <XStack items="center" gap={12}>
        <YStack width={44} height={44} shrink={0} rounded={999} bg="$disponibleTinte" items="center" justify="center">
          <Feather name="check" size={22} color={tema.disponibleTexto?.val} />
        </YStack>
        <YStack flex={1} minW={0} gap={2}>
          <Text color="$texto" fontSize={18} lineHeight={24} fontWeight="600">
            {enviadaEn ? `Tu alerta salió · ${horaCorta(enviadaEn)}` : 'Tu alerta salió'}
          </Text>
          {origen ? (
            <Text color="$textoSecundario" fontSize={13} lineHeight={18}>
              {origen === 'MANUAL' ? 'Con el punto que marcaste en el mapa.' : 'Con tu ubicación del GPS.'}
            </Text>
          ) : null}
        </YStack>
        <Button
          height={44}
          px={12}
          rounded={12}
          borderWidth={1}
          borderColor="$borde"
          bg="$fondo"
          icon={<Feather name="map" size={18} color={tema.texto?.val} />}
          onPress={onVerMapa}
        >
          <Button.Text color="$texto" fontSize={15} fontWeight="600">
            Mapa
          </Button.Text>
        </Button>
      </XStack>

      <BarraDeProgreso vista={{ tipo: 'buscando' }} />

      {/* PB-06 CA-01: el tiempo transcurrido desde la emisión, aumentando. */}
      <XStack items="center" gap={8} aria-live="polite">
        <YStack width={8} height={8} rounded={999} bg="$enAtencion" />
        <Text color="$enAtencionTexto" fontSize={15} fontWeight="600">
          {conectando ? 'Conectando…' : 'Buscando unidad'}
        </Text>
        {enviadaEn ? (
          <Text color="$enAtencionTexto" fontFamily="$mono" fontSize={15}>
            {`· ${cronometro(segundosDesde(enviadaEn, ahora))}`}
          </Text>
        ) : null}
      </XStack>

      {sinTiempoReal ? (
        <Paragraph color="$enAtencionTexto" fontSize={14} lineHeight={20}>
          No pudimos conectar con el seguimiento en tiempo real. Revisa tu conexión.
        </Paragraph>
      ) : null}
    </YStack>
  )
}
