import { useState } from 'react'
import { Paragraph, Text, YStack } from 'tamagui'

// TODO(B15): confirmar el plazo de retención
/** Días que se guarda lo que envía el ciudadano antes de borrarse. Tiene que decir lo mismo que hace el servidor. */
export const DIAS_DE_RETENCION = 90

/**
 * Qué se hace con lo que envía (B6): una foto o un audio pueden mostrar a otras personas heridas, y quien los manda
 * tiene que saber quién los ve, para qué y por cuánto tiempo. Se ve antes de capturar, en una línea y sin diálogos:
 * informa sin frenar a nadie. "Cómo se usa" despliega el detalle.
 */
export function NotaUsoDeDatos() {
  const [abierta, setAbierta] = useState(false)

  return (
    <YStack gap={6}>
      <Paragraph color="$textoSecundario" fontSize={13} lineHeight={18}>
        {'Lo ven la unidad y la central para llegar preparados. '}
        <Text
          color="$primario"
          fontSize={13}
          fontWeight="600"
          textDecorationLine="underline"
          role="button"
          aria-expanded={abierta}
          onPress={() => setAbierta(!abierta)}
        >
          {abierta ? 'Ocultar' : 'Cómo se usa'}
        </Text>
      </Paragraph>
      {abierta ? (
        <Paragraph color="$textoSecundario" fontSize={12} lineHeight={17}>
          {'Lo que envíes lo verán el equipo de la ambulancia y la central para prepararse antes de llegar. '}
          {'Un sistema automático lo revisa para resumir lo que pasa. '}
          {`Se guarda ${DIAS_DE_RETENCION} días y después se borra. No se publica ni se usa para otra cosa.`}
        </Paragraph>
      ) : null}
    </YStack>
  )
}
