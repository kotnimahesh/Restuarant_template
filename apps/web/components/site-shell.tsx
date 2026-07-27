'use client';

import Link from 'next/link';
import { useAuth } from '@/components/auth-provider';
import { useCart } from '@/components/cart-provider';

export function SiteShell({ children }: { children: React.ReactNode }) {
  const { items, total } = useCart();
  const { user, logout } = useAuth();
  const dashboardHref = user?.role === 'admin' ? '/admin' : user ? '/customer' : '/login';
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div>
      <header style={{ borderBottom: '1px solid rgba(239, 227, 216, 0.9)', background: 'rgba(255,250,246,0.84)', backdropFilter: 'blur(16px)', position: 'sticky', top: 0, zIndex: 30 }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 0', gap: '1rem' }}>
          <Link href="/" style={{ textDecoration: 'none', fontWeight: 800, letterSpacing: '0.2em', color: '#111' }}>BEULAH</Link>
          <nav style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <Link href="/menu" style={{ textDecoration: 'none', color: '#333' }}>Menu</Link>
            {user ? <Link href={dashboardHref} style={{ textDecoration: 'none', color: '#333' }}>{user.role === 'admin' ? 'Admin dashboard' : 'Customer dashboard'}</Link> : null}
            {user ? <Link href="/orders" style={{ textDecoration: 'none', color: '#333' }}>Orders</Link> : null}
            {user?.role === 'admin' ? <Link href="/kitchen" style={{ textDecoration: 'none', color: '#333' }}>Kitchen</Link> : null}
            {user ? <button onClick={logout} style={{ border: 'none', background: 'transparent', color: '#b33', cursor: 'pointer' }}>Logout</button> : <Link href="/login" style={{ textDecoration: 'none', color: '#333' }}>Login</Link>}
            <Link href="/checkout" style={{ textDecoration: 'none', color: '#111', border: '1px solid #edd9cc', borderRadius: '999px', padding: '0.55rem 0.8rem', background: 'linear-gradient(135deg, #fff 0%, #fff4ea 100%)', boxShadow: '0 12px 24px rgba(17,17,17,0.08)', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <span style={{ width: '0.7rem', height: '0.7rem', borderRadius: '999px', background: '#ff6b3d', display: 'inline-block' }} />
              Cart • {itemCount} • ₹{total.toFixed(0)}
            </Link>
          </nav>
        </div>
      </header>
      {children}
      {itemCount > 0 ? (
        <Link href="/checkout" style={{ position: 'fixed', right: '1rem', bottom: '1rem', zIndex: 40, textDecoration: 'none', color: '#fff', background: 'linear-gradient(135deg, #111 0%, #ff6b3d 100%)', borderRadius: '999px', padding: '0.9rem 1rem', boxShadow: '0 18px 36px rgba(17,17,17,0.18)', display: 'inline-flex', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{ fontWeight: 700 }}>Checkout</span>
          <span style={{ padding: '0.2rem 0.55rem', borderRadius: '999px', background: 'rgba(255,255,255,0.2)', fontSize: '0.82rem' }}>{itemCount}</span>
        </Link>
      ) : null}
      <footer style={{ borderTop: '1px solid #efe3d8', marginTop: '2rem', padding: '1.25rem 0 2rem', color: '#666' }}>
        <div className="container">Beulah • Premium local dining experience</div>
      </footer>
    </div>
  );
}
