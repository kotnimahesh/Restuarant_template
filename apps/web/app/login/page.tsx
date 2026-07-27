'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useAuth } from '@/components/auth-provider';

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const emailValue = (form.elements.namedItem('email') as HTMLInputElement | null)?.value ?? '';
    const passwordValue = (form.elements.namedItem('password') as HTMLInputElement | null)?.value ?? '';

    setEmail(emailValue);
    setPassword(passwordValue);

    const ok = login(emailValue, passwordValue);
    if (!ok) {
      setError('Invalid credentials. Please use the demo accounts or your newly created account details.');
    } else {
      setError('');
    }
  };

  return (
    <main className="container auth-shell">
      <section className="auth-card">
        <div className="auth-visual">
          <div>
            <div className="auth-badge">Premium Dining • Fast Delivery</div>
            <h1>Craving something delicious?</h1>
            <p>Sign in to unlock a curated menu, live order tracking, and irresistible local favorites.</p>
            <div className="auth-stats">
              <div>
                <strong>4.8★</strong>
                <span>Rated by diners</span>
              </div>
              <div>
                <strong>25 min</strong>
                <span>Average delivery</span>
              </div>
              <div>
                <strong>100+</strong>
                <span>Chef specials</span>
              </div>
            </div>
          </div>
          <div className="auth-illustration">
            <img src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80" alt="Restaurant dining experience" />
          </div>
        </div>

        <div className="auth-form-panel">
          <h2>Welcome back</h2>
          <p className="subtle">Enter your credentials to continue your Beulah experience.</p>
          <div style={{ background: '#fff4ea', borderRadius: '14px', padding: '0.8rem 0.9rem', marginBottom: '1rem', color: '#7a4a16' }}>
            <strong>Demo access:</strong> admin@beulah.com / admin123 or customer@beulah.com / customer123
          </div>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
            <input className="auth-input" name="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" />
            <input className="auth-input" name="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" />
            {error ? <div style={{ color: '#b33', fontSize: '0.95rem' }}>{error}</div> : null}
            <button className="auth-button" type="submit">Enter dashboard</button>
          </form>
          <div style={{ marginTop: '1rem', textAlign: 'center' }}>
            <span style={{ color: '#666' }}>New here? </span>
            <Link href="/signup" className="auth-link">Create an account</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
