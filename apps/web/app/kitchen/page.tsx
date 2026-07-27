'use client';

import { useMemo, useState } from 'react';
import { useCart } from '@/components/cart-provider';

export default function KitchenPage() {
  const { menuItems, addMenuItem, updateMenuItem } = useCart();
  const [draft, setDraft] = useState('');

  const summary = useMemo(() => ({
    available: menuItems.filter((item) => item.status === 'Available').length,
    low: menuItems.filter((item) => item.status === 'Low stock').length
  }), [menuItems]);

  const addItem = () => {
    if (!draft.trim()) {
      return;
    }
    addMenuItem({ name: draft.trim(), price: 250, category: 'Kitchen', description: 'Added from kitchen board', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80', stock: 10, status: 'Available' });
    setDraft('');
  };

  return (
    <main className="container" style={{ padding: '2rem 0 3rem' }}>
      <h1>Kitchen board</h1>
      <p style={{ color: '#666' }}>Manage the dishes currently available for service and keep the prep queue visible.</p>

      <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginTop: '1.2rem' }}>
        <div className="card" style={{ padding: '1rem' }}>
          <div style={{ color: '#666' }}>Available now</div>
          <h3 style={{ margin: '0.2rem 0 0' }}>{summary.available}</h3>
        </div>
        <div className="card" style={{ padding: '1rem' }}>
          <div style={{ color: '#666' }}>Low stock</div>
          <h3 style={{ margin: '0.2rem 0 0' }}>{summary.low}</h3>
        </div>
      </div>

      <section className="card" style={{ padding: '1.25rem', marginTop: '1.4rem' }}>
        <h3 style={{ marginTop: 0 }}>Add a dish</h3>
        <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap' }}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Dish name" style={{ padding: '0.8rem 1rem', borderRadius: '999px', border: '1px solid #ddd', minWidth: '240px' }} />
          <button onClick={addItem} style={{ border: 'none', background: '#111', color: '#fff', padding: '0.8rem 1rem', borderRadius: '999px', cursor: 'pointer' }}>Add item</button>
        </div>
      </section>

      <section className="card" style={{ padding: '1.25rem', marginTop: '1.4rem' }}>
        <h3 style={{ marginTop: 0 }}>Current menu availability</h3>
        <div style={{ display: 'grid', gap: '0.8rem' }}>
          {menuItems.map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee', paddingBottom: '0.6rem', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 700 }}>{item.name}</div>
                <div style={{ color: '#666' }}>Stock: {item.stock}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                <button onClick={() => updateMenuItem(item.id, { stock: Math.max(0, item.stock - 1) })} style={{ border: '1px solid #ddd', background: '#fff', padding: '0.4rem 0.7rem', borderRadius: '999px', cursor: 'pointer' }}>-</button>
                <button onClick={() => updateMenuItem(item.id, { stock: item.stock + 1 })} style={{ border: '1px solid #ddd', background: '#fff', padding: '0.4rem 0.7rem', borderRadius: '999px', cursor: 'pointer' }}>+</button>
                <div style={{ color: item.status === 'Low stock' ? '#c97a3d' : item.status === 'Unavailable' ? '#b33' : '#1d7a4b', fontWeight: 700 }}>{item.status}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
