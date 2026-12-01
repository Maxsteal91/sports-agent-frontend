'use client'
import { useEffect, useState } from 'react'
import { fetchAPI } from '../lib/api'
import CampoAnalisi from './CampoAnalisi'
import { GRUPPI_SINTESI, valore, etichetta } from '../lib/sintesi'

// Confronto di 2-3 partite della nostra squadra (Stagione, "Confronta partite"): una colonna o un campo per partita.
//   Sintesi    le righe della sintesi a gruppi: noi (numero grande) e l'avversario di quella partita tra parentesi,
//              barra = confronto tra le partite, "di cui"; in fondo la Corsa (dati fisici Veo della nostra squadra)
//   Campo      un campo per partita (CampoAnalisi affiancati), stesso evento e stessa vista
//   Giocatori  giocatore x partita: minuti, l'evento scelto, km
// Colori: tinta della partita (bianco, giallo, verde, come i giocatori scelti); i punti restano nel colore della squadra.
export const COLORI_PARTITE = ['#FFFFFF', '#FDE047', '#4ADE80']
const NOI = '#00E5FF'
const CORSA = 'corsa'
const dec1 = x => x == null ? null : Number(x).toFixed(1).replace('.', ',')

export default function ConfrontoPartite({ tenant, partite, righe, n, noi, tab, tipo, setTipo, onApri, tipi, colConfig, punti, carica, tagLabel }) {
  const [gioc, setGioc] = useState({})      // match_name -> giocatori della partita (eventi, dati fisici, distinta)
  useEffect(() => {
    partite.filter(p => !gioc[p.match_name]).forEach(p =>
      fetchAPI(`/v2/analytics/${tenant}/giocatori/${p.match_name}`)
        .then(r => setGioc(g => ({ ...g, [p.match_name]: (r.data || []).filter(x => (x.team || '').toLowerCase() === n) })))
        .catch(() => setGioc(g => ({ ...g, [p.match_name]: [] }))))
  }, [partite.map(p => p.match_name).join(',')])

  const riga = (mn, et, nostra) => righe.find(r => r.match_name === mn && r.event_type === et && (r.team === n) === nostra)
  const val = (mn, et, k, nostra = true) => valore(riga(mn, et, nostra), k)
  const nome = p => `${p.casa ? '' : '@ '}${etichetta(p.avversario)}`

  if (tab === 'campo') return (
    <CampoAnalisi eventi={punti.filter(d => (d.team || '').toLowerCase() === n)} tipi={tipi} tipo={tipo} onTipo={setTipo}
      nomeTipo={tagLabel} caricamento={carica} colonne={colConfig[tipo] || []} affiancati conMenu
      lati={partite.map((p, i) => ({ label: `${nome(p)} ${p.gf}-${p.gs}`, corto: nome(p), colore: NOI, tinta: COLORI_PARTITE[i],
        appartiene: d => d.match_name === p.match_name }))}
      direzione={{ sinistra: { label: 'Avversari', colore: '#CC44FF' }, destra: { label: noi, colore: NOI } }} />
  )

  if (tab === 'giocatori') return <TabellaGiocatori partite={partite} gioc={gioc} tipi={tipi} tipo={tipo} setTipo={setTipo} tagLabel={tagLabel} nome={nome} />

  // sintesi: righe della sintesi a gruppi (anche le ammonizioni: in ogni partita ci sono per tutte e due le squadre)
  const corsa = p => {
    const pf = (gioc[p.match_name] || []).map(x => x.performance).filter(Boolean)
    if (!pf.length) return null
    const km = pf.reduce((s, x) => s + Number(x.distanza_km || 0), 0), min = pf.reduce((s, x) => s + Number(x.minuti || 0), 0)
    return { km, km90: min ? km * 90 / min : null, sprint: pf.reduce((s, x) => s + Number(x.sprint || 0), 0),
      alta: pf.reduce((s, x) => s + Number(x.corse_alta_intensita || 0), 0), vmax: Math.max(...pf.map(x => Number(x.velocita_massima_kmh || 0))) }
  }
  const dec = (x, k = 1) => x == null ? '–' : Number(x).toFixed(k).replace('.', ',')
  const VOCI_CORSA = [['Km di squadra', c => c.km, x => dec(x)], ["Km ogni 90' (media)", c => c.km90, x => dec(x)],
    ['Sprint', c => c.sprint, x => x], ['Alta intensità', c => c.alta, x => x], ['Velocità massima', c => c.vmax, x => `${dec(x)} km/h`]]
  const col = `200px repeat(${partite.length}, 1fr)`
  const cella = { padding: '6px 10px', borderTop: '1px solid rgba(255,255,255,0.05)' }
  const intestazione = (
    <div style={{ display: 'grid', gridTemplateColumns: col }}>
      <span />
      {partite.map((p, i) => (
        <div key={p.match_name} style={{ padding: '4px 10px' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 19, textTransform: 'uppercase', color: COLORI_PARTITE[i] }}>
            {nome(p)} <span style={{ marginLeft: 4 }}>{p.gf}-{p.gs}</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.dataBreve} · {p.casa ? 'casa' : 'fuori'}</div>
        </div>
      ))}
    </div>
  )
  const gruppo = t => <div style={{ fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.12em', padding: '14px 10px 4px',
    borderBottom: '1px solid var(--border)' }}>{t}</div>
  return (
    <div>
      {intestazione}
      {GRUPPI_SINTESI.map(([g, voci]) => (
        <div key={g}>
          {gruppo(g)}
          {voci.map(r => {
            const xs = partite.map(p => val(p.match_name, r.et, r.chiave)), mx = Math.max(1, ...xs)
            return (
              <div key={r.label} onClick={() => tipi.includes(r.et) && onApri(r.et)} title="Vedi sul campo, una partita per campo"
                style={{ display: 'grid', gridTemplateColumns: col, cursor: tipi.includes(r.et) ? 'pointer' : 'default' }}>
                <span style={{ ...cella, color: 'var(--text)', fontSize: 13.5 }}>{r.label}</span>
                {partite.map((p, i) => (
                  <div key={p.match_name} style={cella}>
                    <b style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: COLORI_PARTITE[i] }}>{xs[i]}</b>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 5 }}>({val(p.match_name, r.et, r.chiave, false)})</span>
                    <span style={{ display: 'inline-block', height: 6, borderRadius: 3, marginLeft: 8, verticalAlign: 'middle', opacity: 0.85,
                      width: Math.round(70 * xs[i] / mx), background: COLORI_PARTITE[i] }} />
                    {r.sub && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{r.sub((et, k) => val(p.match_name, et, k))}</div>}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      ))}
      {gruppo(<>Corsa <span style={{ textTransform: 'none', letterSpacing: 0 }}>· dati fisici Veo, solo {etichetta(noi)}</span></>)}
      {VOCI_CORSA.map(([l, f, fmt]) => (
        <div key={l} style={{ display: 'grid', gridTemplateColumns: col }}>
          <span style={{ ...cella, color: 'var(--text)', fontSize: 13.5 }}>{l}</span>
          {partite.map((p, i) => { const c = corsa(p); return (
            <div key={p.match_name} style={cella}>
              <b style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: COLORI_PARTITE[i] }}>{c ? fmt(f(c)) : '–'}</b>
            </div>
          ) })}
        </div>
      ))}
      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 10, lineHeight: 1.5 }}>
        Numero grande = {etichetta(noi)}, tra parentesi l'avversario di quella partita; barra = confronto tra le partite. Clic su una riga = il Campo di
        quell'evento, una partita per campo. Corsa: dati fisici Veo, sottostimati per i giocatori di cui Veo non ha letto il numero di maglia.
      </div>
    </div>
  )
}

// giocatore x partita: minuti (Veo), l'evento scelto (totale), km; righe = chi ha giocato almeno una delle partite
function TabellaGiocatori({ partite, gioc, tipi, tipo, setTipo, tagLabel, nome }) {
  // colonne per partita: Min + evento scelto + Km, oppure con "Corsa" i dati fisici (Km, Sprint, Vel. max)
  const [corsa, setCorsa] = useState(false)
  const vista = corsa ? CORSA : tipo
  const setVista = k => { if (k === CORSA) setCorsa(true); else { setCorsa(false); setTipo(k) } }
  const colonneP = corsa
    ? [['Min', x => x.minuti_giocati ?? x.performance?.minuti], ['Km', x => dec1(x.performance?.distanza_km)], ['Sprint', x => x.performance?.sprint], ['Vel. max', x => dec1(x.performance?.velocita_massima_kmh)]]
    : [['Min', x => x.minuti_giocati ?? x.performance?.minuti], [etichetta(tagLabel(tipo)), x => x.events?.[tipo]?.totale || null, true], ['Km', x => dec1(x.performance?.distanza_km)]]
  const nomi = {}
  for (const p of partite) for (const x of gioc[p.match_name] || []) if (x.nome_norm && /[A-Z]/.test(x.nome_norm)) nomi[x.nome_norm] = x.player
  const di = (mn, k) => (gioc[mn] || []).find(x => x.nome_norm === k)
  const giocati = x => Number(x?.minuti_giocati ?? x?.performance?.minuti ?? 0)
  const ordine = Object.keys(nomi).sort((a, b) => partite.reduce((s, p) => s + giocati(di(p.match_name, b)), 0)
    - partite.reduce((s, p) => s + giocati(di(p.match_name, a)), 0))
  const th = { fontSize: 10.5, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 500, padding: '5px 8px', textAlign: 'right' }
  const td = { padding: '6px 8px', textAlign: 'right', borderTop: '1px solid rgba(255,255,255,0.05)' }
  const sep = { borderLeft: '1px solid var(--border)' }
  const chip = on => ({ padding: '4px 10px', borderRadius: 6, fontSize: 12, cursor: 'pointer', background: on ? 'rgba(0,229,255,0.1)' : 'transparent',
    border: `1px solid ${on ? 'var(--primary)' : 'rgba(255,255,255,0.12)'}`, color: on ? 'var(--primary)' : '#64748B' })
  return (
    <div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {tipi.map(et => <button key={et} onClick={() => setVista(et)} style={chip(vista === et)}>{etichetta(tagLabel(et))}</button>)}
        <button onClick={() => setVista(CORSA)} style={chip(corsa)}>Corsa</button>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr>
              <th style={{ ...th, textAlign: 'left' }} />
              {partite.map((p, i) => <th key={p.match_name} colSpan={colonneP.length} style={{ ...th, ...sep, textAlign: 'center', color: COLORI_PARTITE[i], fontSize: 12 }}>{nome(p)} {p.gf}-{p.gs}</th>)}
            </tr>
            <tr>
              <th style={{ ...th, textAlign: 'left' }}>Giocatore</th>
              {partite.map(p => colonneP.map(([l], j) => <th key={`${p.match_name}${l}`} style={{ ...th, ...(j === 0 ? sep : {}) }}>{l}</th>))}
            </tr>
          </thead>
          <tbody>
            {ordine.map(k => (
              <tr key={k}>
                <td style={{ ...td, textAlign: 'left', whiteSpace: 'nowrap', color: 'var(--text)' }}>{nomi[k]}</td>
                {partite.map((p, i) => {
                  const x = di(p.match_name, k), pf = x?.performance
                  if (!x) return <td key={p.match_name} colSpan={colonneP.length} style={{ ...td, ...sep, textAlign: 'center', color: 'var(--text-muted)' }}>non ha giocato</td>
                  return colonneP.map(([l, f, forte], j) => (
                    <td key={`${i}${l}`} style={{ ...td, ...(j === 0 ? { ...sep, color: 'var(--text-muted)' } : {}),
                      ...(forte || (corsa && j > 0) ? { fontWeight: 700, color: COLORI_PARTITE[i] } : {}) }}>{f(x) ?? '·'}</td>
                  ))
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 10 }}>Minuti dalla distinta; km, sprint e velocità dai dati fisici Veo; l'evento (o la Corsa) si sceglie sopra.</div>
    </div>
  )
}
