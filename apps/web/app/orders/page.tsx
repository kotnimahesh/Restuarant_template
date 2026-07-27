'use client';

import Link from 'next/link';
import { useCart } from '@/components/cart-provider';

export default function OrdersPage() {
  const { orders } = useCart();

  return (
    <main className="container" style={{ padding: '2rem 0 3rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ marginBottom: '0.3rem' }}>Your orders</h1>
          <p style={{ color: '#666', margin: 0 }}>Track your recent orders and enjoy your favorite meals again.</p>
        </div>
        <Link href="/customer" style={{ textDecoration: 'none', color: '#111', border: '1px solid #ddd', padding: '0.8rem 1rem', borderRadius: '999px' }}>Order again</Link>
      </div>

      {orders.length === 0 ? (
        <div className="card" style={{ padding: '1.25rem', marginTop: '1.2rem' }}>
          <p style={{ margin: 0 }}>You have not placed any orders yet.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem', marginTop: '1.5rem' }}>
          {orders.map((order) => (
            <div key={order.id} className="card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '0.85rem', color: '#c97a3d', fontWeight: 700 }}>{order.id}</div>
                <h3 style={{ margin: '0.25rem 0' }}>{order.items.map((item) => item.name).join(', ')}</h3>
                <div style={{ color: '#666' }}>{order.status} • {order.createdAt} • {order.deliveryType}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700 }}>₹{order.total}</div>
                <div style={{ color: '#666', fontSize: '0.95rem' }}>Paid online</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
