import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import GoogleButton from '../components/GoogleButton'
import PasswordInput from '../components/PasswordInput'
import { identifyUser } from '../utils/analytics'

export default function RegisterPage() {
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [termsError, setTermsError] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!acceptedTerms) {
      setTermsError(true)
      return
    }
    setLoading(true)
    setError('')
    try {
      const user = await register({ email, password }, acceptedTerms)
      setUser(user)
      identifyUser(user)
      navigate('/app', { state: { toast: 'Bienvenue dans voclaire !' } })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'inscription")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: '#030712' }}>
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to="/" className="text-2xl font-bold" style={{ fontFamily: 'Sora, sans-serif', color: '#10b981' }}>
            voclaire
          </Link>
          <p className="mt-2 text-gray-400" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Créez votre compte gratuit
          </p>
          <p className="mt-1 text-sm text-gray-300" style={{ fontFamily: 'Manrope, sans-serif' }}>
            4 h de réunions par mois offertes. Sans carte bancaire.
          </p>
        </div>

        <div className="rounded-2xl p-8" style={{ background: '#0f172a', border: '1px solid #1e293b' }}>
          <GoogleButton />

          <div className="my-6 flex items-center gap-3">
            <div className="flex-1 h-px" style={{ background: '#1e293b' }} />
            <span className="text-xs text-gray-500">ou</span>
            <div className="flex-1 h-px" style={{ background: '#1e293b' }} />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-sm text-gray-400" style={{ fontFamily: 'Manrope, sans-serif' }}>Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="rounded-xl px-4 py-3 text-white outline-none"
                style={{ background: '#1e293b', border: '1px solid #334155', fontFamily: 'Manrope, sans-serif' }}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm text-gray-400" style={{ fontFamily: 'Manrope, sans-serif' }}>Mot de passe</span>
              <PasswordInput value={password} onChange={setPassword} minLength={8} />
              <span className="text-xs text-gray-400" style={{ fontFamily: 'Manrope, sans-serif' }}>8 caractères minimum</span>
            </label>

            {error && (
              <p className="text-sm text-red-400" style={{ fontFamily: 'Manrope, sans-serif' }}>{error}</p>
            )}

            <div className="flex flex-col gap-1">
              <label className="flex items-start gap-2 text-sm text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => {
                    setAcceptedTerms(e.target.checked)
                    if (e.target.checked) setTermsError(false)
                  }}
                  aria-invalid={termsError}
                  aria-describedby={termsError ? 'terms-error' : undefined}
                  className="mt-0.5 accent-emerald-500"
                />
                <span style={{ fontFamily: 'Manrope, sans-serif' }}>
                  J'ai lu et j'accepte les{' '}
                  <a href="/cgu" target="_blank" rel="noopener noreferrer" style={{ color: '#34d399', textDecoration: 'underline' }}>
                    CGU
                  </a>{' '}
                  et la{' '}
                  <a href="/politique-de-confidentialite" target="_blank" rel="noopener noreferrer" style={{ color: '#34d399', textDecoration: 'underline' }}>
                    Politique de confidentialité
                  </a>
                </span>
              </label>
              {termsError && (
                <p id="terms-error" role="alert" className="text-sm text-red-400" style={{ fontFamily: 'Manrope, sans-serif' }}>
                  Cochez cette case pour continuer.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl py-3 font-semibold text-white transition-opacity"
              style={{ background: '#10b981', fontFamily: 'Manrope, sans-serif', opacity: loading ? 0.5 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              {loading ? 'Création...' : 'Créer mon compte'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Déjà un compte ?{' '}
            <Link to="/login" className="font-medium" style={{ color: '#10b981' }}>
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
