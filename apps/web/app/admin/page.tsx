'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useCart } from '@/components/cart-provider';
import { AnalyticsCards } from './analytics';

const items = [
  { id: '1', name: 'Truffle Fries', price: 220, stock: 18 },
  { id: '2', name: 'Beulah Steak Bowl', price: 360, stock: 7 },
  { id: '3', name: 'Cocoa Tart', price: 180, stock: 12 }
];

export default function AdminPage() {
  const { orders, menuItems, updateMenuItem, updateOrderStatus } = useCart();

  const summary = useMemo(() => {
    const revenue = orders.reduce((sum, order) => sum + order.total, 0);
    const pendingCount = orders.filter((order) => order.status === 'Preparing').length;
    return { revenue, orderCount: orders.length, pendingCount };
  }, [orders]);

  return (
    <main className="container" style={{ padding: '2rem 0 3rem' }}>
      <section style={{ background: 'linear-gradient(135deg, #2b0d06 0%, #4c1408 100%)', borderRadius: '28px', padding: '1.3rem 1.4rem', color: '#fff7ed', boxShadow: '0 20px 45px rgba(0,0,0,0.24)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'inline-flex', padding: '0.38rem 0.65rem', borderRadius: '999px', background: 'rgba(255,255,255,0.14)', fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Ops control center</div>
            <h1 style={{ margin: '0.65rem 0 0.25rem', fontSize: 'clamp(1.7rem, 2.6vw, 2.35rem)' }}>Admin Dashboard</h1>
            <p style={{ margin: 0, color: '#f7d2b1', maxWidth: '620px' }}>Track orders, stock, and kitchen status from one powerful board built for a fast-moving food court.</p>
          </div>
          <Link href="/kitchen" style={{ textDecoration: 'none', color: '#fff', background: 'linear-gradient(135deg, #ff6b3d 0%, #e33f0f 100%)', padding: '0.8rem 1rem', borderRadius: '999px', fontWeight: 700, boxShadow: '0 12px 24px rgba(227,63,15,0.25)' }}>Open kitchen board</Link>
        </div>
      </section>

      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginTop: '1.4rem' }}>
        {[
          { title: 'Orders', value: String(summary.orderCount), detail: `${summary.pendingCount} need kitchen attention`, accent: '#ff6b3d' },
          { title: 'Revenue', value: `₹${summary.revenue.toLocaleString('en-IN')}`, detail: 'Live from placed orders', accent: '#ffb301' },
          { title: 'Kitchen', value: `${summary.pendingCount} active`, detail: 'Live prep queue', accent: '#2d8c5f' },
          { title: 'Guests', value: '142', detail: 'Returning guests 63%', accent: '#3b82f6' }
        ].map((panel) => (
          <div key={panel.title} className="card" style={{ padding: '1rem', borderTop: `4px solid ${panel.accent}` }}>
            <div style={{ color: '#7a4937', fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{panel.title}</div>
            <h3 style={{ margin: '0.35rem 0 0.2rem', fontSize: '1.5rem', color: '#2b0d06' }}>{panel.value}</h3>
            <p style={{ marginBottom: 0, color: '#6b6b6b' }}>{panel.detail}</p>
          </div>
        ))}
      </div>

      <AnalyticsCards revenue={summary.revenue} orderCount={summary.orderCount} pendingCount={summary.pendingCount} />

      <section className="card" style={{ padding: '1.25rem', marginTop: '1.4rem', background: 'linear-gradient(180deg, #fff9f3 0%, #fff 100%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          <h3 style={{ margin: 0, color: '#2b0d06' }}>Live orders</h3>
          <div style={{ color: '#d84d12', fontWeight: 700, background: '#fff0e4', padding: '0.35rem 0.7rem', borderRadius: '999px' }}>Live queue</div>
        </div>
        {orders.length === 0 ? (
          <div style={{ padding: '1rem', borderRadius: '14px', background: '#fff8ef', color: '#7a4937', border: '1px solid #f3dccf' }}>No orders have been placed yet.</div>
        ) : (
          <div style={{ display: 'grid', gap: '0.8rem' }}>
            {orders.map((order) => (
              <div key={order.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #f3dccf', borderRadius: '16px', padding: '0.85rem 0.95rem', gap: '1rem', flexWrap: 'wrap', background: '#fff' }}>
                <div style={{ minWidth: '220px' }}>
                  <div style={{ fontWeight: 800, color: '#2b0d06' }}>{order.id}</div>
                  <div style={{ color: '#6b6b6b', marginTop: '0.25rem' }}>{order.items.map((item) => item.name).join(', ')}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, color: '#2b0d06', fontSize: '1.05rem' }}>₹{order.total}</div>
                  <select value={order.status} onChange={(event) => updateOrderStatus(order.id, event.target.value as 'Preparing' | 'Out for delivery' | 'Delivered')} style={{ marginTop: '0.35rem', padding: '0.45rem 0.7rem', borderRadius: '999px', border: '1px solid #f2c7a8', background: '#fff8ef', color: '#2b0d06' }}>
                    <option value="Preparing">Preparing</option>
                    <option value="Out for delivery">Out for delivery</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card" style={{ padding: '1.25rem', marginTop: '1.4rem', background: 'linear-gradient(180deg, #fff9f3 0%, #fff 100%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          <h3 style={{ margin: 0, color: '#2b0d06' }}>Menu management</h3>
          <div style={{ color: '#d84d12', fontWeight: 700, background: '#fff0e4', padding: '0.35rem 0.7rem', borderRadius: '999px' }}>Stock control</div>
        </div>
        <div style={{ display: 'grid', gap: '0.8rem' }}>
          {menuItems.map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #f3dccf', borderRadius: '16px', padding: '0.85rem 0.95rem', gap: '1rem', flexWrap: 'wrap', background: '#fff' }}>
              <div style={{ minWidth: '220px' }}>
                <div style={{ fontWeight: 800, color: '#2b0d06' }}>{item.name}</div>
                <div style={{ color: '#6b6b6b', marginTop: '0.25rem' }}>Stock: {item.stock}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button onClick={() => updateMenuItem(item.id, { stock: Math.max(0, item.stock - 1) })} style={{ border: '1px solid #f2c7a8', background: '#fff8ef', color: '#2b0d06', padding: '0.4rem 0.7rem', borderRadius: '999px', cursor: 'pointer', fontWeight: 700 }}>-</button>
                <button onClick={() => updateMenuItem(item.id, { stock: item.stock + 1 })} style={{ border: '1px solid #f2c7a8', background: '#fff8ef', color: '#2b0d06', padding: '0.4rem 0.7rem', borderRadius: '999px', cursor: 'pointer', fontWeight: 700 }}>+</button>
                <div style={{ fontWeight: 800, color: '#2b0d06', minWidth: '56px', textAlign: 'right' }}>₹{item.price}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
