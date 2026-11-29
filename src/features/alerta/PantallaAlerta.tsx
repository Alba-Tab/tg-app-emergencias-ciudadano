import Feather from '@expo/vector-icons/Feather'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, H1, Paragraph, Text, XStack, YStack, useTheme } from 'tamagui'

import { ciudadanoQuery } from '@/features/acceso/queries'
import { BotonDemo } from '@/features/demo/BotonDemo'
import { DEMO } from '@/features/demo/bandera'
import { abrirSeguimiento } from '@/features/seguimiento/navegacion'
import { seguimientoEnCursoQuery } from '@/features/seguimiento/queries'
import { MarcaSga } from '@/shared/ui/MarcaSga'

import { AvisoAlertaNoEnviada } from './AvisoAlertaNoEnviada'
import { BotonPedirAyuda } from './BotonPedirAyuda'
import { EstadoGps } from './EstadoGps'
import { alertaKeys, estadoGpsQuery } from './queries'
import { obtenerUbicacionGps, prepararPermisoDeUbicacion } from './ubicacion'
import { useEnviarAlerta } from './useEnviarAlerta'

/** Tiempo que se espera al GPS antes de ofrecer el mapa, sin esperar a que se rinda solo (PB-02 R2). */
const ESPERA_ANTES_DE_OFRECER_EL_MAPA_MS = 3000

/**
 * PB-02 CA-01 y CA-02: la alerta sale con el gesto del botón, sin pantallas intermedias. Si falta el permiso o la
 * ubicación está apagada, primero se piden con los cuadros del sistema; si no se consiguen, el GPS falla o tarda
 * demasiado, se pasa a marcar el punto en el mapa.
 */
export function PantallaAlerta() {
  const margenes = useSafeAreaInsets()
  const tema = useTheme()
  const queryClient = useQueryClient()
  const ciudadano = useQuery(ciudadanoQuery()).data
  const estadoGps = useQuery(estadoGpsQuery())
  const enCurso = useQuery(seguimientoEnCursoQuery()).data
  // La alerta que sale desde aquí abre su seguimiento una sola vez, en cuanto el servidor la recibe.
  const { enviar, empezarIntento, reintentar, enviando, esperandoConexion, rechazada } =
    useEnviarAlerta(abrirSeguimiento)
  const [buscandoUbicacion, setBuscandoUbicacion] = useState(false)
  const [ofrecerMapa, setOfrecerMapa] = useState(false)
  // Identifica el intento en curso: si el ciudadano se va al mapa, el GPS que llegue tarde se descarta.
  const intento = useRef(0)

  useFocusEffect(
    useCallback(() => {
      // PB-06: con un caso abierto en el teléfono no se pide ayuda otra vez; el inicio lleva a su seguimiento. Se mira
      // al llegar al inicio y no cada vez que cambia el caso guardado: el caso recién emitido ya lo abre quien lo
      // emitió, aquí o en el pin, y abrirlo también desde aquí sería una segunda navegación.
      const abierto = queryClient.getQueryData(seguimientoEnCursoQuery().queryKey)
      if (abierto) {
        abrirSeguimiento(abierto)
      }
    }, [queryClient]),
  )

  useEffect(() => {
    prepararPermisoDeUbicacion()
      .catch(() => {})
      .finally(() => queryClient.invalidateQueries({ queryKey: alertaKeys.estadoGps }))
  }, [queryClient])

  useEffect(() => {
    if (!buscandoUbicacion) {
      setOfrecerMapa(false)
      return
    }
    const temporizador = setTimeout(() => setOfrecerMapa(true), ESPERA_ANTES_DE_OFRECER_EL_MAPA_MS)
    return () => clearTimeout(temporizador)
  }, [buscandoUbicacion])

  async function pedirAyuda() {
    if (buscandoUbicacion || enviando) {
      return
    }
    empezarIntento()
    const mio = ++intento.current
    // El botón queda ocupado todo el intento, también mientras están los cuadros del permiso o de encender la ubicación.
    setBuscandoUbicacion(true)
    const coordenadas = await obtenerUbicacionGps()
    if (mio !== intento.current) {
      return
    }
    setBuscandoUbicacion(false)
    if (coordenadas) {
      enviar(coordenadas, 'GPS')
    } else {
      router.push('/pin')
    }
  }

  function irAlMapa() {
    // Se abandona el intento en curso para que no salga una segunda alerta si el GPS responde después.
    intento.current += 1
    setBuscandoUbicacion(false)
    router.push('/pin')
  }

  // Con un caso abierto no se pinta el botón, que sería una segunda alerta del mismo caso: el inicio va camino a su
  // seguimiento.
  if (enCurso) {
    return <YStack flex={1} bg="$fondo" />
  }

  const aviso = esperandoConexion ? 'Sin conexión. La alerta se enviará en cuanto vuelva la señal.' : null

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <YStack flex={1} bg="$fondo" px={24} pt={margenes.top + 16} pb={margenes.bottom + 20} gap={20}>
        <XStack items="center" justify="space-between">
          <XStack items="center" gap={10}>
            <MarcaSga tamano={36} />
            <Text color="$texto" fontSize={17} fontWeight="600">
              Emergencias
            </Text>
          </XStack>
          {/* Con GPS, la etiqueta va arriba a la derecha y no en su propia fila: así el botón entra entero en un teléfono bajo. */}
          <XStack items="center" gap={8}>
            {estadoGps.data === 'listo' ? <EstadoGps estado="listo" /> : null}
            {DEMO ? <BotonDemo /> : null}
          </XStack>
        </XStack>

        {estadoGps.data && estadoGps.data !== 'listo' ? <EstadoGps estado={estadoGps.data} /> : null}

        <YStack flex={1} items="center" justify="center" gap={20}>
          <YStack items="center" gap={8}>
            <H1 color="$texto" fontSize={28} lineHeight={34} fontWeight="600" text="center">
              ¿Necesitas una ambulancia?
            </H1>
            <Paragraph color="$textoSecundario" fontSize={17} lineHeight={25} text="center" maxW={320}>
              Toca el botón 3 veces seguidas. Tu ubicación se envía sola, no tienes que escribir nada.
            </Paragraph>
          </YStack>

          <BotonPedirAyuda buscando={buscandoUbicacion} enviando={enviando} onCompletar={pedirAyuda} />

          {/* Solo ocupa lugar cuando tiene algo: en un teléfono bajo, ese hueco empujaba el botón debajo de las pestañas. */}
          {rechazada || aviso || ofrecerMapa ? (
            <YStack self="stretch" items="center" gap={12}>
              {rechazada ? <AvisoAlertaNoEnviada reintentando={enviando} onReintentar={reintentar} /> : null}
              {aviso ? (
                <Paragraph color="$textoSecundario" fontSize={14} lineHeight={20} text="center" aria-live="polite">
                  {aviso}
                </Paragraph>
              ) : null}
              {/* PB-02 R2: si el GPS tarda, la salida al mapa se ofrece ya, sin esperar a que se rinda solo. */}
              {ofrecerMapa ? (
                <Button height={44} rounded={14} chromeless onPress={irAlMapa}>
                  <Button.Text color="$primario" fontSize={15} fontWeight="600">
                    Marcar dónde estoy en el mapa
                  </Button.Text>
                </Button>
              ) : null}
            </YStack>
          ) : null}
        </YStack>

        <XStack items="flex-start" gap={10} p={14} rounded={12} borderWidth={1} borderColor="$borde" bg="$superficie">
          <Feather name="lock" size={18} color={tema.textoSecundario?.val} style={{ marginTop: 1 }} />
          <Paragraph flex={1} color="$textoSecundario" fontSize={14} lineHeight={20}>
            Solo la central y la unidad que te atiende ven tu ubicación.
          </Paragraph>
        </XStack>

        {ciudadano ? (
          <YStack items="center" gap={2}>
            <Text color="$textoSecundario" fontSize={13} numberOfLines={1}>
              {`Pides ayuda como ${ciudadano.nombreCompleto}`}
            </Text>
            <Text color="$textoTenue" fontSize={13} numberOfLines={1}>
              {`Te llamarán al ${ciudadano.telefono}`}
            </Text>
          </YStack>
        ) : null}
      </YStack>
    </ScrollView>
  )
}
