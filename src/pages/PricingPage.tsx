import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { useAuth } from '../context/AuthContext'
import { createCheckout } from '../api/payments'
import { FREE_FEATURES, PRO_ANNUAL_MONTHLY_PRICE, PRO_ANNUAL_TOTAL, PRO_FEATURES, PRO_MONTHLY_PRICE } from '../content/offer'
import FaqList from '../components/FaqList'

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
      <circle cx="8" cy="8" r="8" fill="rgba(16,185,129,0.15)" />
      <path d="M4.5 8l2.5 2.5 4.5-5" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function PricingPage() {
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const navigate = useNavigate()

  async function handleUpgrade() {
    setLoading(true)
    setError(null)
    try {
      const url = await createCheckout(billingPeriod)
      window.open(url, '_blank')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ background: '#030712', color: '#e5e7eb', fontFamily: "'Manrope', sans-serif", minHeight: '100vh' }}>
      <Helmet>
        <title>Tarifs Voclaire - Free et Pro</title>
        <meta name="description" content="Tarifs de Voclaire. Free : 4 h de réunions et 4 h de fichiers audio par mois. Pro à 9,99 €/mois : réunions de 3 h maximum, sans limite mensuelle. Sans engagement." />
      </Helmet>
      <header style={{ padding: '20px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img src="/voclaire-logo-icon-wave.png" alt="voclaire" style={{ height: '30px', width: 'auto' }} />
          <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '19px', letterSpacing: '-0.02em', color: '#fff' }}>voclaire</span>
        </div>
        <button
          onClick={() => navigate(-1)}
          style={{ fontSize: '14px', color: '#9ca3af', background: 'transparent', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 14px', borderRadius: '10px', cursor: 'pointer', fontFamily: "'Manrope', sans-serif", fontWeight: 500 }}
        >
          ← Retour
        </button>
      </header>

      <main style={{ maxWidth: '900px', margin: '0 auto', padding: '64px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h1 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '38px', letterSpacing: '-0.02em', color: '#fff', margin: '0 0 16px' }}>
            Tarifs
          </h1>
          <p style={{ fontSize: '17px', color: '#9ca3af', margin: 0 }}>
            Sans engagement.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', justifyContent: 'center' }}>
          {/* Card Free */}
          <div style={{ flex: '1 1 340px', maxWidth: '420px', background: 'linear-gradient(180deg,#0b1020,#080b16)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '20px', padding: '32px', display: 'flex', flexDirection: 'column' }}>
            <div>
              <h2 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '28px', color: '#fff', margin: '0 0 8px' }}>Free</h2>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '28px' }}>
                <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '34px', color: '#fff' }}>0 €</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '32px' }}>
                {FREE_FEATURES.map((feat) => (
                  <div key={feat} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CheckIcon />
                    <span style={{ fontSize: '14px', color: '#d1d5db' }}>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
            <button
              onClick={() => navigate('/register')}
              style={{ marginTop: 'auto', width: '100%', padding: '13px', fontSize: '15px', fontFamily: "'Manrope', sans-serif", fontWeight: 600, color: '#9ca3af', background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: '12px', cursor: 'pointer' }}
            >
              Commencer gratuitement
            </button>
          </div>

          {/* Card Pro */}
          <div style={{ flex: '1 1 340px', maxWidth: '420px', background: 'linear-gradient(180deg,#0b1020,#080b16)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '20px', padding: '32px', display: 'flex', flexDirection: 'column' }}>
            <div>
              <h2 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '28px', color: '#fff', margin: '0 0 8px' }}>Pro</h2>

              {/* Toggle mensuel/annuel */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <button
                  onClick={() => setBillingPeriod('monthly')}
                  style={{ padding: '6px 14px', fontSize: '13px', fontFamily: "'Manrope', sans-serif", fontWeight: 600, borderRadius: '8px', cursor: 'pointer', border: billingPeriod === 'monthly' ? 'none' : '1px solid rgba(255,255,255,0.15)', background: billingPeriod === 'monthly' ? '#10b981' : 'transparent', color: billingPeriod === 'monthly' ? '#fff' : '#9ca3af' }}
                >
                  Mensuel
                </button>
                <button
                  onClick={() => setBillingPeriod('annual')}
                  style={{ padding: '6px 14px', fontSize: '13px', fontFamily: "'Manrope', sans-serif", fontWeight: 600, borderRadius: '8px', cursor: 'pointer', border: billingPeriod === 'annual' ? 'none' : '1px solid rgba(255,255,255,0.15)', background: billingPeriod === 'annual' ? '#10b981' : 'transparent', color: billingPeriod === 'annual' ? '#fff' : '#9ca3af' }}
                >
                  Annuel
                </button>
                {billingPeriod === 'annual' && (
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#34d399' }}>-20%</span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '4px' }}>
                <span style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '34px', color: '#fff' }}>
                  {billingPeriod === 'monthly' ? PRO_MONTHLY_PRICE : PRO_ANNUAL_MONTHLY_PRICE}
                </span>
                <span style={{ fontSize: '14px', color: '#6b7280' }}>/mois</span>
              </div>
              {billingPeriod === 'annual' && (
                <p style={{ fontSize: '13px', color: '#6b7280', margin: '0 0 24px' }}>facturé {PRO_ANNUAL_TOTAL} par an</p>
              )}
              {billingPeriod === 'monthly' && <div style={{ height: '28px' }} />}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '32px' }}>
                {PRO_FEATURES.map((feat) => (
                  <div key={feat} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <CheckIcon />
                    <span style={{ fontSize: '14px', color: '#d1d5db' }}>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 'auto' }}>
              {user?.plan === 'pro' ? (
                <div style={{ width: '100%', padding: '13px', fontSize: '15px', fontFamily: "'Manrope', sans-serif", fontWeight: 600, color: '#34d399', textAlign: 'center' }}>
                  Plan actif ✓
                </div>
              ) : (
                <button
                  onClick={handleUpgrade}
                  disabled={loading}
                  style={{ width: '100%', padding: '13px', fontSize: '15px', fontFamily: "'Manrope', sans-serif", fontWeight: 700, color: '#fff', background: 'linear-gradient(135deg,#10b981,#34d399)', border: 'none', borderRadius: '12px', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
                >
                  {loading ? 'Redirection…' : 'Passer au Pro'}
                </button>
              )}
              {error && (
                <p style={{ fontSize: '13px', color: '#f87171', margin: '10px 0 0', textAlign: 'center' }}>
                  {error}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* FAQ */}
        <section style={{ maxWidth: '760px', margin: '80px auto 0' }}>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <h2 style={{ fontFamily: "'Sora', sans-serif", fontWeight: 700, fontSize: '30px', letterSpacing: '-0.02em', color: '#fff', margin: 0 }}>Questions fréquentes</h2>
          </div>
          <FaqList />
        </section>
      </main>
    </div>
  )
}
