import Link from 'next/link';

const highlights = [
  { name: 'Signature Burger', price: '₹420', tag: 'Chef favorite', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80' },
  { name: 'Garden Pasta', price: '₹310', tag: 'Vegetarian', image: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80' },
  { name: 'Smoky Steak', price: '₹650', tag: 'House special', image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80' }
];

export default function HomePage() {
  return (
    <main className="container" style={{ padding: '2rem 0 3rem' }}>
      <section style={{ display: 'grid', gap: '2rem', gridTemplateColumns: '1.1fr 0.9fr', alignItems: 'center' }}>
        <div>
          <div style={{ display: 'inline-flex', padding: '0.4rem 0.8rem', borderRadius: '999px', background: '#fff4e8', color: '#b9651d', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.8rem' }}>Premium local dining</div>
          <p style={{ textTransform: 'uppercase', letterSpacing: '0.3em', color: '#c97a3d', fontWeight: 700, margin: '0 0 0.3rem' }}>BEULAH</p>
          <h1 style={{ fontSize: 'clamp(2.2rem, 4vw, 3.4rem)', margin: '0.3rem 0 0.7rem', lineHeight: 1.05 }}>Food that feels premium, fast enough for every day.</h1>
          <p style={{ fontSize: '1.05rem', color: '#5c5c5c', lineHeight: 1.7, maxWidth: '640px' }}>
            Discover a polished ordering experience with INR pricing, live kitchen updates, and a smooth delivery-ready checkout.
          </p>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
            <Link href="/login" style={{ background: 'linear-gradient(135deg, #111, #2d2d2d)', color: '#fff', padding: '0.95rem 1.4rem', borderRadius: '999px', textDecoration: 'none', boxShadow: '0 14px 30px rgba(17,17,17,0.18)' }}>Sign in to continue</Link>
            <Link href="/menu" style={{ border: '1px solid #111', color: '#111', padding: '0.95rem 1.4rem', borderRadius: '999px', textDecoration: 'none' }}>Browse menu</Link>
          </div>
          <p style={{ marginTop: '0.8rem', color: '#6b6b6b', fontSize: '0.95rem' }}>Use your credentials to enter the right experience automatically: admin, customer, or a new account.</p>
        </div>

        <div className="card" style={{ padding: '1rem', overflow: 'hidden' }}>
          <div style={{ height: '260px', borderRadius: '18px', overflow: 'hidden', marginBottom: '1rem' }}>
            <img src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80" alt="Restaurant interior" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ display: 'grid', gap: '0.7rem' }}>
            {highlights.map((item) => (
              <div key={item.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.6rem', borderBottom: '1px solid #f0e2d8' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  <img src={item.image} alt={item.name} style={{ width: '54px', height: '54px', borderRadius: '12px', objectFit: 'cover' }} />
                  <div>
                    <strong>{item.name}</strong>
                    <div style={{ color: '#777', fontSize: '0.95rem' }}>{item.tag}</div>
                  </div>
                </div>
                <span style={{ fontWeight: 700 }}>{item.price}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginTop: '2.5rem' }}>
        {['Contactless pickup', 'Live kitchen updates', 'Secure payments'].map((feature) => (
          <div key={feature} className="card" style={{ padding: '1rem', background: 'linear-gradient(135deg, #fff, #fff9f2)' }}>
            <h4 style={{ marginTop: 0 }}>{feature}</h4>
            <p style={{ marginBottom: 0, color: '#666' }}>Built for hospitality that feels premium, fast, and modern.</p>
          </div>
        ))}
      </section>
    </main>
  );
}
