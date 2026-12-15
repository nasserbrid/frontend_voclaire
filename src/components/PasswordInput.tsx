import { useState } from 'react'

interface PasswordInputProps {
  value: string
  onChange: (value: string) => void
  minLength?: number
}

export default function PasswordInput({ value, onChange, minLength }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        type={visible ? 'text' : 'password'}
        required
        minLength={minLength}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full rounded-xl py-3 pl-4 pr-12 text-white outline-none"
        style={{ background: '#1e293b', border: '1px solid #334155', fontFamily: 'Manrope, sans-serif' }}
      />
      <button
        type="button"
        onClick={() => setVisible(v => !v)}
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-400 hover:text-white"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </div>
  )
}
