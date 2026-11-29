import { queryOptions, type QueryClient } from '@tanstack/react-query'

import {
  borrarSeguimientoGuardado,
  guardarSeguimiento,
  leerSeguimientoGuardado,
  type SeguimientoGuardado,
} from './almacen'
import type { Respuestas } from './preguntas'

export const seguimientoKeys = {
  enCurso: ['seguimiento', 'en-curso'] as const,
}

/** Caso abierto en este teléfono, o `null`. Se lee del almacén local: no depende de la conexión. */
export const seguimientoEnCursoQuery = () =>
  queryOptions({
    queryKey: seguimientoKeys.enCurso,
    queryFn: leerSeguimientoGuardado,
    networkMode: 'always',
    staleTime: Infinity,
    gcTime: Infinity,
  })

/** Al emitir la alerta: el caso queda guardado para poder volver a él aunque se cierre la app. */
export function recordarSeguimiento(queryClient: QueryClient, seguimiento: SeguimientoGuardado) {
  queryClient.setQueryData(seguimientoKeys.enCurso, seguimiento)
  return guardarSeguimiento(seguimiento)
}

/** Los detalles de la alerta ya salieron: queda anotado en el caso guardado, si sigue siendo el de esa alerta. */
export async function recordarDetallesEnviados(queryClient: QueryClient, alertaId: number) {
  const enCurso = queryClient.getQueryData(seguimientoEnCursoQuery().queryKey) ?? (await leerSeguimientoGuardado())
  if (enCurso?.alertaId !== alertaId) {
    return
  }
  await recordarSeguimiento(queryClient, { ...enCurso, detallesEnviados: true })
}

/** Se pasaron las preguntas fijas: queda lo contestado (o nada, si se omitieron) para no volver a mostrarlas. */
export async function recordarPasosFijos(queryClient: QueryClient, alertaId: number, respuestas: Respuestas) {
  const enCurso = queryClient.getQueryData(seguimientoEnCursoQuery().queryKey) ?? (await leerSeguimientoGuardado())
  if (enCurso?.alertaId !== alertaId) {
    return
  }
  await recordarSeguimiento(queryClient, { ...enCurso, pasosFijosHechos: true, respuestas })
}

/**
 * El caso terminó para este teléfono, así que ya no hay caso al que volver: el incidente llegó a un estado final
 * (PB-06 R4) o el ciudadano retiró su pedido.
 */
export async function olvidarSeguimiento(queryClient: QueryClient) {
  // Primero la caché: el inicio la mira para decidir si devuelve al seguimiento, y no debe esperar al almacén.
  queryClient.setQueryData(seguimientoKeys.enCurso, null)
  await borrarSeguimientoGuardado()
}
