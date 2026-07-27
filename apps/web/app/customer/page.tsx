'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/components/cart-provider';

export default function CustomerPage() {
  const [query, setQuery] = useState('');
  const { addItem, items: cartItems, total, removeItem, menuItems } = useCart();

  const filteredItems = useMemo(() => menuItems.filter((item) => item.name.toLowerCase().includes(query.toLowerCase())), [menuItems, query]);

  return (
    <main className="container" style={{ padding: '2rem 0 3rem', display: 'grid', gap: '1.5rem', gridTemplateColumns: '1.7fr 0.8fr' }}>
      <section>
        <h1>Order your favorites</h1>
        <p style={{ color: '#666' }}>Browse dishes and place your order in minutes.</p>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search items" style={{ padding: '0.8rem 1rem', borderRadius: '999px', border: '1px solid #ddd', width: '100%', maxWidth: '320px' }} />
        <div style={{ display: 'grid', gap: '1rem', marginTop: '1rem' }}>
          {filteredItems.map((item) => (
            <div key={item.id} className="card" style={{ padding: '1rem', display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: '0 0 0.2rem' }}>{item.name}</h3>
                <p style={{ margin: 0, color: '#666' }}>{item.description}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700 }}>₹{item.price}</div>
                <div style={{ color: item.stock <= 0 ? '#b33' : item.status === 'Low stock' ? '#c97a3d' : '#1d7a4b', fontSize: '0.9rem', marginTop: '0.25rem' }}>{item.stock <= 0 ? 'Sold out' : item.status}</div>
                <button onClick={() => addItem({ id: item.id, name: item.name, price: item.price, quantity: 1 })} disabled={item.stock <= 0} style={{ marginTop: '0.5rem', border: 'none', background: item.stock <= 0 ? '#bbb' : '#111', color: '#fff', padding: '0.65rem 0.9rem', borderRadius: '999px', cursor: item.stock <= 0 ? 'not-allowed' : 'pointer' }}>Add</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <aside className="card" style={{ padding: '1rem', height: 'fit-content' }}>
        <h3 style={{ marginTop: 0 }}>Your cart</h3>
        {cartItems.length === 0 ? <p style={{ color: '#666' }}>Your cart is empty.</p> : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {cartItems.map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{item.name}</div>
                  <div style={{ color: '#666' }}>Qty {item.quantity}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div>₹{item.price * item.quantity}</div>
                  <button onClick={() => removeItem(item.id)} style={{ border: 'none', background: 'transparent', color: '#b33', cursor: 'pointer' }}>Remove</button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div style={{ borderTop: '1px solid #eee', marginTop: '1rem', paddingTop: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
            <span>Total</span>
            <span>₹{total}</span>
          </div>
          <Link href="/checkout" style={{ display: 'block', textAlign: 'center', marginTop: '0.9rem', padding: '0.8rem 1rem', background: '#111', color: '#fff', textDecoration: 'none', borderRadius: '999px' }}>Checkout</Link>
        </div>
      </aside>
    </main>
  );
}
