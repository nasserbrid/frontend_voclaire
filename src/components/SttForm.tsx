import React, { useEffect, useState } from 'react'
import { transcribeAudio } from '../api/transcriptions'
import type { TranscriptionOut } from '../types/transcription'

interface SttFormProps {
  // Appelé dès que le fichier est envoyé (statut « processing ») : la page affiche
  // la transcription dans l'historique et suit son avancement.
  onStarted: (t: TranscriptionOut) => void
  // Temps de fichiers du mois épuisé (Free) : l'envoi est désactivé, la phrase du quota explique pourquoi
  disabled: boolean
}

export default function SttForm({ onStarted, disabled }: SttFormProps) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [numSpeakers, setNumSpeakers] = useState('')

  // Pendant l'envoi, le fichier n'est pas encore chez nous : confirmation avant de quitter
  // la page, comme pour le dictaphone. L'écouteur est retiré dès la fin de l'envoi.
  useEffect(() => {
    if (!loading) return
    function onBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = '' // anciens navigateurs Chromium
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [loading])

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) { setFile(f); setError(null) }
    // Permet de choisir à nouveau le même fichier après un envoi
    e.target.value = ''
  }

  function onDragOver(e: React.DragEvent) { e.preventDefault(); if (!disabled) setDragging(true) }
  function onDragLeave(e: React.DragEvent) { e.preventDefault(); setDragging(false) }
  function onDrop(e: React.DragEvent) {
    e.preventDefault(); setDragging(false)
    if (disabled) return
    const f = e.dataTransfer.files?.[0]
    if (f && f.type.startsWith('audio')) { setFile(f); setError(null) }
    else setError('Merci de déposer un fichier audio.')
  }

  async function handleTranscribe() {
    if (!file || loading || disabled) return
    setLoading(true); setError(null)
    try {
      const result = await transcribeAudio(file, undefined, 'file', numSpeakers ? Number(numSpeakers) : undefined)
      // Fichier envoyé : le formulaire est prêt pour le suivant, le suivi se fait dans l'historique
      setFile(null)
      setNumSpeakers('')
      onStarted(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la transcription')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {/* Dropzone */}
      <label
        htmlFor="stt-file"
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        style={{
          display: 'block',
          textAlign: 'center',
          padding: '34px 24px',
          borderRadius: '16px',
          border: `1.5px dashed ${dragging ? '#34d399' : 'rgba(16,185,129,0.4)'}`,
          background: dragging ? 'rgba(16,185,129,0.1)' : 'rgba(16,185,129,0.04)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          transition: 'all 0.2s',
        }}
      >
        <input id="stt-file" type="file" accept="audio/*" onChange={onFileChange} disabled={disabled} style={{ display: 'none' }} />
        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(16,185,129,0.16)', border: '1px solid rgba(16,185,129,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '3px', height: '20px' }}>
            {[8, 16, 11, 18, 7].map((h, i) => (
              <span key={i} style={{ width: '3px', height: `${h}px`, background: '#34d399', borderRadius: '2px', display: 'block' }} />
            ))}
          </div>
        </div>
        <div style={{ fontWeight: 700, fontSize: '16px', color: '#fff', marginBottom: '6px' }}>
          {file ? file.name : (dragging ? 'Déposez le fichier ici' : 'Choisir un fichier audio')}
        </div>
        <div style={{ fontSize: '14px', color: '#9ca3af', fontWeight: 500 }}>
          {file
            ? `${Math.round(file.size / 1024)} Ko · prêt à transcrire`
            : 'MP3 · WAV · M4A · OGG · FLAC · ou glissez-déposez'}
        </div>
      </label>

      {/* Nombre de participants (optionnel) */}
      <div style={{ marginTop: '14px' }}>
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

      {/* Bouton */}
      <button
        onClick={handleTranscribe}
        disabled={!file || loading || disabled}
        style={{
          marginTop: '18px',
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          padding: '15px',
          borderRadius: '13px',
          border: 'none',
          fontFamily: "'Manrope', sans-serif",
          fontSize: '16px',
          fontWeight: 700,
          cursor: (!file || loading || disabled) ? 'not-allowed' : 'pointer',
          background: (!file || loading || disabled) ? 'rgba(16,185,129,0.4)' : '#10b981',
          color: '#fff',
          transition: 'background 0.2s',
          boxShadow: (!file || loading || disabled) ? 'none' : '0 8px 24px rgba(16,185,129,0.4)',
        }}
      >
        {loading && (
          <span style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', borderRadius: '999px', display: 'inline-block', animation: 'vc-spin 0.7s linear infinite' }} />
        )}
        {loading ? 'Envoi…' : 'Transcrire'}
      </button>

      {/* Erreur */}
      {error && (
        <div style={{ marginTop: '14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5', padding: '12px 16px', borderRadius: '12px', fontSize: '14px', fontWeight: 500 }}>
          {error}
        </div>
      )}

    </div>
  )
}
