import { useEffect, useRef, useState } from 'react'
import { transcribeAudio } from '../api/transcriptions'
import * as Sentry from '@sentry/react'
import { getDictaphoneUnsupportedReason } from '../utils/mediaSupport'
import { getLimitReachedMessage, getRecordingStartError, MONTH_LIMIT_REACHED_MESSAGE, NO_AUDIO_SHARED_MESSAGE, RECORDING_INTRO, RECORDING_STEPS } from '../utils/recordingErrors'
import type { TranscriptionOut } from '../types/transcription'

interface DictaphoneProps {
  // Appelé dès que l'enregistrement est envoyé (statut « processing ») : la page affiche
  // la transcription dans l'historique et suit son avancement.
  onStarted: (t: TranscriptionOut) => void
  maxSeconds: number
  // Temps d'enregistrement restant ce mois-ci (Free). null : inconnu (échec de l'appel) ou Pro,
  // la limite reste alors maxSeconds.
  monthRemainingSeconds: number | null
}

// Débit Opus visé : largement suffisant pour de la voix (2 h ≈ 29 Mo au lieu de ≈ 115 Mo
// avec le débit par défaut du navigateur).
const AUDIO_BITS_PER_SECOND = 32000

// L'arrêt automatique se fait STOP_MARGIN_SECONDS avant maxSeconds : la durée réelle du
// fichier, mesurée par ffmpeg côté backend, peut dépasser le temps affiché ici (démarrage
// du MediaRecorder, dernier morceau en cours). Sans marge, un enregistrement coupé pile
// à la limite risquerait d'être refusé (quota_exceeded). Le libellé affiché reste maxSeconds.
const STOP_MARGIN_SECONDS = 5

// Quand c'est le temps restant du mois qui limite, la marge est plus large : le backend
// refuse l'audio si sa durée réelle dépasse le quota, et 5 s ne suffisent pas.
const MONTH_STOP_MARGIN_SECONDS = 30

interface StopPlan {
  atSeconds: number
  byMonth: boolean
}

// Point d'arrêt automatique : le plus tôt entre la durée maximale et le temps restant du mois
function computeStopPlan(maxSeconds: number, monthRemainingSeconds: number | null): StopPlan {
  const itemStop = maxSeconds - STOP_MARGIN_SECONDS
  if (monthRemainingSeconds === null) return { atSeconds: itemStop, byMonth: false }
  const monthStop = monthRemainingSeconds - MONTH_STOP_MARGIN_SECONDS
  return monthStop < itemStop ? { atSeconds: monthStop, byMonth: true } : { atSeconds: itemStop, byMonth: false }
}

export default function Dictaphone({ onStarted, maxSeconds, monthRemainingSeconds }: DictaphoneProps) {
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  // true dès que l'enregistrement terminé a été envoyé au backend (upload + confirm réussis)
  const [uploaded, setUploaded] = useState(false)
  // Moins d'une minute restante compte comme 0 (le parent l'arrondit déjà) : « Démarrer » désactivé
  const monthExhausted = monthRemainingSeconds !== null && monthRemainingSeconds <= MONTH_STOP_MARGIN_SECONDS
  // Point d'arrêt figé au démarrage : ref pour le minuteur, state pour l'affichage
  const [stopPlan, setStopPlan] = useState<StopPlan>(() => computeStopPlan(maxSeconds, monthRemainingSeconds))
  const stopPlanRef = useRef<StopPlan>(stopPlan)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [micWarning, setMicWarning] = useState<string | null>(null)
  // Message neutre (gris) : annulation de la fenêtre de partage, ou arrêt à la durée maximale
  const [notice, setNotice] = useState<string | null>(null)
  const [unsupportedReason] = useState(getDictaphoneUnsupportedReason)
  const [numSpeakers, setNumSpeakers] = useState('')

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | null>(null)
  const startedAtRef = useRef<number | null>(null)
  const displayStreamRef = useRef<MediaStream | null>(null)
  const micStreamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)

  function cleanupStreams() {
    displayStreamRef.current?.getTracks().forEach((t) => t.stop())
    micStreamRef.current?.getTracks().forEach((t) => t.stop())
    audioContextRef.current?.close()
    displayStreamRef.current = null
    micStreamRef.current = null
    audioContextRef.current = null
  }

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearInterval(timerRef.current)
      cleanupStreams()
    }
  }, [])

  // Demande confirmation avant de fermer ou recharger l'onglet tant qu'un enregistrement
  // est en cours, ou terminé mais pas encore envoyé (l'audio n'existe qu'en mémoire).
  // Le cleanup retire l'écouteur à l'arrêt protégé, après l'envoi et au démontage.
  const shouldProtectTab = recording || (audioFile !== null && !uploaded)
  useEffect(() => {
    if (!shouldProtectTab) return
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = '' // anciens navigateurs Chromium
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [shouldProtectTab])

  // Temps écoulé calculé depuis l'heure de départ, et non en comptant les tops du
  // setInterval : Chrome ralentit les minuteurs d'un onglet en arrière-plan (cas
  // habituel pendant une visio), le compteur prendrait alors du retard.
  function getElapsedSeconds(): number {
    if (startedAtRef.current === null) return 0
    return Math.floor((Date.now() - startedAtRef.current) / 1000)
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    if (timerRef.current !== null) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (startedAtRef.current !== null) {
      setElapsed(Math.min(getElapsedSeconds(), stopPlanRef.current.atSeconds))
      startedAtRef.current = null
    }
    setRecording(false)
  }

  // Appelée par le minuteur ET à chaque morceau produit par MediaRecorder (toutes les
  // secondes) : les événements du MediaRecorder ne sont pas ralentis comme les minuteurs,
  // l'arrêt automatique reste donc ponctuel même onglet en arrière-plan.
  function tick() {
    if (startedAtRef.current === null) return
    const seconds = getElapsedSeconds()
    setElapsed(seconds)
    const plan = stopPlanRef.current
    if (seconds >= plan.atSeconds) {
      stopRecording()
      setNotice(plan.byMonth ? MONTH_LIMIT_REACHED_MESSAGE : getLimitReachedMessage(formatLimit(maxSeconds)))
    }
  }

  async function startRecording() {
    if (monthExhausted) return
    setError(null)
    setNotice(null)
    setMicWarning(null)
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true })
      displayStream.getVideoTracks().forEach((track) => {
        track.stop()
        displayStream.removeTrack(track)
      })

      if (displayStream.getAudioTracks().length === 0) {
        displayStream.getTracks().forEach((t) => t.stop())
        setError(NO_AUDIO_SHARED_MESSAGE)
        return
      }

      let micStream: MediaStream | null = null
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      } catch {
        setMicWarning("Micro non autorisé. Seule la voix des autres participants sera enregistrée.")
      }

      const audioContext = new AudioContext()
      const destination = audioContext.createMediaStreamDestination()
      audioContext.createMediaStreamSource(displayStream).connect(destination)
      if (micStream) audioContext.createMediaStreamSource(micStream).connect(destination)

      displayStreamRef.current = displayStream
      micStreamRef.current = micStream
      audioContextRef.current = audioContext

      chunksRef.current = []
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg'
      const mediaRecorder = new MediaRecorder(destination.stream, { mimeType, audioBitsPerSecond: AUDIO_BITS_PER_SECOND })
      mediaRecorderRef.current = mediaRecorder

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
        tick()
      }
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType })
        setAudioFile(new File([blob], 'reunion.webm', { type: mimeType }))
        cleanupStreams()
      }
      displayStream.getAudioTracks()[0].onended = () => stopRecording()

      const plan = computeStopPlan(maxSeconds, monthRemainingSeconds)
      stopPlanRef.current = plan
      setStopPlan(plan)
      mediaRecorder.start(1000)
      startedAtRef.current = Date.now()
      setAudioFile(null)
      setUploaded(false)
      setElapsed(0)
      setRecording(true)

      timerRef.current = window.setInterval(tick, 1000)
    } catch (err) {
      const startError = getRecordingStartError(err)
      if (startError.kind === 'cancelled') {
        setNotice(startError.message)
        return
      }
      if (startError.kind === 'other') {
        console.error("Démarrage de l'enregistrement impossible", err)
        Sentry.captureException(err)
      }
      setError(startError.message)
    }
  }

  async function handleTranscribe() {
    if (!audioFile || loading) return
    setLoading(true)
    setError(null)
    setNotice(null)
    try {
      // elapsed = durée calculée depuis l'heure de départ (figée dans stopRecording)
      const result = await transcribeAudio(audioFile, elapsed, 'recording', numSpeakers ? Number(numSpeakers) : undefined)
      setUploaded(true)
      onStarted(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la transcription')
    } finally {
      setLoading(false)
    }
  }

  function handleDownload() {
    if (!audioFile) return
    const url = URL.createObjectURL(audioFile)
    const a = document.createElement('a')
    a.href = url
    a.download = `reunion-${new Date().toISOString().slice(0, 10)}.webm`
    a.click()
    URL.revokeObjectURL(url)
  }

  function formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0')
    const s = (seconds % 60).toString().padStart(2, '0')
    return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`
  }

  // « 2 h », « 3 h » ; repli en minutes si la limite n'est pas un nombre entier d'heures
  function formatLimit(seconds: number): string {
    return seconds % 3600 === 0 ? `${seconds / 3600} h` : `${Math.round(seconds / 60)} min`
  }

  // Temps restant avant l'arrêt automatique réel (marge comprise)
  const remaining = stopPlan.atSeconds - elapsed

  if (unsupportedReason) {
    return (
      <div style={{ textAlign: 'center', padding: '34px 24px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)' }}>
        <div style={{ fontSize: '14px', color: '#9ca3af', fontWeight: 500 }}>{unsupportedReason}</div>
      </div>
    )
  }

  return (
    <div>
      {!recording && !audioFile && (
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
            onClick={startRecording}
            disabled={monthExhausted}
            style={{ padding: '13px 26px', borderRadius: '12px', border: 'none', fontFamily: "'Manrope', sans-serif", fontSize: '15px', fontWeight: 700, cursor: monthExhausted ? 'not-allowed' : 'pointer', background: monthExhausted ? 'rgba(16,185,129,0.4)' : '#10b981', color: '#fff', boxShadow: monthExhausted ? 'none' : '0 8px 24px rgba(16,185,129,0.4)' }}
          >
            Démarrer l'enregistrement
          </button>
        </div>
      )}

      {recording && (
        <div style={{ textAlign: 'center', padding: '34px 24px', borderRadius: '16px', border: '1.5px solid rgba(239,68,68,0.4)', background: 'rgba(239,68,68,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '14px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '999px', background: '#ef4444', display: 'inline-block', animation: 'vc-pulse 1.2s ease-in-out infinite' }} />
            <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '26px', color: '#fff', letterSpacing: '0.02em' }}>{formatTime(elapsed)}</span>
          </div>
          <div style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 500, marginBottom: '14px' }}>
            Jusqu'à {formatLimit(maxSeconds)}
          </div>
          {remaining <= 120 && remaining > 0 && (
            <div style={{ fontSize: '13px', color: '#fca5a5', fontWeight: 600, marginBottom: '14px' }}>
              Limite atteinte dans {Math.ceil(remaining / 60)} min
            </div>
          )}
          <button
            onClick={stopRecording}
            style={{ padding: '13px 26px', borderRadius: '12px', border: 'none', fontFamily: "'Manrope', sans-serif", fontSize: '15px', fontWeight: 700, cursor: 'pointer', background: '#ef4444', color: '#fff', boxShadow: '0 8px 24px rgba(239,68,68,0.35)' }}
          >
            Arrêter
          </button>
        </div>
      )}

      {!recording && audioFile && (
        <div style={{ padding: '24px', borderRadius: '16px', border: '1px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.04)' }}>
          <div style={{ fontSize: '14px', color: '#e5e7eb', fontWeight: 600, marginBottom: '4px' }}>
            Enregistrement prêt · {formatTime(elapsed)}
          </div>
          <div style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 500, marginBottom: '18px' }}>
            {Math.round(audioFile.size / 1024)} Ko
          </div>
          <div style={{ marginBottom: '14px', textAlign: 'left' }}>
            <label style={{ fontSize: '13px', color: '#9ca3af', fontWeight: 500, display: 'block', marginBottom: '6px' }}>
              Nombre de participants (optionnel)
            </label>
            <select
              value={numSpeakers}
              onChange={(e) => setNumSpeakers(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.04)', color: '#e5e7eb', fontSize: '14px', fontFamily: "'Manrope', sans-serif" }}
            >
              <option value="">Je ne sais pas</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
              <option value="5">5</option>
              <option value="6">6</option>
              <option value="7">7</option>
              <option value="8">8+</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={handleTranscribe}
              disabled={loading || uploaded}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '13px', borderRadius: '12px', border: 'none', fontFamily: "'Manrope', sans-serif", fontSize: '15px', fontWeight: 700, cursor: loading || uploaded ? 'not-allowed' : 'pointer', background: loading || uploaded ? 'rgba(16,185,129,0.4)' : '#10b981', color: '#fff', boxShadow: loading || uploaded ? 'none' : '0 8px 24px rgba(16,185,129,0.4)' }}
            >
              {loading && (
                <span style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '999px', display: 'inline-block', animation: 'vc-spin 0.7s linear infinite' }} />
              )}
              {loading ? 'Envoi…' : uploaded ? 'Transcription lancée' : 'Transcrire maintenant'}
            </button>
            <button
              onClick={handleDownload}
              style={{ padding: '13px 20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.12)', fontFamily: "'Manrope', sans-serif", fontSize: '15px', fontWeight: 600, cursor: 'pointer', background: 'transparent', color: '#e5e7eb' }}
            >
              Télécharger l'audio
            </button>
          </div>
          {uploaded && (
            <button
              onClick={startRecording}
              disabled={monthExhausted}
              style={{ marginTop: '14px', background: 'transparent', border: 'none', color: monthExhausted ? '#6b7280' : '#34d399', fontSize: '14px', fontWeight: 600, cursor: monthExhausted ? 'not-allowed' : 'pointer', padding: 0, fontFamily: "'Manrope', sans-serif" }}
            >
              Nouvel enregistrement
            </button>
          )}
        </div>
      )}

      {micWarning && (
        <div style={{ marginTop: '14px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#fbbf24', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 500 }}>
          {micWarning}
        </div>
      )}

      {notice && (
        <div style={{ marginTop: '14px', color: '#9ca3af', fontSize: '14px', fontWeight: 500, textAlign: 'center' }}>
          {notice}
        </div>
      )}

      {error && (
        <div style={{ marginTop: '14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 500 }}>
          {error}
        </div>
      )}
    </div>
  )
}
