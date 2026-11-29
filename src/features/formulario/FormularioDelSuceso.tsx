import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Feather from '@expo/vector-icons/Feather'
import { Button, Text, XStack, YStack, useTheme } from 'tamagui'

import { ErrorApi } from '@/shared/api/cliente'

import type { PreguntaDelCaso, RespuestaDelTestigo } from './api'
import { preguntasDeAlertaQuery, responderPreguntaMutation } from './queries'

const RESPUESTAS: { valor: RespuestaDelTestigo; texto: string }[] = [
  { valor: 'SI', texto: 'Sí' },
  { valor: 'NO', texto: 'No' },
  { valor: 'NO_SE', texto: 'No sé' },
]

/**
 * Las preguntas del tipo de suceso que el ciudadano marco (PB-30). Cada una se contesta con un toque y sale en el
 * acto. Las que la central necesita ahora para decidir que mandar llegan primero y marcadas (PB-37). Si no hay un tipo
 * declarado, o el servidor ya no acepta respuestas, la seccion no aparece: contestar nunca frena la espera.
 */
type Props = {
  alertaId: number
  soloSinResponder?: boolean
  /** Qué contó que pasó, para decir de dónde salen las preguntas. */
  tipo?: string | null
}

export function FormularioDelSuceso({ alertaId, soloSinResponder = false, tipo = null }: Props) {
  const tema = useTheme()
  const queryClient = useQueryClient()
  const preguntas = useQuery(preguntasDeAlertaQuery(alertaId))
  const responder = useMutation(responderPreguntaMutation(queryClient))

  const yaNoSeAceptan = responder.error instanceof ErrorApi && responder.error.status === 409
  // Con la unidad en camino, lo ya contestado se ve en "Lo que contaste": aquí quedan solo las que faltan.
  const visibles = (preguntas.data ?? []).filter((pregunta) => !soloSinResponder || pregunta.respuesta === null)
  if (visibles.length === 0 || yaNoSeAceptan) {
    return null
  }
  const hayUrgentes = visibles.some((pregunta) => pregunta.prioritaria)

  return (
    <YStack gap={14} p={16} rounded={20} borderWidth={1} borderColor="$borde" bg="$superficie">
      <YStack gap={2}>
        <Text color="$texto" fontSize={17} fontWeight="600">
          {hayUrgentes ? 'Necesitamos un dato más' : 'Mientras esperas · opcional'}
        </Text>
        <Text color="$textoSecundario" fontSize={14} lineHeight={20}>
          {hayUrgentes
            ? 'Con esto la central decide qué ayuda enviar.'
            : tipo
              ? `Preguntas de la central según «${tipo}»`
              : 'La central las pregunta por lo que contaste.'}
        </Text>
      </YStack>
      {visibles.map((pregunta, indice) => (
        <YStack key={pregunta.condicion} gap={14}>
          {indice > 0 ? <YStack height={1} bg="$borde" /> : null}
          <Pregunta
            pregunta={pregunta}
            onResponder={(valor) => responder.mutate({ alertaId, condicion: pregunta.condicion, valor })}
          />
        </YStack>
      ))}
      <XStack items="center" gap={6}>
        <Feather name="check" size={15} color={tema.disponibleTexto?.val} />
        <Text color="$disponibleTexto" fontSize={14} fontWeight="600">
          Cada respuesta se envía al tocarla
        </Text>
      </XStack>
    </YStack>
  )
}

type PropsPregunta = {
  pregunta: PreguntaDelCaso
  onResponder: (valor: RespuestaDelTestigo) => void
}

function Pregunta({ pregunta, onResponder }: PropsPregunta) {
  return (
    <YStack gap={10}>
      <Text color="$texto" fontSize={17} lineHeight={24} fontWeight="600">
        {/* PB-37: la que la central necesita ya va marcada, en la misma línea que la pregunta. */}
        {pregunta.prioritaria ? (
          <Text color="$primarioPresionado" bg="$primarioTinte" fontSize={12} fontWeight="600" letterSpacing={0.4}>
            {' URGENTE '}
          </Text>
        ) : null}
        {pregunta.prioritaria ? ' ' : ''}
        {pregunta.pregunta}
      </Text>
      <XStack gap={8} role="radiogroup" aria-label={pregunta.pregunta}>
        {RESPUESTAS.map((opcion) => {
          const elegida = pregunta.respuesta === opcion.valor
          return (
            <Button
              key={opcion.valor}
              flex={1}
              height={50}
              px={0}
              rounded={12}
              borderWidth={1}
              bg={elegida ? '$primario' : '$fondo'}
              borderColor={elegida ? '$primario' : '$borde'}
              pressStyle={elegida ? { bg: '$primarioPresionado', borderColor: '$primarioPresionado' } : { bg: '$borde' }}
              role="radio"
              aria-checked={elegida}
              aria-label={opcion.texto}
              onPress={() => onResponder(opcion.valor)}
            >
              <Button.Text color={elegida ? '$primarioTexto' : '$texto'} fontSize={15} fontWeight={elegida ? '600' : '500'}>
                {opcion.texto}
              </Button.Text>
            </Button>
          )
        })}
      </XStack>
    </YStack>
  )
}
