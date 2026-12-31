import React, { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { db } from './db'
import Portal from './Portal'
import Admin from './Admin'
import './styles.css'

function useData() {
  const [data, set] = useState({ shelters: [], alerts: [], loading: true, error: '' })
  const load = useCallback(async () => {
    const [s, a] = await Promise.all([
      db.from('shelters').select('*').order('name'),
      db.from('alerts').select('*').order('created_at', { ascending: false })])
    const error = s.error || a.error
    set(d => error ? { ...d, loading: false, error: 'No se pudo actualizar. Revisa tu conexión; los datos pueden estar atrasados.' }
      : { shelters: s.data, alerts: a.data, loading: false, error: '' })
  }, [])
  useEffect(() => {
    load()
    const ch = db.channel('publico')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shelters' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alerts' }, load).subscribe()
    // Respaldo: RLS no avisa cuando un registro deja de ser visible
    const t = setInterval(load, 60000)
    return () => { clearInterval(t); db.removeChannel(ch) }
  }, [load])
  return { ...data, load }
}

function App() {
  const [hash, setHash] = useState(location.hash)
  useEffect(() => { const f = () => setHash(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const data = useData()
  return <>
    <a className="sos" href="tel:911">¿Emergencia? Llama al 911</a>
    <header><a href="#">Tijuana Alerta 664</a><a href={hash === '#operaciones' ? '#' : '#operaciones'}>{hash === '#operaciones' ? 'Portal ciudadano' : 'Operaciones'}</a></header>
    <main>{data.error && <p className="msg bad" role="alert">{data.error}</p>}
      {hash === '#operaciones' ? <Admin /> : <Portal {...data} />}</main>
  </>
}

createRoot(document.getElementById('root')).render(db ? <App /> :
  <main><h1>Falta conectar Supabase</h1><p>Copia .env.example como .env, pon tus claves y reinicia. <a href="tel:911">Emergencias: 911</a></p></main>)
