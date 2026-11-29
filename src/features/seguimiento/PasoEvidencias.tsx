import Feather from '@expo/vector-icons/Feather'
import { useState } from 'react'
import { Button, Paragraph, Spinner, Text, XStack, YStack, useTheme } from 'tamagui'

import { ErrorCaptura, type ArchivoDeEvidencia } from '@/features/evidencias/archivo'
import { tomarFoto } from '@/features/evidencias/captura'
import {
  adjuntar,
  lugaresLibres,
  quitar,
  reintentar,
  useEvidencias,
  useIncidenteCompleto,
} from '@/features/evidencias/cola'
import { MAXIMO_POR_ALERTA } from '@/features/evidencias/formatos'
import { MENSAJE_INCIDENTE_COMPLETO } from '@/features/evidencias/subida'

import { FilaEvidencia } from './FilaEvidencia'
import { GrabadoraAudio } from './GrabadoraAudio'
import { NotaUsoDeDatos } from './NotaUsoDeDatos'

// El video queda fuera por ahora (B2): pesa más y su análisis tarda. `grabarVideo` sigue en `captura.ts` para volver.
// Sin galería (B3): una foto guardada puede ser vieja o de otro lugar, y facilita fingir una emergencia.
type Opcion = 'audio' | 'foto'

type Props = {
  alertaId: number
  /**
   * Mientras se espera la unidad: título, aviso de seguridad, audio en rojo y la nota de uso. Con la unidad ya en el
   * lugar se sigue pudiendo mandar, pero los dos botones van parejos y sin nada más (C5): el foco es otro.
   */
  conTitulo?: boolean
}

/**
 * "Mostrar lo que pasa": un audio o una foto para quien atiende, todo opcional. Va fijo abajo de la pantalla del caso;
 * lo enviado se lista en "Lo que enviaste". La alerta ya salió y nada de esto la frena: cada archivo se envía por su
 * lado, con su avance, y si se corta la señal sigue cuando vuelve.
 */
export function PasoEvidencias({ alertaId, conTitulo = true }: Props) {
  const tema = useTheme()
  const evidencias = useEvidencias(alertaId)
  const [preparando, setPreparando] = useState<Opcion | null>(null)
  const [grabandoAudio, setGrabandoAudio] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const incidenteCompleto = useIncidenteCompleto(alertaId)
  // La emergencia completa también cierra los adjuntos, aunque a esta alerta le queden lugares.
  const libres = incidenteCompleto ? 0 : lugaresLibres(evidencias)
  const ocupado = preparando !== null || grabandoAudio

  function enviar(archivo: ArchivoDeEvidencia) {
    if (!adjuntar(alertaId, archivo)) {
      setAviso(
        incidenteCompleto
          ? MENSAJE_INCIDENTE_COMPLETO
          : `Ya adjuntaste ${MAXIMO_POR_ALERTA} archivos, el máximo para una alerta.`,
      )
    }
  }

  function mostrarError(error: unknown) {
    setAviso(error instanceof ErrorCaptura ? error.message : 'No pudimos adjuntar el archivo. Intenta de nuevo.')
  }

  async function elegir(opcion: Opcion) {
    if (ocupado) {
      return
    }
    setAviso(null)
    if (opcion === 'audio') {
      setGrabandoAudio(true)
      return
    }
    setPreparando(opcion)
    try {
      const archivo = await tomarFoto()
      if (archivo) {
        enviar(archivo)
      }
    } catch (error) {
      mostrarError(error)
    } finally {
      setPreparando(null)
    }
  }

  return (
    <YStack gap={10}>
      {conTitulo ? (
        <XStack items="center" justify="space-between" gap={8}>
          <Text color="$texto" fontSize={17} fontWeight="600">
            Mostrar lo que pasa
          </Text>
          {/* Antes que cualquier botón: nadie tiene que acercarse a un peligro para mandar una foto. */}
          <XStack items="center" gap={4}>
            <Feather name="alert-triangle" size={15} color={tema.enAtencionTexto?.val} />
            <Text color="$enAtencionTexto" fontSize={13} fontWeight="600">
              Solo si es seguro
            </Text>
          </XStack>
        </XStack>
      ) : null}

      {grabandoAudio ? (
        <GrabadoraAudio
          onListo={(archivo) => {
            setGrabandoAudio(false)
            enviar(archivo)
          }}
          onError={mostrarError}
          onCerrar={() => setGrabandoAudio(false)}
        />
      ) : libres > 0 ? (
        <YStack gap={10}>
          <XStack gap={8}>
            <BotonOpcion
              principal={conTitulo}
              texto="Audio"
              etiqueta="Enviar audio: cuenta qué pasó, cuántas personas hay y cómo están"
              icono="mic"
              preparando={false}
              apagado={ocupado}
              onPress={() => void elegir('audio')}
            />
            <BotonOpcion
              texto="Foto"
              etiqueta="Tomar foto de la persona herida y del lugar"
              icono="camera"
              preparando={preparando === 'foto'}
              apagado={ocupado && preparando !== 'foto'}
              onPress={() => void elegir('foto')}
            />
          </XStack>
          {conTitulo ? <NotaUsoDeDatos /> : null}
        </YStack>
      ) : (
        <Paragraph color="$textoSecundario" fontSize={14} lineHeight={20}>
          {incidenteCompleto
            ? `${MENSAJE_INCIDENTE_COMPLETO} Gracias.`
            : `Ya adjuntaste ${MAXIMO_POR_ALERTA} archivos, el máximo para una alerta. Gracias.`}
        </Paragraph>
      )}

      {aviso ? (
        <Paragraph color="$enAtencionTexto" fontSize={14} lineHeight={20} role="alert">
          {aviso}
        </Paragraph>
      ) : null}
    </YStack>
  )
}

type PropsBotonOpcion = {
  texto: string
  /** Qué conviene mandar, para el lector de pantalla: quien atiende necesita eso, no cualquier cosa. */
  etiqueta: string
  icono: 'mic' | 'camera'
  /** La acción que más ayuda: roja, para que sea la primera que se ve. */
  principal?: boolean
  /** Esta opción está abriendo la cámara o preparando el archivo. */
  preparando: boolean
  /** Otra opción está en curso: esta espera su turno. */
  apagado: boolean
  onPress: () => void
}

function BotonOpcion({ texto, etiqueta, icono, principal = false, preparando, apagado, onPress }: PropsBotonOpcion) {
  const tema = useTheme()
  const colorTexto = principal ? '$primarioTexto' : '$texto'
  const colorIcono = (principal ? tema.primarioTexto : tema.texto)?.val

  return (
    <Button
      flex={1}
      height={56}
      rounded={14}
      borderWidth={principal ? 0 : 1}
      borderColor="$borde"
      bg={principal ? '$primario' : '$superficie'}
      pressStyle={{ bg: principal ? '$primarioPresionado' : '$fondo' }}
      disabled={preparando || apagado}
      opacity={apagado ? 0.45 : 1}
      icon={preparando ? <Spinner color={colorTexto} /> : <Feather name={icono} size={22} color={colorIcono} />}
      aria-busy={preparando}
      aria-label={etiqueta}
      onPress={onPress}
    >
      <Button.Text color={colorTexto} fontSize={16} fontWeight="600">
        {preparando ? 'Preparando…' : texto}
      </Button.Text>
    </Button>
  )
}

/** CS3: lo que ya se mandó, con el avance de cada archivo. Va en el contenido del caso, no en el pie. */
export function LoQueEnviaste({ alertaId }: { alertaId: number }) {
  const evidencias = useEvidencias(alertaId)
  if (evidencias.length === 0) {
    return null
  }
  return (
    <YStack px={16} pt={14} pb={4} rounded={16} borderWidth={1} borderColor="$borde" bg="$superficie">
      <XStack items="center" justify="space-between">
        <Text color="$texto" fontSize={16} fontWeight="600">
          Lo que enviaste
        </Text>
        <Text color="$textoSecundario" fontSize={14}>
          {`${evidencias.length} de ${MAXIMO_POR_ALERTA}`}
        </Text>
      </XStack>
      {evidencias.map((evidencia, indice) => (
        <FilaEvidencia
          key={evidencia.clave}
          evidencia={evidencia}
          numero={
            evidencias.slice(0, indice + 1).filter((otra) => otra.archivo.modalidad === evidencia.archivo.modalidad)
              .length
          }
          onReintentar={() => reintentar(alertaId, evidencia.clave)}
          onQuitar={() => quitar(alertaId, evidencia.clave)}
        />
      ))}
    </YStack>
  )
}
