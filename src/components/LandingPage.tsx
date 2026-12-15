import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { transcribeAudio } from '../api/stt'
import * as Sentry from '@sentry/react'
import { canRecordMeeting, getDictaphoneUnsupportedReason } from '../utils/mediaSupport'
import { getLimitReachedMessage, getRecordingStartError, NO_AUDIO_SHARED_MESSAGE, RECORDING_INTRO, RECORDING_STEPS } from '../utils/recordingErrors'
import { FREE_FEATURES, PRO_ANNUAL_MONTHLY_PRICE, PRO_ANNUAL_TOTAL, PRO_FEATURES, PRO_MONTHLY_PRICE } from '../content/offer'
import { keepDemoTranscript } from '../utils/demoTranscript'
import ReviewsSection from './ReviewsSection'
import FaqList from './FaqList'

const MAINTENANCE_MODE = false

const DEMO_MAX_MINUTES = 10

const ICON_STYLE = { width: '26px', height: '26px', stroke: '#34d399', fill: 'none', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function SpeakersIcon() {
  return (
    <svg viewBox="0 0 24 24" style={ICON_STYLE} aria-hidden="true">
      <circle cx="8" cy="8" r="3" />
      <path d="M2.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
      <path d="M15 4h6v5h-3l-2 2V9h-1z" />
    </svg>
  )
}

function AudioFileIcon() {
  return (
    <svg viewBox="0 0 24 24" style={ICON_STYLE} aria-hidden="true">
      <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13v3M12 11v7M15 13v3" />
    </svg>
  )
}

function ReportIcon() {
  return (
    <svg viewBox="0 0 24 24" style={ICON_STYLE} aria-hidden="true">
      <rect x="5" y="3" width="14" height="18" rx="1.5" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
  )
}

const valuePoints = [
  { icon: <SpeakersIcon />, title: 'Qui a dit quoi', body: 'Le texte sépare chaque intervenant. Vous retrouvez qui a décidé quoi.' },
  { icon: <AudioFileIcon />, title: 'Vos fichiers aussi', body: 'Un enregistrement sur votre téléphone ? Déposez le MP3, M4A ou WAV.' },
  { icon: <ReportIcon />, title: 'Un compte rendu à envoyer', body: 'Demandez un résumé et téléchargez-le en Word, prêt à envoyer.' },
]

// Encart sous une transcription de démo. La correction, la reformulation et le résumé sont
// disponibles en Free (10 par mois) : seul le compte rendu structuré porte le badge Pro.
function RefineHint() {
  return (
    <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.22)', borderRadius: '14px', padding: '14px 18px' }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: '14.5px', color: '#fff', marginBottom: '2px' }}>Affiner avec l'IA</div>
        <div style={{ fontSize: '13.5px', color: '#9ca3af', fontWeight: 500 }}>
          Corrigez, reformulez ou résumez le texte. Compte rendu structuré{' '}
          <span style={{ fontSize: '11px', background: '#10b981', color: '#fff', padding: '2px 7px', borderRadius: '6px', verticalAlign: 'middle' }}>Pro</span>
        </div>
      </div>
      <a href="#cta" style={{ background: '#10b981', color: '#fff', textDecoration: 'none', padding: '9px 16px', borderRadius: '10px', fontSize: '13.5px', fontWeight: 700, whiteSpace: 'nowrap' }}>Débloquer</a>
    </div>
  )
}

export default function LandingPage() {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [copied, setCopied] = useState(false)
  const [meta, setMeta] = useState('')

  const [demoRecording, setDemoRecording] = useState(false)
  const [demoElapsed, setDemoElapsed] = useState(0)
  const [demoAudioFile, setDemoAudioFile] = useState<File | null>(null)
  const [demoTranscript, setDemoTranscript] = useState<string | null>(null)
  const [demoLoading, setDemoLoading] = useState(false)
  const [demoError, setDemoError] = useState<string | null>(null)
  const [demoMicWarning, setDemoMicWarning] = useState<string | null>(null)
  // Message neutre (gris), par exemple après une annulation de la fenêtre de partage
  const [demoNotice, setDemoNotice] = useState<string | null>(null)
  const [demoUnsupportedReason] = useState(getDictaphoneUnsupportedReason)
  // Téléphone (pas de partage d'onglet) : on met en avant le dépôt de fichier
  const [canRecord] = useState(canRecordMeeting)
  const [showDemoGate, setShowDemoGate] = useState(false)

  const demoMediaRecorderRef = useRef<MediaRecorder | null>(null)
  const demoChunksRef = useRef<Blob[]>([])
  const demoTimerRef = useRef<number | null>(null)
  const demoDisplayStreamRef = useRef<MediaStream | null>(null)
  const demoMicStreamRef = useRef<MediaStream | null>(null)
  const demoAudioContextRef = useRef<AudioContext | null>(null)

  function cleanupDemoStreams() {
    demoDisplayStreamRef.current?.getTracks().forEach((t) => t.stop())
    demoMicStreamRef.current?.getTracks().forEach((t) => t.stop())
    demoAudioContextRef.current?.close()
    demoDisplayStreamRef.current = null
    demoMicStreamRef.current = null
    demoAudioContextRef.current = null
  }

  useEffect(() => {
    return () => {
      if (demoTimerRef.current !== null) clearInterval(demoTimerRef.current)
      cleanupDemoStreams()
    }
  }, [])

  function stopDemoRecording() {
    if (demoMediaRecorderRef.current && demoMediaRecorderRef.current.state !== 'inactive') {
      demoMediaRecorderRef.current.stop()
    }
    if (demoTimerRef.current !== null) {
      clearInterval(demoTimerRef.current)
      demoTimerRef.current = null
    }
    setDemoRecording(false)
  }

  async function startDemoRecording() {
    setDemoError(null)
    setDemoNotice(null)
    setDemoMicWarning(null)
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true })
      displayStream.getVideoTracks().forEach((track) => {
        track.stop()
        displayStream.removeTrack(track)
      })

      if (displayStream.getAudioTracks().length === 0) {
        displayStream.getTracks().forEach((t) => t.stop())
        setDemoError(NO_AUDIO_SHARED_MESSAGE)
        return
      }

      let micStream: MediaStream | null = null
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      } catch {
        setDemoMicWarning("Micro non autorisé. Seule la voix des autres participants sera enregistrée.")
      }

      const audioContext = new AudioContext()
      const destination = audioContext.createMediaStreamDestination()
      audioContext.createMediaStreamSource(displayStream).connect(destination)
      if (micStream) audioContext.createMediaStreamSource(micStream).connect(destination)

      demoDisplayStreamRef.current = displayStream
      demoMicStreamRef.current = micStream
      demoAudioContextRef.current = audioContext

      demoChunksRef.current = []
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg'
      const mediaRecorder = new MediaRecorder(destination.stream, { mimeType })
      demoMediaRecorderRef.current = mediaRecorder

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) demoChunksRef.current.push(e.data)
      }
      mediaRecorder.onstop = () => {
        const blob = new Blob(demoChunksRef.current, { type: mimeType })
        setDemoAudioFile(new File([blob], 'reunion.webm', { type: mimeType }))
        cleanupDemoStreams()
      }
      displayStream.getAudioTracks()[0].onended = () => stopDemoRecording()

      mediaRecorder.start(1000)
      setDemoAudioFile(null)
      setDemoTranscript(null)
      setDemoElapsed(0)
      setDemoRecording(true)

      let localElapsed = 0
      demoTimerRef.current = window.setInterval(() => {
        localElapsed += 1
        setDemoElapsed(localElapsed)
        if (localElapsed >= DEMO_MAX_MINUTES * 60) {
          stopDemoRecording()
          setDemoNotice(getLimitReachedMessage(`${DEMO_MAX_MINUTES} min`))
        }
      }, 1000)
    } catch (err) {
      const startError = getRecordingStartError(err)
      if (startError.kind === 'cancelled') {
        setDemoNotice(startError.message)
        return
      }
      if (startError.kind === 'other') {
        console.error("Démarrage de l'enregistrement impossible (démo)", err)
        Sentry.captureException(err)
      }
      setDemoError(startError.message)
    }
  }

  async function handleDemoTranscribe() {
    if (!demoAudioFile || demoLoading) return
    setDemoLoading(true)
    setDemoError(null)
    setDemoNotice(null)
    try {
      const text = await transcribeAudio(demoAudioFile)
      setDemoTranscript(text)
      keepDemoTranscript(text)
      setShowDemoGate(true)
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Erreur lors de la transcription')
    } finally {
      setDemoLoading(false)
    }
  }

  function handleDemoDownload() {
    if (!demoAudioFile) return
    const url = URL.createObjectURL(demoAudioFile)
    const a = document.createElement('a')
    a.href = url
    a.download = `reunion-${new Date().toISOString().slice(0, 10)}.webm`
    a.click()
    URL.revokeObjectURL(url)
  }

  function formatDemoTime(seconds: number): string {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0')
    const s = (seconds % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  function scrollToSection(e: React.MouseEvent, id: string) {
    e.preventDefault()
    const el = document.getElementById(id)
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 20, behavior: 'smooth' })
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) { setFile(f); setError(''); setResult('') }
  }

  function onDragOver(e: React.DragEvent) { e.preventDefault(); setDragging(true) }
  function onDragLeave(e: React.DragEvent) { e.preventDefault(); setDragging(false) }
  function onDrop(e: React.DragEvent) {
    e.preventDefault(); setDragging(false)
    const f = e.dataTransfer.files?.[0]
    if (f && f.type.startsWith('audio')) { setFile(f); setError(''); setResult('') }
    else setError('Merci de déposer un fichier audio.')
  }

  async function onTranscribe() {
    if (!file || loading) return
    setLoading(true); setError(''); setResult('')
    const t0 = Date.now()
    try {
      const text = await transcribeAudio(file)
      setResult(text)
      setMeta(((Date.now() - t0) / 1000).toFixed(1) + 's')
      keepDemoTranscript(text)
      setShowDemoGate(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la transcription')
    } finally {
      setLoading(false)
    }
  }

  function onCopy() {
    if (result && navigator.clipboard) navigator.clipboard.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div style={{ background: '#030712', color: '#e5e7eb', fontFamily: "'Manrope', sans-serif", minHeight: '100vh', overflowX: 'hidden', position: 'relative' }}>
      {MAINTENANCE_MODE && (
        <div className="w-full bg-amber-400 text-black text-sm font-medium py-2 px-4 text-center">
          🔧 Maintenance en cours — les transcriptions sont temporairement indisponibles. Merci pour votre patience.
        </div>
      )}
      <Helmet>
        <title>Voclaire · Enregistrez vos réunions, récupérez le compte rendu</title>
        <meta name="description" content="Enregistrez une réunion Teams, Zoom, Meet ou WhatsApp depuis votre navigateur, sans robot dans l'appel. Gratuit pour commencer." />
      </Helmet>

      {/* ambient glow */}
      <div style={{ position: 'absolute', top: '-220px', left: '50%', transform: 'translateX(-50%)', width: '900px', height: '600px', background: 'radial-gradient(ellipse at center, rgba(16,185,129,0.22), transparent 60%)', pointerEvents: 'none', filter: 'blur(20px)', zIndex: 0 }} />

      {/* NAV */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 50, backdropFilter: 'blur(12px)', background: 'rgba(3,7,18,0.72)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex-wrap gap-y-3" style={{ maxWidth: '1140px', margin: '0 auto', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img src="/voclaire-logo-icon-wave.png" alt="voclaire" style={{ height: '30px', width: 'auto' }} />
            <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '19px', letterSpacing: '-0.02em', color: '#fff' }}>voclaire</span>
          </div>
          <div className="flex-wrap justify-center gap-3 sm:gap-5" style={{ display: 'flex', alignItems: 'center' }}>
            <a href="#pricing" style={{ color: '#9ca3af', textDecoration: 'none', fontSize: '14.5px', fontWeight: 500 }}>Tarifs</a>
            <Link to="/login" style={{ color: '#9ca3af', textDecoration: 'none', fontSize: '14.5px', fontWeight: 500 }}>Se connecter</Link>
            <Link to="/register" style={{ background: '#10b981', color: '#fff', textDecoration: 'none', padding: '9px 18px', borderRadius: '10px', fontSize: '14.5px', fontWeight: 600, boxShadow: '0 4px 14px rgba(16,185,129,0.35)' }}>S'inscrire</Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section style={{ position: 'relative', zIndex: 1, maxWidth: '880px', margin: '0 auto', padding: '96px 24px 60px', textAlign: 'center' }}>
        <h1 className="text-[34px] md:text-[60px]" style={{ fontFamily: "'Sora', sans-serif", fontWeight: 800, lineHeight: 1.04, letterSpacing: '-0.03em', color: '#fff', margin: '0 0 22px' }}>
          Enregistrez votre réunion.<br />
          <span style={{ background: 'linear-gradient(120deg,#34d399,#10b981)', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Récupérez le compte rendu.</span>
        </h1>
        <p style={{ fontSize: '19px', lineHeight: 1.6, color: '#9ca3af', maxWidth: '560px', margin: '0 auto 38px', fontWeight: 500 }}>
          Teams, Zoom, Google Meet, WhatsApp : tout s'enregistre depuis votre navigateur, sans robot dans l'appel.
        </p>
        <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', alignItems: 'center', flexWrap: 'wrap' }}>
          <a
            href={canRecord ? '#demo' : '#depot'}
            onClick={(e) => scrollToSection(e, canRecord ? 'demo' : 'depot')}
            style={{ background: '#10b981', color: '#fff', textDecoration: 'none', padding: '15px 30px', borderRadius: '12px', fontSize: '16px', fontWeight: 700, boxShadow: '0 8px 28px rgba(16,185,129,0.45)', display: 'inline-flex', alignItems: 'center', gap: '9px' }}
          >
            {canRecord ? 'Enregistrer une réunion gratuitement' : 'Transcrire un fichier audio'} <span style={{ fontSize: '18px', lineHeight: 1 }}>↓</span>
          </a>
          {canRecord && (
            <a href="#depot" onClick={(e) => scrollToSection(e, 'depot')} style={{ color: '#e5e7eb', textDecoration: 'none', padding: '15px 24px', borderRadius: '12px', fontSize: '16px', fontWeight: 600, border: '1px solid rgba(255,255,255,0.12)' }}>
              J'ai déjà un fichier audio
            </a>
          )}
        </div>
        <p style={{ fontSize: '13.5px', color: '#6b7280', marginTop: '22px', fontWeight: 500 }}>Sans carte bancaire.</p>
      </section>

      {/* 3 BLOCS */}
      <section style={{ position: 'relative', zIndex: 1, maxWidth: '1040px', margin: '0 auto', padding: '0 24px 60px' }}>
        <div className="grid grid-cols-1 sm:grid-cols-3" style={{ gap: '20px' }}>
          {valuePoints.map(point => (
            <div key={point.title} style={{ background: 'linear-gradient(180deg,rgba(255,255,255,0.03),transparent)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '18px', padding: '24px', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>{point.icon}</div>
              <div style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '16px', color: '#fff', marginBottom: '6px' }}>{point.title}</div>
              <div style={{ fontSize: '14px', lineHeight: 1.5, color: '#9ca3af', fontWeight: 500 }}>{point.body}</div>
            </div>
          ))}
        </div>
      </section>

      {/* DEMO DICTAPHONE */}
      <section id="demo" style={{ position: 'relative', zIndex: 1, maxWidth: '760px', margin: '0 auto', padding: '40px 24px 60px' }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h2 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '34px', letterSpacing: '-0.02em', color: '#fff', margin: 0 }}>Essayez maintenant, sans compte ({DEMO_MAX_MINUTES} min)</h2>
        </div>

        <div style={{ background: 'linear-gradient(180deg,#0b1020,#080b16)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px', padding: '28px', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>
          {!canRecord ? (
            <div style={{ textAlign: 'center', fontSize: '14px', color: '#9ca3af', fontWeight: 500 }}>
              Pour enregistrer une réunion, ouvrez Voclaire sur ordinateur.
            </div>
          ) : demoUnsupportedReason ? (
            <div style={{ textAlign: 'center', padding: '34px 24px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)' }}>
              <div style={{ fontSize: '14px', color: '#9ca3af', fontWeight: 500 }}>{demoUnsupportedReason}</div>
            </div>
          ) : (
          <>
          {!demoRecording && !demoAudioFile && (
            <div style={{ textAlign: 'center', padding: '34px 24px', borderRadius: '16px', border: '1.5px dashed rgba(16,185,129,0.4)', background: 'rgba(16,185,129,0.04)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(16,185,129,0.16)', border: '1px solid rgba(16,185,129,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                <span style={{ width: '18px', height: '18px', borderRadius: '999px', background: '#ef4444', display: 'block' }} />
              </div>
              <div style={{ fontWeight: 700, fontSize: '15px', color: '#fff', marginBottom: '6px' }}>
                {RECORDING_INTRO}
              </div>
              <ol style={{ display: 'inline-block', textAlign: 'left', fontSize: '14px', color: '#9ca3af', fontWeight: 500, margin: '0 0 18px', paddingLeft: '20px', lineHeight: 1.6 }}>
                {RECORDING_STEPS.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <button
                onClick={startDemoRecording}
                style={{ padding: '13px 26px', borderRadius: '12px', border: 'none', fontFamily: "'Manrope', sans-serif", fontSize: '15px', fontWeight: 700, cursor: 'pointer', background: '#10b981', color: '#fff', boxShadow: '0 8px 24px rgba(16,185,129,0.4)' }}
              >
                Démarrer l'enregistrement
              </button>
            </div>
          )}

          {demoRecording && (
            <div style={{ textAlign: 'center', padding: '34px 24px', borderRadius: '16px', border: '1.5px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.06)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '14px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '999px', background: '#ef4444', display: 'inline-block', animation: 'vc-pulse 1.2s ease-in-out infinite' }} />
                <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '26px', color: '#fff', letterSpacing: '0.02em' }}>{formatDemoTime(demoElapsed)}</span>
              </div>
              {DEMO_MAX_MINUTES * 60 - demoElapsed <= 120 && DEMO_MAX_MINUTES * 60 - demoElapsed > 0 && (
                <div style={{ fontSize: '13px', color: '#fca5a5', fontWeight: 600, marginBottom: '14px' }}>
                  Limite atteinte dans {Math.ceil((DEMO_MAX_MINUTES * 60 - demoElapsed) / 60)} min
                </div>
              )}
              <button
                onClick={stopDemoRecording}
                style={{ padding: '13px 26px', borderRadius: '12px', border: 'none', fontFamily: "'Manrope', sans-serif", fontSize: '15px', fontWeight: 700, cursor: 'pointer', background: '#ef4444', color: '#fff', boxShadow: '0 8px 24px rgba(239,68,68,0.35)' }}
              >
                Arrêter
              </button>
            </div>
          )}

          {!demoRecording && demoAudioFile && (
            <div style={{ padding: '24px', borderRadius: '16px', border: '1px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.04)' }}>
              <div style={{ fontSize: '14px', color: '#e5e7eb', fontWeight: 600, marginBottom: '4px' }}>
                Enregistrement prêt · {formatDemoTime(demoElapsed)}
              </div>
              <div style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 500, marginBottom: '18px' }}>
                {Math.round(demoAudioFile.size / 1024)} Ko
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={handleDemoTranscribe}
                  disabled={demoLoading}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '13px', borderRadius: '12px', border: 'none', fontFamily: "'Manrope', sans-serif", fontSize: '15px', fontWeight: 700, cursor: demoLoading ? 'not-allowed' : 'pointer', background: demoLoading ? 'rgba(16,185,129,0.4)' : '#10b981', color: '#fff', boxShadow: demoLoading ? 'none' : '0 8px 24px rgba(16,185,129,0.4)' }}
                >
                  {demoLoading && (
                    <span style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '999px', display: 'inline-block', animation: 'vc-spin 0.7s linear infinite' }} />
                  )}
                  {demoLoading ? 'Transcription en cours…' : 'Transcrire maintenant'}
                </button>
                <button
                  onClick={handleDemoDownload}
                  style={{ padding: '13px 20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)', fontFamily: "'Manrope', sans-serif", fontSize: '15px', fontWeight: 600, cursor: 'pointer', background: 'transparent', color: '#e5e7eb' }}
                >
                  Télécharger l'audio
                </button>
              </div>
            </div>
          )}

          {demoMicWarning && (
            <div style={{ marginTop: '14px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#fbbf24', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 500 }}>
              {demoMicWarning}
            </div>
          )}

          {demoNotice && (
            <div style={{ marginTop: '14px', color: '#9ca3af', fontSize: '14px', fontWeight: 500, textAlign: 'center' }}>
              {demoNotice}
            </div>
          )}

          {demoError && (
            <div style={{ marginTop: '14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 500 }}>
              {demoError}
            </div>
          )}

          {demoTranscript && (
            <div style={{ marginTop: '22px', animation: 'vc-fadeup 0.4s ease' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '999px', background: '#22c55e', display: 'inline-block' }} />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#e5e7eb', letterSpacing: '0.02em' }}>Transcription</span>
                </div>
              </div>
              <div style={{ background: '#05070f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', padding: '18px 20px', fontSize: '15.5px', lineHeight: 1.7, color: '#d1d5db', fontWeight: 500, whiteSpace: 'pre-wrap' }}>{demoTranscript}</div>
              <RefineHint />
            </div>
          )}

          </>
          )}
        </div>
      </section>

      {/* DEMO FICHIER */}
      <section id="depot" style={{ position: 'relative', zIndex: 1, maxWidth: '760px', margin: '0 auto', padding: '0 24px 90px' }}>
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '22px', color: '#fff', margin: 0 }}>Ou déposez un fichier audio ici.</h3>
        </div>

        <div style={{ background: 'linear-gradient(180deg,#0b1020,#080b16)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px', padding: '28px', boxShadow: '0 24px 60px rgba(0,0,0,0.5)' }}>

          {/* dropzone */}
          <label htmlFor="vc-file" onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}
            style={{ display: 'block', textAlign: 'center', padding: '34px 24px', borderRadius: '16px', border: `1.5px dashed ${dragging ? '#34d399' : 'rgba(16,185,129,0.4)'}`, background: dragging ? 'rgba(16,185,129,0.1)' : 'rgba(16,185,129,0.04)', cursor: 'pointer', transition: 'all 0.2s' }}>
            <input id="vc-file" type="file" accept="audio/*" onChange={onFileChange} style={{ display: 'none' }} />
            <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(16,185,129,0.16)', border: '1px solid rgba(16,185,129,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '20px' }}>
                {[8, 16, 11, 18, 7].map((h, i) => (
                  <span key={i} style={{ width: '3px', height: `${h}px`, background: '#34d399', borderRadius: '2px', display: 'block' }} />
                ))}
              </div>
            </div>
            <div style={{ fontWeight: 700, fontSize: '16px', color: '#fff', marginBottom: '5px' }}>
              {file ? file.name : (dragging ? 'Déposez le fichier ici' : 'Déposez un fichier audio')}
            </div>
            <div style={{ fontSize: '14px', color: '#9ca3af', fontWeight: 500 }}>
              {file ? `${Math.round(file.size / 1024)} Ko · prêt à transcrire` : 'ou cliquez pour parcourir · MP3, WAV, M4A…'}
            </div>
          </label>

          <button onClick={onTranscribe} disabled={!file || loading}
            style={{ marginTop: '18px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '15px', borderRadius: '13px', border: 'none', fontFamily: "'Manrope', sans-serif", fontSize: '16px', fontWeight: 700, cursor: (!file || loading) ? 'not-allowed' : 'pointer', background: (!file || loading) ? 'rgba(16,185,129,0.4)' : '#10b981', color: '#fff', transition: 'background 0.2s', boxShadow: (!file || loading) ? 'none' : '0 8px 24px rgba(16,185,129,0.4)' }}>
            {loading && (
              <span style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '999px', display: 'inline-block', animation: 'vc-spin 0.7s linear infinite' }} />
            )}
            {loading ? 'Transcription en cours…' : 'Transcrire'}
          </button>

          {error && (
            <div style={{ marginTop: '14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 500 }}>{error}</div>
          )}

          {result && (
            <div style={{ marginTop: '22px', animation: 'vc-fadeup 0.4s ease' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ width: '7px', height: '7px', borderRadius: '999px', background: '#22c55e', display: 'inline-block' }} />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#e5e7eb', letterSpacing: '0.02em' }}>Transcription</span>
                  {meta && <span style={{ fontSize: '12px', color: '#6b7280', fontWeight: 600 }}>· {meta}</span>}
                </div>
                <button onClick={onCopy} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#6ee7b7', padding: '6px 12px', borderRadius: '9px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}>
                  {copied ? 'Copié ✓' : 'Copier'}
                </button>
              </div>
              <div style={{ background: '#05070f', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '14px', padding: '18px 20px', fontSize: '15.5px', lineHeight: 1.7, color: '#d1d5db', fontWeight: 500, whiteSpace: 'pre-wrap' }}>{result}</div>
              <RefineHint />
            </div>
          )}
        </div>
      </section>

      {/* Fenêtre après une démo (enregistrement ou fichier) */}
      {showDemoGate && (
        <>
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000 }} />
          <div
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 1000,
              width: 'min(420px, calc(100vw - 32px))',
              background: '#080b16',
              border: '1px solid rgba(16,185,129,0.3)',
              borderRadius: '20px',
              padding: '32px 28px',
              textAlign: 'center',
              boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ fontFamily: "'Sora', sans-serif", fontSize: '22px', fontWeight: 800, color: '#fff', marginBottom: '10px' }}>
              Votre transcription est prête.
            </div>
            <div style={{ fontSize: '14.5px', color: '#9ca3af', fontWeight: 500, lineHeight: 1.6, marginBottom: '26px' }}>
              Créez votre compte pour transcrire vos propres réunions. 4 h de réunions par mois offertes. Sans carte bancaire.
            </div>
            <Link
              to="/register"
              style={{ display: 'block', background: '#10b981', color: '#fff', textDecoration: 'none', padding: '14px', borderRadius: '12px', fontSize: '15px', fontWeight: 700, boxShadow: '0 8px 24px rgba(16,185,129,0.4)', marginBottom: '14px' }}
            >
              Créer mon compte gratuit
            </Link>
            <Link
              to="/login"
              style={{ display: 'block', color: '#d1d5db', textDecoration: 'none', fontSize: '14px', fontWeight: 600, marginBottom: '18px' }}
            >
              J'ai déjà un compte
            </Link>
            <button
              onClick={() => setShowDemoGate(false)}
              style={{ background: 'transparent', border: 'none', color: '#6b7280', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer', textDecoration: 'underline' }}
            >
              Non merci, voir quand même
            </button>
          </div>
        </>
      )}

      {/* PRICING */}
      <section id="pricing" style={{ position: 'relative', zIndex: 1, maxWidth: '920px', margin: '0 auto', padding: '50px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: '46px' }}>
          <h2 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '34px', letterSpacing: '-0.02em', color: '#fff', margin: '0 0 10px' }}>Tarifs</h2>
          <p style={{ color: '#9ca3af', fontSize: '16px', margin: 0, fontWeight: 500 }}>Sans engagement.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2" style={{ gap: '20px', alignItems: 'stretch' }}>
          <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '22px', padding: '34px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '21px', color: '#fff' }}>Free</div>
            <div style={{ margin: '18px 0 24px' }}>
              <span style={{ fontFamily: "'Sora', sans-serif", fontSize: '46px', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em' }}>0 €</span>
            </div>
            <div style={{ flex: 1 }}>
              {FREE_FEATURES.map(f => (
                <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '7px 0' }}>
                  <span style={{ color: '#22c55e' }}>✓</span>
                  <span style={{ fontSize: '14.5px', color: '#d1d5db', fontWeight: 500 }}>{f}</span>
                </div>
              ))}
            </div>
            <Link
              to="/register"
              style={{ marginTop: '24px', textAlign: 'center', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', textDecoration: 'none', padding: '13px', borderRadius: '12px', fontWeight: 700, fontSize: '15px', display: 'block' }}
            >
              Commencer gratuitement
            </Link>
          </div>
          <div style={{ background: 'linear-gradient(180deg,rgba(16,185,129,0.16),rgba(16,185,129,0.04))', border: '1px solid rgba(16,185,129,0.45)', borderRadius: '22px', padding: '34px', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 50px rgba(16,185,129,0.18)' }}>
            <div style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '21px', color: '#fff' }}>Pro</div>
            <div style={{ margin: '18px 0 4px', display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{ fontFamily: "'Sora', sans-serif", fontSize: '46px', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em' }}>{PRO_MONTHLY_PRICE}</span>
              <span style={{ color: '#6ee7b7', fontSize: '15px', fontWeight: 600 }}>/mois</span>
            </div>
            <div style={{ fontSize: '13px', color: '#34d399', fontWeight: 600, marginBottom: '24px' }}>ou {PRO_ANNUAL_MONTHLY_PRICE}/mois, facturé {PRO_ANNUAL_TOTAL} par an</div>
            <div style={{ flex: 1 }}>
              {PRO_FEATURES.map(f => (
                <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '7px 0' }}>
                  <span style={{ color: '#34d399' }}>✓</span>
                  <span style={{ fontSize: '14.5px', color: '#d1fae5', fontWeight: 500 }}>{f}</span>
                </div>
              ))}
            </div>
            <Link
              to="/pricing"
              style={{ marginTop: '24px', textAlign: 'center', background: '#10b981', color: '#fff', textDecoration: 'none', padding: '13px', borderRadius: '12px', fontWeight: 700, fontSize: '15px', boxShadow: '0 8px 24px rgba(16,185,129,0.4)', display: 'block' }}
            >
              Passer au Pro
            </Link>
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <ReviewsSection />

      {/* FAQ */}
      <section style={{ position: 'relative', zIndex: 1, maxWidth: '760px', margin: '0 auto', padding: '50px 24px', background: '#080b16' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h2 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '34px', letterSpacing: '-0.02em', color: '#fff', margin: 0 }}>Questions fréquentes</h2>
        </div>
        <FaqList />
      </section>

      {/* FINAL CTA */}
      <section id="cta" style={{ position: 'relative', zIndex: 1, maxWidth: '1040px', margin: '60px auto 0', padding: '0 24px 90px' }}>
        <div style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(140deg,#08160f,#04100a)', border: '1px solid rgba(16,185,129,0.35)', borderRadius: '26px', padding: '64px 40px', textAlign: 'center' }}>
          <div style={{ position: 'absolute', bottom: '-160px', left: '50%', transform: 'translateX(-50%)', width: '700px', height: '400px', background: 'radial-gradient(ellipse at center, rgba(16,185,129,0.3), transparent 65%)', pointerEvents: 'none' }} />
          <div style={{ position: 'relative' }}>
            <h2 className="text-[30px] md:text-[42px]" style={{ fontFamily: "'Sora', sans-serif", fontWeight: 800, letterSpacing: '-0.03em', color: '#fff', margin: '0 0 30px' }}>Votre prochaine réunion, sans prendre de notes.</h2>
            <Link
              to="/register"
              style={{ background: '#10b981', color: '#fff', textDecoration: 'none', padding: '16px 36px', borderRadius: '13px', fontSize: '17px', fontWeight: 700, boxShadow: '0 10px 32px rgba(16,185,129,0.5)', display: 'inline-block' }}
            >
              Créer mon compte gratuit
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{ position: 'relative', zIndex: 1, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '28px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
              <img src="/voclaire-logo-icon-wave.png" alt="voclaire" style={{ height: '22px', width: 'auto' }} />
              <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, color: '#fff', fontSize: '15px' }}>voclaire</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 12px', fontSize: '13px', color: '#9ca3af' }}>
              <Link to="/mentions-legales" style={{ color: '#9ca3af', textDecoration: 'none' }}>Mentions légales</Link>
              <Link to="/politique-de-confidentialite" style={{ color: '#9ca3af', textDecoration: 'none' }}>Confidentialité</Link>
              <Link to="/cgu" style={{ color: '#9ca3af', textDecoration: 'none' }}>CGU</Link>
              <Link to="/cgv" style={{ color: '#9ca3af', textDecoration: 'none' }}>CGV</Link>
              {/* <Link to="/login" style={{ color: '#9ca3af', textDecoration: 'none' }}>Connexion</Link>
              <Link to="/register" style={{ color: '#9ca3af', textDecoration: 'none' }}>S'inscrire</Link> */}
            </div>
            <div style={{ fontSize: '13.5px', color: '#6b7280', fontWeight: 500 }}>© 2026 voclaire</div>
          </div>
        </div>
      </footer>
    </div>
  )
}
