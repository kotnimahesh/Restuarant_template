'use client';

import { useMemo, useState } from 'react';
import { useCart } from '@/components/cart-provider';

export default function MenuPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const { addItem, menuItems } = useCart();

  const categories = useMemo(() => ['All', ...Array.from(new Set(menuItems.map((item) => item.category)))], [menuItems]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesQuery = item.name.toLowerCase().includes(query.toLowerCase());
      const matchesCategory = category === 'All' || item.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [category, menuItems, query]);

  return (
    <main className="container menu-shell">
      <section className="menu-hero">
        <div>
          <div className="section-pill">Beulah • Curated comfort</div>
          <h1>Order your favorites in minutes</h1>
          <p>Discover signature plates, quick bites, and chef specials arranged like your favorite food discovery app.</p>
          <div className="menu-search">
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search dishes, makers, or flavors" />
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {categories.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="hero-highlight">
          <img src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80" alt="Featured food plate" />
          <div className="hero-highlight-content">
            <h3>Today’s top pick</h3>
            <p>Loaded nachos, sizzling skewers, and house-made sauces served hot and fresh.</p>
          </div>
        </div>
      </section>

      <div className="category-row">
        {categories.map((option) => (
          <button key={option} className={`category-chip ${category === option ? 'active' : ''}`} onClick={() => setCategory(option)}>
            {option}
          </button>
        ))}
      </div>

      <section className="menu-grid">
        {filteredItems.map((item) => (
          <article key={item.id} className="dish-card">
            <img src={item.image} alt={item.name} />
            <div className="dish-card-body">
              <div className="dish-category">{item.category}</div>
              <h3 style={{ margin: '0.2rem 0 0.35rem' }}>{item.name}</h3>
              <p style={{ color: '#666', minHeight: '44px', margin: 0 }}>{item.description}</p>
              <div className="dish-price-row">
                <span className="dish-price">₹{item.price}</span>
                <button className="dish-button" onClick={() => addItem({ id: item.id, name: item.name, price: item.price, quantity: 1 })} disabled={item.stock <= 0}>
                  {item.stock <= 0 ? 'Sold out' : 'Add to cart'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
