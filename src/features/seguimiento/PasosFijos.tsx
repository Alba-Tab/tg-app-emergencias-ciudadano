import Feather from '@expo/vector-icons/Feather'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { onlineManager, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ComponentProps } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, H1, Input, Paragraph, Spinner, Text, XStack, YStack, useTheme } from 'tamagui'

import { completarDetallesMutation } from '@/features/alerta/queries'
import { tiposDeSucesoQuery } from '@/features/formulario/queries'
import { ErrorApi } from '@/shared/api/cliente'
import { horaCorta } from '@/shared/formato/tiempo'
import { BotonPrincipal } from '@/shared/ui/BotonPrincipal'

import {
  detallesDeRespuestas,
  hayRespuestas,
  LARGO_MAXIMO_OTRO,
  OPCIONES_AFECTADOS,
  PARA_QUIEN,
  TIPO_OTRO,
  TIPOS_DE_EMERGENCIA,
  type IdTipoEmergencia,
  type Respuestas,
} from './preguntas'
import { recordarPasosFijos } from './queries'

type NombreIcono = ComponentProps<typeof MaterialCommunityIcons>['name']

const ICONOS_TIPO: Record<IdTipoEmergencia, NombreIcono> = {
  ACCIDENTE_TRANSITO: 'car',
  CAIDA: 'arrow-down-bold-outline',
  DOLOR_PECHO: 'heart-pulse',
  DIFICULTAD_RESPIRAR: 'lungs',
  DESMAYO: 'sleep',
  SANGRADO_HERIDA: 'water-outline',
  OTRO: 'dots-horizontal',
}

/** Los tipos del protocolo los nombra la central: el icono sale de palabras de su nombre, y si no calza, uno genérico. */
const ICONOS_POR_PALABRA: [RegExp, NombreIcono][] = [
  [/accidente|tr[aá]nsito|choque/i, 'car'],
  [/ca[ií]da/i, 'arrow-down-bold-outline'],
  [/pecho|coraz[oó]n|card/i, 'heart-pulse'],
  [/respir|ahog/i, 'lungs'],
  [/desmay|inconsciente/i, 'sleep'],
  [/sangr|herida|corte/i, 'water-outline'],
  [/quemad|fuego|incendio/i, 'fire'],
  [/parto|embaraz/i, 'baby-carriage'],
  [/convuls/i, 'head-flash-outline'],
]

function iconoDeTipo(nombre: string): NombreIcono {
  return ICONOS_POR_PALABRA.find(([patron]) => patron.test(nombre))?.[1] ?? 'alert-circle-outline'
}

const TOTAL_PASOS = 3

type Props = {
  alertaId: number
  enviadaEn?: string
  /** Cómo va el caso, en minúscula: "buscando unidad", "unidad en camino". */
  estadoDelCaso: string
  /** Lo ya contestado si la app se cerró a mitad: se sigue desde la primera pregunta sin respuesta. */
  inicial: Respuestas
  onTerminar: () => void
  onVerMapa: () => void
  onRetirar: (() => void) | null
}

/**
 * PB-02 R3: para quién, qué pasó y cuántas personas, una pregunta por pantalla. La alerta ya salió: esto agrega los
 * datos que la central necesita para decidir, así que las tres se contestan y no se puede volver atrás. Cada respuesta
 * va a `POST /alertas/{alertaId}/detalles` al pasar a la siguiente.
 */
export function PasosFijos({ alertaId, enviadaEn, estadoDelCaso, inicial, onTerminar, onVerMapa, onRetirar }: Props) {
  const margenes = useSafeAreaInsets()
  const tema = useTheme()
  const queryClient = useQueryClient()
  const completar = useMutation(completarDetallesMutation(queryClient))
  // Si la central publicó su protocolo, "qué pasó" se elige entre sus tipos de suceso. Si no, queda la lista de siempre.
  const tiposDelProtocolo = useQuery(tiposDeSucesoQuery()).data ?? []
  const [paso, setPaso] = useState(() => primeraSinResponder(inicial))
  const [respuestas, setRespuestas] = useState<Respuestas>(inicial)

  function cambiar(parcial: Partial<Respuestas>) {
    setRespuestas((antes) => ({ ...antes, ...parcial }))
  }

  /**
   * Cada respuesta sale al servidor al pasar a la siguiente y ya no se cambia: el incidente se queda con el primer
   * tipo de suceso que recibe y los afectados solo suben. Si la app se cierra a mitad, lo enviado no se pierde.
   */
  function siguiente() {
    const ultima = paso === TOTAL_PASOS - 1
    const avanzar = () => {
      recordarPasosFijos(queryClient, alertaId, respuestas, ultima).catch(() => {})
      if (ultima) {
        onTerminar()
      } else {
        setPaso(paso + 1)
      }
    }
    const detalles = detallesDeRespuestas(
      respuestas,
      tiposDelProtocolo.find((tipo) => tipo.codigo === respuestas.tipoSuceso)?.nombre ?? null,
    )
    if (!hayRespuestas(detalles)) {
      avanzar()
      return
    }
    // Sin señal el envío queda en cola y sale solo al volver: no se deja a la persona trabada en la pregunta.
    if (!onlineManager.isOnline()) {
      completar.mutate({ alertaId, detalles })
      avanzar()
      return
    }
    completar.mutate(
      { alertaId, detalles },
      {
        onSuccess: avanzar,
        // 409: una unidad ya llegó o el caso cerró. Los datos ya no hacen falta y la espera sigue igual.
        onError: (error) => {
          if (error instanceof ErrorApi && error.status === 409) {
            recordarPasosFijos(queryClient, alertaId, respuestas, true).catch(() => {})
            onTerminar()
          }
        },
      },
    )
  }

  const enviando = completar.isPending
  // Son esenciales para el caso: no hay "Omitir" y no se avanza sin contestar.
  const respondida = estaRespondida(respuestas, paso)

  return (
    <YStack flex={1} bg="$fondo" pt={margenes.top}>
      <XStack items="center" gap={12} px={20} pt={12} pb={10}>
        <Text flex={1} color="$textoSecundario" fontSize={16} fontWeight="600" lineHeight={44}>
          {`Pregunta ${paso + 1} de ${TOTAL_PASOS}`}
        </Text>
      </XStack>
      <XStack gap={4} px={20} aria-hidden>
        {Array.from({ length: TOTAL_PASOS }, (_, indice) => (
          <YStack key={indice} flex={1} height={4} rounded={999} bg={indice <= paso ? '$primario' : '$borde'} />
        ))}
      </XStack>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, gap: 20 }}>
        <XStack items="center" gap={12} px={14} py={10} rounded={14} borderWidth={1} borderColor="$borde" bg="$superficie">
          <YStack width={36} height={36} rounded={999} bg="$disponibleTinte" items="center" justify="center">
            <Feather name="check" size={20} color={tema.disponible?.val} />
          </YStack>
          <YStack flex={1} minW={0}>
            <Text color="$texto" fontSize={15} fontWeight="600">
              {enviadaEn ? `Tu alerta ya salió · ${horaCorta(enviadaEn)}` : 'Tu alerta ya salió'}
            </Text>
            <Text color="$enAtencionTexto" fontSize={14} fontWeight="600">
              {estadoDelCaso}
            </Text>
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
              Ver mapa
            </Button.Text>
          </Button>
        </XStack>

        {paso === 0 ? (
          <Pregunta titulo="¿Para quién es la ayuda?">
            <YStack gap={10} role="radiogroup" aria-label="Para quién es la ayuda">
              {PARA_QUIEN.map((opcion) => (
                <Mosaico
                  key={opcion.id}
                  texto={opcion.texto}
                  icono={opcion.id === 'PARA_MI' ? 'account' : 'account-multiple'}
                  ancho
                  elegido={respuestas.paraQuien === opcion.id}
                  onPress={() => cambiar({ paraQuien: opcion.id })}
                />
              ))}
            </YStack>
          </Pregunta>
        ) : paso === 1 ? (
          <Pregunta titulo="¿Qué pasó?" detalle="Elige lo más parecido.">
            {tiposDelProtocolo.length > 0 ? (
              <XStack flexWrap="wrap" gap={10} role="radiogroup" aria-label="Qué pasó">
                {tiposDelProtocolo.map((tipo) => (
                  <Mosaico
                    key={tipo.codigo}
                    texto={tipo.nombre}
                    icono={iconoDeTipo(tipo.nombre)}
                    elegido={respuestas.tipoSuceso === tipo.codigo}
                    onPress={() => cambiar({ tipoSuceso: tipo.codigo })}
                  />
                ))}
              </XStack>
            ) : (
              <YStack gap={10}>
                <XStack flexWrap="wrap" gap={10} role="radiogroup" aria-label="Qué pasó">
                  {TIPOS_DE_EMERGENCIA.map((opcion) => (
                    <Mosaico
                      key={opcion.id}
                      texto={opcion.texto}
                      icono={ICONOS_TIPO[opcion.id]}
                      ancho={opcion.id === TIPO_OTRO}
                      elegido={respuestas.tipo === opcion.id}
                      onPress={() => cambiar({ tipo: opcion.id })}
                    />
                  ))}
                </XStack>
                {respuestas.tipo === TIPO_OTRO ? (
                  <Input
                    value={respuestas.otro}
                    onChangeText={(otro) => cambiar({ otro })}
                    placeholder="Cuéntalo en pocas palabras"
                    placeholderTextColor="$textoTenue"
                    maxLength={LARGO_MAXIMO_OTRO}
                    height={52}
                    rounded={12}
                    fontSize={16}
                    bg="$superficie"
                    borderColor="$bordeFuerte"
                    returnKeyType="done"
                    aria-label="Qué pasó, en pocas palabras"
                  />
                ) : null}
              </YStack>
            )}
          </Pregunta>
        ) : (
          <Pregunta titulo="¿Cuántas personas necesitan ayuda?">
            <XStack flexWrap="wrap" gap={10} role="radiogroup" aria-label="Cuántas personas necesitan ayuda">
              {OPCIONES_AFECTADOS.map((opcion) => (
                <Mosaico
                  key={opcion.valor}
                  texto={opcion.texto}
                  etiqueta={opcion.etiqueta}
                  icono={opcion.valor === 1 ? 'account' : 'account-multiple'}
                  elegido={respuestas.afectados === opcion.valor}
                  onPress={() => cambiar({ afectados: opcion.valor })}
                />
              ))}
            </XStack>
          </Pregunta>
        )}
      </ScrollView>

      <YStack gap={8} px={20} pt={12} pb={margenes.bottom + 16} borderTopWidth={1} borderColor="$borde" bg="$fondo">
        {completar.isError && !(completar.error instanceof ErrorApi && completar.error.status === 409) ? (
          <Paragraph color="$enAtencionTexto" fontSize={14} lineHeight={20} text="center" role="alert">
            No se pudo enviar tu respuesta. Vuelve a intentarlo.
          </Paragraph>
        ) : null}
        <BotonPrincipal
          disabled={enviando || !respondida}
          opacity={respondida ? 1 : 0.5}
          icon={enviando ? <Spinner color="$primarioTexto" /> : undefined}
          aria-busy={enviando}
          onPress={() => siguiente()}
        >
          <Button.Text color="$primarioTexto" fontSize={18} fontWeight="600">
            {enviando ? 'Enviando…' : paso < TOTAL_PASOS - 1 ? 'Siguiente' : 'Listo'}
          </Button.Text>
        </BotonPrincipal>
        {onRetirar ? (
          <Button chromeless height={44} onPress={onRetirar}>
            <Button.Text color="$textoSecundario" fontSize={15} fontWeight="600" textDecorationLine="underline">
              Ya no necesito ayuda
            </Button.Text>
          </Button>
        ) : null}
      </YStack>
    </YStack>
  )
}

function Pregunta({ titulo, detalle, children }: { titulo: string; detalle?: string; children: React.ReactNode }) {
  return (
    <YStack gap={18}>
      <YStack gap={6}>
        <H1 color="$texto" fontSize={28} lineHeight={34} fontWeight="600">
          {titulo}
        </H1>
        {detalle ? (
          <Paragraph color="$textoSecundario" fontSize={16} lineHeight={22}>
            {detalle}
          </Paragraph>
        ) : null}
      </YStack>
      {children}
    </YStack>
  )
}

type PropsMosaico = {
  texto: string
  icono: NombreIcono
  elegido: boolean
  /** Ocupa toda la fila en vez de media. */
  ancho?: boolean
  /** Lo que lee el lector de pantalla si el texto visible no basta. */
  etiqueta?: string
  onPress: () => void
}

/** Respuesta de un toque, grande y con icono: se elige con prisa y sin leer de más. Funciona como un radio. */
function Mosaico({ texto, icono, elegido, ancho = false, etiqueta, onPress }: PropsMosaico) {
  const tema = useTheme()
  const color = elegido ? tema.primarioPresionado?.val : tema.textoSecundario?.val

  return (
    <Button
      unstyled
      width={ancho ? '100%' : '48%'}
      grow={ancho ? 0 : 1}
      minH={ancho ? 64 : 92}
      p={14}
      rounded={16}
      borderWidth={elegido ? 2 : 1}
      borderColor={elegido ? '$primario' : '$borde'}
      bg={elegido ? '$primarioTinte' : '$superficie'}
      pressStyle={{ bg: elegido ? '$primarioTinte' : '$fondo' }}
      flexDirection={ancho ? 'row' : 'column'}
      items={ancho ? 'center' : 'flex-start'}
      justify={ancho ? 'flex-start' : 'space-between'}
      gap={12}
      role="radio"
      aria-checked={elegido}
      aria-label={etiqueta ?? texto}
      onPress={onPress}
    >
      <XStack width={ancho ? undefined : '100%'} justify="space-between" items="center">
        <MaterialCommunityIcons name={icono} size={24} color={color} />
        {elegido && !ancho ? (
          <YStack width={22} height={22} rounded={999} bg="$primario" items="center" justify="center">
            <Feather name="check" size={14} color={tema.primarioTexto?.val} />
          </YStack>
        ) : null}
      </XStack>
      <Text
        flex={ancho ? 1 : undefined}
        color={elegido ? '$primarioPresionado' : '$texto'}
        fontSize={16}
        lineHeight={21}
        fontWeight="600"
      >
        {texto}
      </Text>
      {elegido && ancho ? (
        <YStack width={22} height={22} rounded={999} bg="$primario" items="center" justify="center">
          <Feather name="check" size={14} color={tema.primarioTexto?.val} />
        </YStack>
      ) : null}
    </Button>
  )
}

/** Si la pregunta de ese paso ya tiene respuesta. "Otro" cuenta solo con algo escrito. */
function estaRespondida(respuestas: Respuestas, paso: number): boolean {
  if (paso === 0) {
    return respuestas.paraQuien !== null
  }
  if (paso === 1) {
    return (
      respuestas.tipoSuceso !== null ||
      (respuestas.tipo !== null && (respuestas.tipo !== TIPO_OTRO || respuestas.otro.trim().length > 0))
    )
  }
  return respuestas.afectados !== null
}

function primeraSinResponder(respuestas: Respuestas): number {
  const indice = [0, 1, 2].find((paso) => !estaRespondida(respuestas, paso))
  return indice ?? TOTAL_PASOS - 1
}
