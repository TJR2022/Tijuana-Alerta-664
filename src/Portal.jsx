import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { db } from './db'

export const ESTADOS = { abierto: 'Abierto', lleno: 'Lleno', cerrado: 'Cerrado' }
export const fecha = d => new Date(d).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Tijuana' })

function Mapa({ shelters }) {
  const el = useRef(), map = useRef(), layer = useRef()
  useEffect(() => {
    map.current = L.map(el.current).setView([32.5149, -117.0382], 12)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map.current)
    layer.current = L.layerGroup().addTo(map.current)
    return () => map.current.remove()
  }, [])
  useEffect(() => {
    layer.current.clearLayers()
    shelters.forEach(s => {
      const pop = document.createElement('div')
      pop.textContent = `${s.name}: ${ESTADOS[s.status]}`
      L.circleMarker([s.lat, s.lng], { radius: 10, color: s.status === 'abierto' ? '#176b45' : '#7a1f3d', fillOpacity: .8 }).bindPopup(pop).addTo(layer.current)
    })
  }, [shelters])
  return <div ref={el} className="map" />
}

function Reporte() {
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  async function send(e) {
    e.preventDefault()
    const form = e.target
    setBusy(true)
    const { error } = await db.from('citizen_reports').insert(Object.fromEntries(new FormData(form)))
    setBusy(false)
    if (error) return setMsg('No se envió. Intenta de nuevo. Si hay peligro, llama al 911.')
    form.reset(); setMsg('Reporte enviado. Esto no sustituye una llamada al 911.')
  }
  return <form onSubmit={send}>
    <select name="kind" aria-label="Tipo"><option>Inundación</option><option>Deslizamiento</option><option>Incendio</option><option>Vialidad bloqueada</option><option>Otro</option></select>
    <input name="location" placeholder="Colonia, calle y referencia" aria-label="Ubicación" required minLength="5" maxLength="200" />
    <textarea name="description" placeholder="¿Qué está pasando? No incluyas datos de otras personas." aria-label="Descripción" required minLength="10" maxLength="1000" />
    <button disabled={busy}>Enviar reporte</button><p role="status">{msg}</p>
  </form>
}

export default function Portal({ shelters, alerts, loading }) {
  const vis = shelters.filter(s => s.verified), av = alerts.filter(a => a.active)
  return <>
    <h1>Avisos oficiales</h1>
    {loading ? <p>Cargando…</p> : !av.length && <p>No hay avisos publicados en esta plataforma.</p>}
    {av.map(a => <article key={a.id} className={'alert ' + a.level}><h3>{a.title}</h3><p>{a.body}</p><small>Fuente: {a.source}, {fecha(a.created_at)}</small></article>)}
    <h2>Albergues verificados</h2>
    <Mapa shelters={vis} />
    {!loading && !vis.length && <p>Aún no hay albergues verificados.</p>}
    <ul className="list">{vis.map(s => <li key={s.id}>
      <div><h3>{s.name}</h3><p>{s.address}</p><small>Actualizado {fecha(s.updated_at)}</small></div>
      <div className={'state ' + s.status}><b>{ESTADOS[s.status]}</b><span>{s.status === 'abierto' ? `${s.capacity - s.occupancy} lugares libres` : ''}</span></div>
    </li>)}</ul>
    <h2>Reportar un incidente</h2><Reporte />
  </>
}
