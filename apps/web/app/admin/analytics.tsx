type AnalyticsCardsProps = {
  revenue: number;
  orderCount: number;
  pendingCount: number;
};

export function AnalyticsCards({ revenue, orderCount, pendingCount }: AnalyticsCardsProps) {
  const stats = [
    { label: 'Revenue', value: `₹${revenue.toLocaleString('en-IN')}`, tone: '#ff6b3d' },
    { label: 'Orders', value: `${orderCount}`, tone: '#e33f0f' },
    { label: 'Pending', value: `${pendingCount}`, tone: '#2d8c5f' }
  ];

  return (
    <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginTop: '1.2rem' }}>
      {stats.map((stat) => (
        <div key={stat.label} className="card" style={{ padding: '1rem 1.1rem', background: 'linear-gradient(180deg, #fff9f3 0%, #fff 100%)', borderTop: `4px solid ${stat.tone}` }}>
          <div style={{ color: '#7a4937', fontSize: '0.9rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{stat.label}</div>
          <h3 style={{ margin: '0.35rem 0 0', color: stat.tone, fontSize: '1.45rem' }}>{stat.value}</h3>
        </div>
      ))}
    </div>
  );
}
