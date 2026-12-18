import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { Certificate as Cert } from '../../../shared/types'
import { getCertificate } from '../api/client'
import './certificate.css'

const LEAF = (
  <>
    <path d="M8 92 C 8 40, 40 8, 92 8 C 92 60, 60 92, 8 92 Z" fill="#e8f4ec" stroke="#1b7f4b" strokeWidth="2" />
    <path d="M8 92 L 70 30" stroke="#1b7f4b" strokeWidth="2" fill="none" />
    <path d="M30 70 L 30 52 M45 55 L 45 38 M58 42 L 60 28 M38 62 L 54 62 M52 48 L 68 48" stroke="#1b7f4b" strokeWidth="1.5" fill="none" />
  </>
)

// 401000 ms → "6 min 41 s"
const fmtDuration = (ms: number) => {
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)} min ${s % 60} s`
}
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' })

export default function Certificate() {
  const { code = '' } = useParams()
  return <CertificateView key={code} code={code} />
}

function CertificateView({ code }: { code: string }) {
  const [cert, setCert] = useState<Cert | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let live = true
    getCertificate(code).then(value => { if (live) setCert(value) }).catch(() => { if (live) setError(true) })
    return () => { live = false }
  }, [code])

  if (error) return <p className="cert-msg">Certificato non trovato o non valido</p>
  if (!cert) return <p className="cert-msg">Caricamento…</p>

  return (
    <div className="cert-page">
      <div className="cert-foglio">
        <div className="cert-cornice" />
        <svg className="cert-foglia tl" viewBox="0 0 100 100" aria-hidden="true">{LEAF}</svg>
        <svg className="cert-foglia br" viewBox="0 0 100 100" aria-hidden="true">{LEAF}</svg>

        <div className="cert-contenuto">
          <div className="cert-marchio">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="5" fill="#b8913a" />
              <g stroke="#1b7f4b" strokeWidth="2" strokeLinecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" /></g>
            </svg>
            CLAUDERS
          </div>

          <h1 className="cert-titolo">Certificato di Competenza</h1>
          <div className="cert-sottotitolo">Prova pratica superata</div>

          <div className="cert-attesta">Si attesta che</div>
          <div className="cert-nome">{cert.candidate_name}</div>

          <div className="cert-motivo">
            ha superato la prova pratica a tempo
            <div className="cert-test">{cert.test_title}</div>
            proposta da <b>{cert.company_name}</b>.
          </div>

          <div className="cert-dati">
            <div className="cert-dato"><div className="cert-valore">{cert.score}%</div><div className="cert-etichetta">Punteggio</div></div>
            <div className="cert-dato"><div className="cert-valore">{cert.pass_score}%</div><div className="cert-etichetta">Soglia</div></div>
            {cert.duration_ms !== null && (
              <div className="cert-dato"><div className="cert-valore">{fmtDuration(cert.duration_ms)}</div><div className="cert-etichetta">Tempo impiegato</div></div>
            )}
            <div className="cert-dato"><div className="cert-valore">{fmtDate(cert.issued_at)}</div><div className="cert-etichetta">Data di rilascio</div></div>
          </div>

          <div className="cert-piede">
            <div className="cert-firma">
              <div className="cert-riga" />
              <div className="cert-chi">{cert.company_name}</div>
              Azienda che ha proposto la prova
            </div>

            <div>
              <svg className="cert-sigillo" viewBox="0 0 120 120" aria-label="Sigillo CLAUDERS">
                <defs><path id="cert-giro" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" /></defs>
                <circle cx="60" cy="60" r="56" fill="#fff" stroke="#b8913a" strokeWidth="3" />
                <circle cx="60" cy="60" r="50" fill="#1b7f4b" />
                <circle cx="60" cy="60" r="34" fill="none" stroke="#e8f4ec" strokeWidth="1" strokeDasharray="2 3" />
                <text fontFamily="Segoe UI, Arial" fontSize="9" fontWeight="700" fill="#e8f4ec" letterSpacing="2.2">
                  <textPath href="#cert-giro">COMPETENZA VERIFICATA • CLAUDERS • </textPath>
                </text>
                <path d="M45 61 L 55 71 L 76 49" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>

            <div className="cert-verifica">
              Codice certificato<br />
              <code>{cert.code}</code><br />
              Verifica: <code>{location.origin}/cert/{cert.code}</code><br />
              {cert.co2_g !== null && (
                <span className="cert-green">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="#b8913a" /></svg>
                  Emissioni stimate nella simulazione · {cert.co2_g} g CO₂
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="cert-azioni"><button onClick={() => window.print()}>Scarica PDF</button></div>
    </div>
  )
}
