import React from 'react';

export default function RankingLoading() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      <div style={{ height: 60, borderBottom: '1px solid var(--border-color)', backgroundColor: 'rgba(5,5,5,0.95)' }} />
      <main className="container">
        <div style={{ textAlign: 'center', padding: '2rem 0 1.5rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
          <div style={{ width: 220, height: 36, margin: '0 auto 0.5rem', borderRadius: 6, backgroundColor: 'var(--bg-secondary)' }} />
          <div style={{ width: 320, height: 16, margin: '0 auto', borderRadius: 4, backgroundColor: 'var(--bg-secondary)' }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem', maxWidth: 900, margin: '0 auto 2rem' }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} style={{ height: 210, borderRadius: 8, border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)' }} />
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', maxWidth: 900, margin: '0 auto' }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} style={{ height: 64, borderRadius: 8, border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-secondary)' }} />
          ))}
        </div>
      </main>
    </div>
  );
}
