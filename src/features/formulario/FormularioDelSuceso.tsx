import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Text, XStack, YStack } from 'tamagui'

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
export function FormularioDelSuceso({ alertaId, soloSinResponder = false }: { alertaId: number; soloSinResponder?: boolean }) {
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
    <YStack gap={16} p={16} rounded={16} borderWidth={1} borderColor="$borde" bg="$superficie">
      <YStack gap={2}>
        <Text color="$texto" fontSize={17} fontWeight="600">
          {hayUrgentes ? 'Necesitamos un dato más' : 'Mientras esperas · opcional'}
        </Text>
        <Text color="$textoSecundario" fontSize={14} lineHeight={20}>
          {hayUrgentes
            ? 'Con esto la central decide qué ayuda enviar.'
            : 'La central las pregunta por lo que contaste. Ayudan a decidir qué enviar.'}
        </Text>
      </YStack>
      {visibles.map((pregunta) => (
        <Pregunta
          key={pregunta.condicion}
          pregunta={pregunta}
          onResponder={(valor) => responder.mutate({ alertaId, condicion: pregunta.condicion, valor })}
        />
      ))}
      <Text color="$textoSecundario" fontSize={13}>
        Cada respuesta se envía al tocarla y la puedes cambiar.
      </Text>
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
      <YStack gap={2}>
        {pregunta.prioritaria ? (
          <Text
            self="flex-start"
            px={8}
            py={2}
            rounded={6}
            bg="$enAtencionTinte"
            color="$enAtencionTexto"
            fontSize={12}
            fontWeight="600"
          >
            LO NECESITAMOS AHORA
          </Text>
        ) : null}
        <Text color="$texto" fontSize={16} lineHeight={22} fontWeight="600">
          {pregunta.pregunta}
        </Text>
      </YStack>
      <XStack gap={8} role="radiogroup" aria-label={pregunta.pregunta}>
        {RESPUESTAS.map((opcion) => {
          const elegida = pregunta.respuesta === opcion.valor
          return (
            <Button
              key={opcion.valor}
              flex={1}
              height={48}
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
