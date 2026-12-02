/*
 * AuditoriaPage — Registro de auditoría (/administracion/auditoria): quién hizo qué y cuándo en las dos revistas
 * (cambios de estado, ediciones, correos enviados y constancias emitidas), con filtros por revista, usuario y
 * tipo, y exportable. Es una pantalla de las dos revistas: cada fila dice a cuál pertenece (o «General» si la acción
 * no es de una revista, como crear una cuenta). La ven la Administradora y las auxiliares.
 */
import { useState } from 'react'
import { ETIQUETA_TIPO_AUDITORIA } from '../config/perfiles'
import { useAuditoria } from '../hooks/useAdmin'
import type { EntradaAuditoriaGlobal, FiltrosAuditoria } from '../services/adminService'
import { Boton } from '@/components/common/Boton'
import { Buscador } from '@/components/common/Buscador'
import { EstadoConsulta } from '@/components/common/EstadoConsulta'
import { ListaDesplegable } from '@/components/common/ListaDesplegable'
import { Paginacion } from '@/components/common/Paginacion'
import { Tabla } from '@/components/common/Tabla'
import type { ColumnaTabla } from '@/components/common/Tabla'
import { csv, descargarTexto } from '@/lib/descarga'
import { abreviarNombre, formatearFechaHora } from '@/lib/format'
import { useRetardo } from '@/lib/useRetardo'
import { EncabezadoPagina } from '@/components/common/EncabezadoPagina'
import type { TipoAuditoria } from '@/types/historial'
import { REVISTAS } from '@/types/revista'
import type { Revista } from '@/types/revista'

const TODAS = 'todas'
const POR_PAGINA = 10

export function AuditoriaPage() {
  const [revista, setRevista] = useState<Revista | undefined>()
  const [tipo, setTipo] = useState<TipoAuditoria | undefined>()
  const [texto, setTexto] = useState('')
  const [pagina, setPagina] = useState(1)
  const usuario = useRetardo(texto.trim(), 300)

  const filtros: FiltrosAuditoria = {
    revista,
    tipo,
    usuario: usuario || undefined,
    pagina,
    porPagina: POR_PAGINA,
  }
  const consulta = useAuditoria(filtros)
  const datos = consulta.data

  const columnas: Array<ColumnaTabla<EntradaAuditoriaGlobal>> = [
    {
      clave: 'fecha',
      encabezado: 'Fecha',
      render: (e) => formatearFechaHora(e.fecha),
      className: 'whitespace-nowrap',
    },
    {
      clave: 'usuario',
      encabezado: 'Usuario',
      render: (e) => (e.usuario === 'Sistema' ? 'Sistema' : abreviarNombre(e.usuario)),
      className: 'whitespace-nowrap',
    },
    {
      clave: 'revista',
      encabezado: 'Revista',
      render: (e) => (e.revista ? REVISTAS[e.revista].nombreCorto : 'General'),
    },
    { clave: 'accion', encabezado: 'Acción', render: (e) => e.accion },
  ]

  function exportar() {
    if (!datos) return
    const filas = [
      ['Fecha', 'Usuario', 'Revista', 'Tipo', 'Acción'],
      ...datos.items.map((e) => [
        e.fecha,
        e.usuario,
        e.revista ? REVISTAS[e.revista].nombreCorto : 'General',
        ETIQUETA_TIPO_AUDITORIA[e.tipo],
        e.accion,
      ]),
    ]
    descargarTexto('auditoria.csv', csv(filas), 'text/csv')
  }

  return (
    <section className="flex flex-col gap-4">
      <EncabezadoPagina
        nivel="h2"
        titulo="Registro de auditoría"
        acciones={
          <Boton variante="neutro" tamano="sm" onClick={exportar} disabled={!datos}>
            Exportar
          </Boton>
        }
      >
        <p role="status" className="text-cuerpo-13 text-texto-secundario">
          {datos
            ? `${datos.total} ${datos.total === 1 ? 'acción registrada' : 'acciones registradas'} en ambas revistas`
            : ' '}
        </p>
      </EncabezadoPagina>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <ListaDesplegable
          etiqueta="Revista"
          valor={revista ?? TODAS}
          onCambio={(v) => {
            setRevista(v === TODAS ? undefined : (v as Revista))
            setPagina(1)
          }}
          opciones={[
            { valor: TODAS, etiqueta: 'Ambas' },
            { valor: 'reep', etiqueta: REVISTAS.reep.nombreCorto },
            { valor: 'ire', etiqueta: REVISTAS.ire.nombreCorto },
          ]}
        />
        <ListaDesplegable
          etiqueta="Tipo de acción"
          valor={tipo ?? TODAS}
          onCambio={(v) => {
            setTipo(v === TODAS ? undefined : (v as TipoAuditoria))
            setPagina(1)
          }}
          opciones={[
            { valor: TODAS, etiqueta: 'Todas' },
            ...(Object.keys(ETIQUETA_TIPO_AUDITORIA) as TipoAuditoria[]).map((t) => ({
              valor: t,
              etiqueta: ETIQUETA_TIPO_AUDITORIA[t],
            })),
          ]}
        />
        <Buscador
          className="xl:self-end"
          etiqueta="Buscar por usuario"
          placeholder="Buscar por usuario"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value)
            setPagina(1)
          }}
        />
      </div>

      <EstadoConsulta
        cargando={false}
        error={consulta.isError}
        onReintentar={() => void consulta.refetch()}
        descripcion="el registro de auditoría"
      >
        <Tabla
          etiqueta="Registro de auditoría de ambas revistas"
          columnas={columnas}
          filas={datos?.items ?? []}
          obtenerClave={(e) => `${e.revista}-${e.id}`}
          cargando={consulta.isPending}
          vacio="No se encontraron acciones con los filtros seleccionados."
        />
        {datos && datos.total > 0 && (
          <Paginacion
            pagina={pagina}
            porPagina={POR_PAGINA}
            total={datos.total}
            onCambiar={setPagina}
          />
        )}
      </EstadoConsulta>
    </section>
  )
}
