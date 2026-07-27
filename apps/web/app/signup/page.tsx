'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth-provider';

export default function SignupPage() {
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const ok = signup({ name, email, password });
    if (!ok) {
      setError('This email is already in use or the form is incomplete.');
    } else {
      setError('');
    }
  };

  return (
    <main className="container" style={{ padding: '3rem 0', display: 'flex', justifyContent: 'center' }}>
      <div className="card" style={{ width: '100%', maxWidth: '480px', padding: '1.5rem' }}>
        <h1 style={{ marginTop: 0 }}>Create an account</h1>
        <p style={{ color: '#666', marginTop: '-0.2rem' }}>Sign up to order and track meals for yourself.</p>
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" style={{ padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid #ddd' }} />
          <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" style={{ padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid #ddd' }} />
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password" style={{ padding: '0.8rem 1rem', borderRadius: '10px', border: '1px solid #ddd' }} />
          {error ? <div style={{ color: '#b33', fontSize: '0.95rem' }}>{error}</div> : null}
          <button type="submit" style={{ border: 'none', background: 'linear-gradient(135deg, #111, #2d2d2d)', color: '#fff', padding: '0.85rem 1rem', borderRadius: '999px', cursor: 'pointer' }}>Create account</button>
        </form>
        <div style={{ marginTop: '0.9rem', textAlign: 'center' }}>
          <span style={{ color: '#666' }}>Already have an account? </span>
          <Link href="/login" style={{ color: '#111', fontWeight: 700, textDecoration: 'none' }}>Sign in</Link>
        </div>
      </div>
    </main>
  );
}
