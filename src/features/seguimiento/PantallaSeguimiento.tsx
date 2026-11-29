import Feather from '@expo/vector-icons/Feather'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Paragraph, Text, XStack, YStack, useTheme, useToastController } from 'tamagui'

import { FormularioDelSuceso } from '@/features/formulario/FormularioDelSuceso'
import { tiposDeSucesoQuery } from '@/features/formulario/queries'
import type { MotivoRetiro } from '@/features/alerta/api'
import { retirarPedidoMutation } from '@/features/alerta/queries'
import type { Coordenadas } from '@/features/alerta/ubicacion'
import { BotonDemo } from '@/features/demo/BotonDemo'
import { DEMO } from '@/features/demo/bandera'
import { olvidarEvidencias } from '@/features/evidencias/cola'
import { mensajeDeError } from '@/shared/api/cliente'
import { useAhora } from '@/shared/reloj/useAhora'

import { BarraDeProgreso } from './BarraDeProgreso'
import { DialogoRetirarPedido } from './DialogoRetirarPedido'
import { HojaBuscando } from './HojaBuscando'
import { HojaConcluida } from './HojaConcluida'
import { HojaPedidoRetirado } from './HojaPedidoRetirado'
import { HojaUnidades } from './HojaUnidades'
import { LoQueContaste, textoDelTipo } from './LoQueContaste'
import { MapaSeguimiento } from './MapaSeguimiento'
import { LoQueEnviaste, PasoEvidencias } from './PasoEvidencias'
import { PasosFijos } from './PasosFijos'
import { SIN_RESPUESTAS } from './preguntas'
import { olvidarSeguimiento, seguimientoEnCursoQuery } from './queries'
import { useSeguimiento } from './useSeguimiento'
import { vistaDeSeguimiento } from './vista'

/** Datos de la alerta que llegan desde la pantalla que la emitió. Solo el id del incidente es obligatorio. */
export type ParametrosSeguimiento = {
  incidenteId: string
  alertaId?: string
  enviadaEn?: string
  latitud?: string
  longitud?: string
  origen?: string
}

/** Alto del mapa mientras la unidad viene: lo bastante para verla acercarse sin tapar lo que sigue. */
const ALTO_MAPA_EN_CAMINO = 240

/**
 * PB-06: todo el caso en una pantalla que cambia según la etapa. Primero las 3 preguntas fijas (la alerta ya salió),
 * después la espera con las preguntas de la central, la unidad en camino con su mapa, la llegada y el cierre.
 */
export function PantallaSeguimiento() {
  const margenes = useSafeAreaInsets()
  const tema = useTheme()
  const queryClient = useQueryClient()
  const parametros = useLocalSearchParams<ParametrosSeguimiento>()
  const ahora = useAhora()
  const toast = useToastController()
  const retiro = useMutation(retirarPedidoMutation(queryClient))
  // Con el pedido retirado el caso terminó para este teléfono, aunque el incidente siga abierto: se deja de escuchar.
  const retirado = retiro.isSuccess
  const { cargando, error, seguimiento } = useSeguimiento(Number(parametros.incidenteId), { escuchar: !retirado })
  const vista = vistaDeSeguimiento(seguimiento, { retirado })
  const guardado = useQuery(seguimientoEnCursoQuery())
  const tiposDeSuceso = useQuery(tiposDeSucesoQuery()).data ?? []
  const [retirando, setRetirando] = useState(false)
  const [verMapa, setVerMapa] = useState(false)
  const [cambiandoRespuestas, setCambiandoRespuestas] = useState(false)
  // También en memoria: si el teléfono no logra guardar el caso, las preguntas no vuelven a aparecer en esta visita.
  const [pasosTerminados, setPasosTerminados] = useState(false)

  const concluido = vista.tipo === 'concluido'
  const unidades = vista.tipo === 'acudiendo' && seguimiento ? seguimiento.unidades : []
  const alertaId = Number(parametros.alertaId)
  const alertaValida = Number.isFinite(alertaId) && alertaId > 0
  const enCamino = vista.tipo === 'acudiendo' && vista.etapa === 'EN_CAMINO'
  // Los detalles se aceptan mientras el incidente siga abierto y ninguna unidad haya llegado al lugar.
  const aunSeAceptanDetalles = vista.tipo === 'buscando' || enCamino
  const puedePreguntar = !cargando && aunSeAceptanDetalles && alertaValida
  // Las evidencias se aceptan mientras el caso siga abierto, también con la unidad ya en el lugar.
  const puedeMostrar = !cargando && (vista.tipo === 'buscando' || vista.tipo === 'acudiendo') && alertaValida
  // El pedido se retira mientras ninguna unidad haya llegado al lugar: desde ahí lo resuelve quien está allí.
  const puedeRetirar = !cargando && alertaValida && aunSeAceptanDetalles

  const delCaso = guardado.data?.alertaId === alertaId ? guardado.data : null
  const pasosHechos = pasosTerminados || Boolean(delCaso?.pasosFijosHechos || delCaso?.detallesEnviados)
  // Las preguntas fijas van primero, apenas sale la alerta; sin esperar al primer dato del seguimiento, que no las cambia.
  const mostrarPasos =
    alertaValida && guardado.isSuccess && aunSeAceptanDetalles && !retirado && (cambiandoRespuestas || !pasosHechos)

  function retirarPedido(motivo: MotivoRetiro, emisorEsPaciente: boolean) {
    retiro.mutate(
      { alertaId, datos: { motivo, emisorEsPaciente } },
      {
        onSuccess: () => setRetirando(false),
        onError: (error: unknown) => {
          setRetirando(false)
          toast.show('No se pudo retirar tu pedido', { message: mensajeDeError(error) })
        },
      },
    )
  }

  useEffect(() => {
    // PB-06 R4: con el incidente en estado final ya no hay caso al que volver al abrir la app.
    if (concluido) {
      void olvidarSeguimiento(queryClient)
    }
  }, [concluido, queryClient])

  useEffect(() => {
    // Con el caso cerrado el servidor ya no acepta archivos: lo que siga subiendo se corta en vez de fallar.
    if (concluido || retirado) {
      olvidarEvidencias(alertaId)
    }
  }, [concluido, retirado, alertaId])

  const ubicacion = coordenadasDeParametros(parametros.latitud, parametros.longitud)

  return (
    <YStack flex={1} bg="$fondo">
      {mostrarPasos ? (
        <PasosFijos
          alertaId={alertaId}
          enviadaEn={parametros.enviadaEn}
          estadoDelCaso={enCamino ? 'una unidad va en camino' : cargando ? 'conectando…' : 'buscando unidad'}
          inicial={delCaso?.respuestas ?? SIN_RESPUESTAS}
          onTerminar={() => {
            setPasosTerminados(true)
            setCambiandoRespuestas(false)
          }}
          onVerMapa={() => setVerMapa(true)}
          onRetirar={puedeRetirar ? () => setRetirando(true) : null}
        />
      ) : (
        <YStack flex={1} pt={margenes.top}>
          <XStack items="center" justify="space-between" px={20} py={12} borderBottomWidth={1} borderColor="$borde" bg="$superficie">
            <Text color="$texto" fontSize={17} fontWeight="600">
              Tu emergencia
            </Text>
            {/* El botón del modo demostración vive en el inicio, y con un caso abierto el inicio ya no se ve. */}
            {DEMO ? <BotonDemo /> : null}
          </XStack>

          {vista.tipo === 'retirado' ? (
            <HojaPedidoRetirado />
          ) : vista.tipo === 'concluido' ? (
            <HojaConcluida estado={vista.estado} />
          ) : (
            <>
              {enCamino ? (
                <YStack height={ALTO_MAPA_EN_CAMINO} overflow="hidden">
                  <MapaSeguimiento
                    ubicacionCiudadano={ubicacion}
                    unidades={unidades}
                    apagado={false}
                    margenInferior={0}
                    margenSuperior={40}
                    ahora={ahora}
                  />
                </YStack>
              ) : null}
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ gap: 16, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 20 }}
                keyboardShouldPersistTaps="handled"
              >
                {vista.tipo === 'acudiendo' ? (
                  <>
                    <HojaUnidades unidades={unidades} etapa={vista.etapa} ahora={ahora} />
                    <BarraDeProgreso vista={vista} />
                  </>
                ) : (
                  <HojaBuscando
                    enviadaEn={parametros.enviadaEn}
                    conectando={cargando}
                    sinTiempoReal={error}
                    ahora={ahora}
                    onVerMapa={() => setVerMapa(true)}
                  />
                )}

                {enCamino && alertaValida ? (
                  <LoQueContaste
                    alertaId={alertaId}
                    respuestas={delCaso?.respuestas}
                    onCambiar={() => setCambiandoRespuestas(true)}
                  />
                ) : null}
                {puedePreguntar ? (
                  <FormularioDelSuceso
                    alertaId={alertaId}
                    soloSinResponder={enCamino}
                    tipo={textoDelTipo(delCaso?.respuestas, tiposDeSuceso)}
                  />
                ) : null}
                {alertaValida ? <LoQueEnviaste alertaId={alertaId} /> : null}

                {vista.tipo === 'acudiendo' && !enCamino ? (
                  <XStack gap={10} p={14} rounded={12} bg="$fueraServicioTinte">
                    <Feather name="info" size={18} color={tema.fueraServicioTexto?.val} style={{ marginTop: 1 }} />
                    <Paragraph flex={1} color="$fueraServicioTexto" fontSize={14} lineHeight={20}>
                      {vista.etapa === 'EN_EL_LUGAR'
                        ? 'La unidad ya está contigo: las preguntas se cerraron. Puedes seguir mandando audio o foto.'
                        : 'Cuando lleguen, verás "Llegaron al destino". Dejamos de seguir la ubicación de la unidad al concluir.'}
                    </Paragraph>
                  </XStack>
                ) : null}

              </ScrollView>

              {/* Fijo abajo, como en el diseño: mandar audio o foto y retirar el pedido siempre a mano. */}
              {puedeMostrar || puedeRetirar ? (
                <YStack gap={4} px={20} pt={12} pb={margenes.bottom + 8} bg="$fondo">
                  {puedeMostrar ? <PasoEvidencias alertaId={alertaId} conTitulo={aunSeAceptanDetalles} /> : null}
                  {/* Retirar el pedido no corta el viaje de nadie: si hay unidad en camino, ella decide. */}
                  {puedeRetirar ? (
                    <Button height={44} chromeless onPress={() => setRetirando(true)}>
                      <Button.Text color="$textoSecundario" fontSize={15} fontWeight="600" textDecorationLine="underline">
                        Ya no necesito ayuda
                      </Button.Text>
                    </Button>
                  ) : null}
                </YStack>
              ) : null}
            </>
          )}
        </YStack>
      )}

      {verMapa ? (
        <YStack position="absolute" t={0} b={0} l={0} r={0} bg="$fondo">
          <MapaSeguimiento
            ubicacionCiudadano={ubicacion}
            unidades={unidades}
            apagado={false}
            margenInferior={0}
            ahora={ahora}
          />
          <XStack position="absolute" t={margenes.top + 12} l={16} r={16} items="center" gap={12}>
            <Button
              width={48}
              height={48}
              p={0}
              rounded={14}
              borderWidth={1}
              borderColor="$borde"
              bg="$superficie"
              aria-label="Volver"
              onPress={() => setVerMapa(false)}
            >
              <Feather name="chevron-left" size={24} color={tema.texto?.val} />
            </Button>
            <Text px={14} py={10} rounded={14} bg="$superficie" color="$texto" fontSize={15} fontWeight="600">
              {unidades.length > 0 ? 'Tu ubicación y la unidad' : 'Tu ubicación'}
            </Text>
          </XStack>
        </YStack>
      ) : null}

      <DialogoRetirarPedido
        abierto={retirando}
        enviando={retiro.isPending}
        conUnidadEnCamino={enCamino}
        onConfirmar={retirarPedido}
        onCerrar={() => setRetirando(false)}
      />
    </YStack>
  )
}

function coordenadasDeParametros(latitud?: string, longitud?: string): Coordenadas | null {
  const lat = Number(latitud)
  const lon = Number(longitud)
  return latitud && longitud && Number.isFinite(lat) && Number.isFinite(lon) ? { latitud: lat, longitud: lon } : null
}
