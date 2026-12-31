import { useCallback, useEffect, useState } from 'react'
import { db } from './db'
import { ESTADOS, fecha } from './Portal'

const values = f => Object.fromEntries(new FormData(f))
const REP = ['nuevo', 'en_revision', 'atendido', 'descartado']

export default function Admin() {
  const [session, setSession] = useState(null), [role, setRole] = useState(), [msg, setMsg] = useState('')
  const [d, setD] = useState({ shelters: [], alerts: [], reports: [] })
  useEffect(() => {
    db.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = db.auth.onAuthStateChange((_, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  const load = useCallback(async () => {
    const q = t => db.from(t).select('*').order('created_at', { ascending: false })
    const [s, a, r] = await Promise.all([q('shelters'), q('alerts'), q('citizen_reports')])
    if (s.error || a.error || r.error) return setMsg('No se pudieron cargar los datos.')
    setD({ shelters: s.data, alerts: a.data, reports: r.data })
  }, [])
  const uid = session?.user.id
  useEffect(() => {
    setRole(undefined)
    if (uid) db.from('profiles').select('role').eq('id', uid).maybeSingle().then(({ data }) => { setRole(data?.role ?? null); if (data) load() })
  }, [uid, load])

  async function run(query) {
    const { data, error } = await query.select()
    const ok = !error && data.length > 0
    setMsg(ok ? 'Guardado.' : 'No se guardó: ' + (error?.message || 'sin permiso o registro inexistente.'))
    if (ok) load()
    return ok
  }
  const update = (t, id, v) => run(db.from(t).update(v).eq('id', id))
  const create = table => async e => { e.preventDefault(); const f = e.target; if (await run(db.from(table).insert(values(f)))) f.reset() }

  if (!session) return <form onSubmit={async e => { e.preventDefault(); const { error } = await db.auth.signInWithPassword(values(e.target)); setMsg(error ? 'Correo o contraseña incorrectos.' : '') }}>
    <h1>Centro de operaciones</h1>
    <input name="email" type="email" placeholder="Correo" aria-label="Correo" required />
    <input name="password" type="password" placeholder="Contraseña" aria-label="Contraseña" required />
    <button>Entrar</button><p role="status">{msg}</p></form>
  const out = <button className="alt" onClick={() => db.auth.signOut()}>Cerrar sesión</button>
  if (!role) return <><p>{role === null ? 'Tu cuenta no tiene permisos de operación.' : 'Comprobando permisos…'}</p>{out}</>

  return <>
    <h1>Centro de operaciones</h1>{out}<p className="msg" role="status">{msg}</p>
    <h2>Nuevo albergue</h2>
    <form onSubmit={create('shelters')}>
      <input name="name" placeholder="Nombre" aria-label="Nombre" required />
      <input name="address" placeholder="Dirección" aria-label="Dirección" required />
      <input name="lat" type="number" step="any" min="32.2" max="32.7" placeholder="Latitud (32.5…)" aria-label="Latitud" required />
      <input name="lng" type="number" step="any" min="-117.3" max="-116.5" placeholder="Longitud (-117.0…)" aria-label="Longitud" required />
      <input name="capacity" type="number" min="1" placeholder="Capacidad" aria-label="Capacidad" required />
      <button>Guardar albergue</button></form>
    <ul className="list">{d.shelters.map(s => <li key={s.id + s.updated_at}>
      <div><h3>{s.name}</h3><small>Capacidad {s.capacity}. {s.verified ? 'Publicado' : 'Sin verificar (oculto al público)'}</small></div>
      <form onSubmit={e => { e.preventDefault(); update('shelters', s.id, values(e.target)) }}>
        <label>Ocupación<input name="occupancy" type="number" min="0" max={s.capacity} defaultValue={s.occupancy} required /></label>
        <label>Estado<select name="status" defaultValue={s.status}>{Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <button>Actualizar</button>
        <button type="button" className="alt" onClick={() => update('shelters', s.id, { verified: !s.verified })}>{s.verified ? 'Ocultar' : 'Verificar y publicar'}</button>
      </form></li>)}</ul>
    <h2>Nueva alerta</h2>
    <form onSubmit={create('alerts')}>
      <input name="title" placeholder="Título" aria-label="Título" required />
      <textarea name="body" placeholder="Qué pasa y qué hacer" aria-label="Mensaje" required />
      <input name="source" placeholder="Fuente oficial" aria-label="Fuente" required />
      <select name="level" aria-label="Nivel"><option value="info">Informativa</option><option value="precaucion">Precaución</option><option value="urgente">Urgente</option></select>
      <button>Guardar como borrador</button></form>
    <ul className="list">{d.alerts.map(a => <li key={a.id}><div><h3>{a.title}</h3><small>{a.active ? 'Publicada' : 'Borrador u oculta'}</small></div>
      <button onClick={() => confirm(a.active ? '¿Retirar esta alerta?' : '¿Confirmaste la fuente? Se publicará.') && update('alerts', a.id, { active: !a.active })}>{a.active ? 'Retirar' : 'Publicar'}</button></li>)}</ul>
    <h2>Reportes ciudadanos</h2><button className="alt" onClick={load}>Recargar</button>
    <ul className="list">{d.reports.map(r => <li key={r.id}><div><h3>{r.kind}: {r.location}</h3><p>{r.description}</p><small>{fecha(r.created_at)}</small></div>
      <select aria-label="Estado del reporte" value={r.status} onChange={e => update('citizen_reports', r.id, { status: e.target.value })}>{REP.map(x => <option key={x}>{x}</option>)}</select></li>)}</ul>
  </>
}
