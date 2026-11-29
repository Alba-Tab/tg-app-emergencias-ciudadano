import { useQuery } from '@tanstack/react-query'
import { Button, Text, XStack, YStack } from 'tamagui'

import { preguntasDeAlertaQuery, tiposDeSucesoQuery } from '@/features/formulario/queries'

import { OPCIONES_AFECTADOS, PARA_QUIEN, TIPO_OTRO, TIPOS_DE_EMERGENCIA, type Respuestas } from './preguntas'

const TEXTO_RESPUESTA = { SI: 'Sí', NO: 'No', NO_SE: 'No sé' } as const

type Props = {
  alertaId: number
  respuestas: Respuestas | undefined
  /** `null` cuando ya no se puede cambiar: una unidad llegó. */
  onCambiar: (() => void) | null
}

/** Lo que el ciudadano contó, en etiquetas: las 3 preguntas fijas y lo que respondió a las de la central. */
export function LoQueContaste({ alertaId, respuestas, onCambiar }: Props) {
  const tipos = useQuery(tiposDeSucesoQuery()).data ?? []
  const preguntas = useQuery(preguntasDeAlertaQuery(alertaId)).data ?? []

  const etiquetas: string[] = []
  if (respuestas?.paraQuien) {
    etiquetas.push(PARA_QUIEN.find((opcion) => opcion.id === respuestas.paraQuien)?.texto ?? '')
  }
  if (respuestas?.tipoSuceso) {
    etiquetas.push(tipos.find((tipo) => tipo.codigo === respuestas.tipoSuceso)?.nombre ?? '')
  } else if (respuestas?.tipo) {
    const texto = TIPOS_DE_EMERGENCIA.find((opcion) => opcion.id === respuestas.tipo)?.texto ?? ''
    etiquetas.push(respuestas.tipo === TIPO_OTRO && respuestas.otro.trim() ? `${texto}: ${respuestas.otro.trim()}` : texto)
  }
  if (respuestas?.afectados) {
    etiquetas.push(OPCIONES_AFECTADOS.find((opcion) => opcion.valor === respuestas.afectados)?.etiqueta ?? '')
  }
  for (const pregunta of preguntas) {
    if (pregunta.respuesta) {
      etiquetas.push(`${pregunta.pregunta} ${TEXTO_RESPUESTA[pregunta.respuesta]}`)
    }
  }
  const visibles = etiquetas.filter(Boolean)

  if (visibles.length === 0 && !onCambiar) {
    return null
  }

  return (
    <YStack gap={10} p={14} rounded={16} borderWidth={1} borderColor="$borde" bg="$superficie">
      <XStack items="center" justify="space-between">
        <Text color="$texto" fontSize={15} fontWeight="600">
          Lo que contaste
        </Text>
        {onCambiar ? (
          <Button chromeless height={36} px={4} onPress={onCambiar}>
            <Button.Text color="$primarioPresionado" fontSize={15} fontWeight="600" textDecorationLine="underline">
              {visibles.length > 0 ? 'Cambiar' : 'Contar'}
            </Button.Text>
          </Button>
        ) : null}
      </XStack>
      {visibles.length > 0 ? (
        <XStack flexWrap="wrap" gap={6}>
          {visibles.map((texto) => (
            <Text key={texto} px={10} py={6} rounded={999} bg="$fondo" color="$texto" fontSize={14}>
              {texto}
            </Text>
          ))}
        </XStack>
      ) : (
        <Text color="$textoSecundario" fontSize={14}>
          Todavía no contaste qué pasó.
        </Text>
      )}
    </YStack>
  )
}
