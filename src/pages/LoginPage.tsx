import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import GoogleButton from '../components/GoogleButton'
import PasswordInput from '../components/PasswordInput'
import { identifyUser } from '../utils/analytics'

export default function LoginPage() {
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const user = await login({ email, password })
      setUser(user)
      identifyUser(user)
      navigate('/app', { state: { toast: 'Vous êtes connecté.' } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion')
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
            Connectez-vous à votre compte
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
                className="rounded-xl px-4 py-3 text-white outline-none focus:ring-2"
                style={{ background: '#1e293b', border: '1px solid #334155', fontFamily: 'Manrope, sans-serif' }}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm text-gray-400" style={{ fontFamily: 'Manrope, sans-serif' }}>Mot de passe</span>
              <PasswordInput value={password} onChange={setPassword} />
            </label>

            {error && (
              <p className="text-sm text-red-400" style={{ fontFamily: 'Manrope, sans-serif' }}>{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl py-3 font-semibold text-white transition-opacity disabled:opacity-50"
              style={{ background: '#10b981', fontFamily: 'Manrope, sans-serif' }}
            >
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Pas encore de compte ?{' '}
            <Link to="/register" className="font-medium" style={{ color: '#10b981' }}>
              S'inscrire
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
