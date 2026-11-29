import Feather from '@expo/vector-icons/Feather'
import { useState } from 'react'
import { Button, Paragraph, Spinner, Text, XStack, YStack, useTheme } from 'tamagui'

import { ErrorCaptura, type ArchivoDeEvidencia } from '@/features/evidencias/archivo'
import { elegirDeGaleria, tomarFoto } from '@/features/evidencias/captura'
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

type Opcion = 'audio' | 'foto' | 'galeria'

// El video queda fuera por ahora (B2): pesa más y su análisis tarda. `grabarVideo` sigue en `captura.ts` para volver.
const CAPTURAS: Record<Exclude<Opcion, 'audio'>, () => Promise<ArchivoDeEvidencia | null>> = {
  foto: tomarFoto,
  galeria: elegirDeGaleria,
}

/**
 * La galería solo existe en pruebas (B3): una foto guardada puede ser vieja o de otro lugar, y facilita fingir una
 * emergencia. En producción la evidencia se captura en el momento. Para probarla en un build de producción, se
 * compila con `EXPO_PUBLIC_PERMITIR_GALERIA=true` en `.env.local`.
 */
const PERMITIR_GALERIA = __DEV__ || process.env.EXPO_PUBLIC_PERMITIR_GALERIA === 'true'

/**
 * "Mostrar lo que pasa": un audio o una foto para quien atiende, todo opcional. La alerta ya salió y nada de
 * esto la frena: cada archivo se envía por su lado, con su avance, y si se corta la señal sigue cuando vuelve.
 */
export function PasoEvidencias({ alertaId }: { alertaId: number }) {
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
      const archivo = await CAPTURAS[opcion]()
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
    <YStack gap={12}>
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
              principal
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
          {PERMITIR_GALERIA ? (
            <BotonGaleria
              preparando={preparando === 'galeria'}
              apagado={ocupado && preparando !== 'galeria'}
              onPress={() => void elegir('galeria')}
            />
          ) : null}
          <NotaUsoDeDatos />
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

      {evidencias.length > 0 ? (
        <YStack px={16} py={4} rounded={16} borderWidth={1} borderColor="$borde" bg="$superficie">
          {evidencias.map((evidencia, indice) => (
            <FilaEvidencia
              key={evidencia.clave}
              evidencia={evidencia}
              numero={
                evidencias
                  .slice(0, indice + 1)
                  .filter((otra) => otra.archivo.modalidad === evidencia.archivo.modalidad).length
              }
              onReintentar={() => reintentar(alertaId, evidencia.clave)}
              onQuitar={() => quitar(alertaId, evidencia.clave)}
            />
          ))}
        </YStack>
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

/** Una foto ya guardada, solo en pruebas: acción chica, debajo de las que capturan en el momento. */
type PropsBotonGaleria = Pick<PropsBotonOpcion, 'preparando' | 'apagado' | 'onPress'>

function BotonGaleria({ preparando, apagado, onPress }: PropsBotonGaleria) {
  const tema = useTheme()

  return (
    <Button
      height={44}
      rounded={14}
      chromeless
      disabled={preparando || apagado}
      opacity={apagado ? 0.45 : 1}
      icon={
        preparando ? (
          <Spinner color="$textoSecundario" />
        ) : (
          <Feather name="image" size={16} color={tema.textoSecundario?.val} />
        )
      }
      aria-busy={preparando}
      aria-label="Elegir de la galería"
      onPress={onPress}
    >
      <Button.Text color="$textoSecundario" fontSize={14} fontWeight="500">
        {preparando ? 'Preparando…' : 'Elegir de la galería'}
      </Button.Text>
    </Button>
  )
}
