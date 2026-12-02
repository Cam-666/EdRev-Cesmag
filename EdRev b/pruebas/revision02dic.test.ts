/*
 * Pruebas de la revisión del 2 de diciembre: las acciones sobre las cuentas no son de una revista, y el historial
 * nombra al par y usa las palabras de la página en su respuesta, su entrega y su concepto.
 */
import { describe, expect, it } from 'vitest'
import { fechaLocal } from '../src/lib/fechas.js'
import { articuloAprobado, candidato, como } from './api.js'

describe('auditoría y textos del historial', () => {
  it('crear una cuenta queda en la auditoría sin revista', async () => {
    const api = await como()
    const correo = `general.${Date.now()}@unicesmag.edu.co`
    expect((await api.post('/usuarios', { nombre: 'Cuenta General', correo, perfil: 'auxiliar' })).status).toBe(201)
    const items = (await api.get('/auditoria?porPagina=20')).body.items as Array<{ accion: string; revista: string | null }>
    expect(items.find((a) => a.accion === 'Creó la cuenta de Cuenta General')?.revista).toBeNull()
  })

  it('la respuesta, la entrega y el concepto nombran al par con palabras legibles', async () => {
    const api = await como()
    const art = await articuloAprobado()
    const { asignacion, par } = await candidato(art.id, 1)
    const nombre = (await api.get(`/reep/pares/${par.id}`)).body.nombre as string
    await api.post(`/reep/asignaciones/${asignacion.id}/respuesta`, { respuesta: 'acepto' })
    await api.post(`/reep/asignaciones/${asignacion.id}/entrega`, { fecha: fechaLocal(), concepto: 'publicable' })
    await api.post(`/reep/asignaciones/${asignacion.id}/concepto`, { concepto: 'no-publicable' })
    const textos = JSON.stringify((await api.get(`/reep/articulos/${art.id}/historial`)).body)
    expect(textos).toContain(`Registró la respuesta de ${nombre}: aceptó la invitación`)
    expect(textos).toContain(`Marcó la entrega de la evaluación de ${nombre}, con el concepto «Publicable»`)
    expect(textos).toContain(`Registró el concepto de ${nombre}: «No publicable»`)
  })
})
