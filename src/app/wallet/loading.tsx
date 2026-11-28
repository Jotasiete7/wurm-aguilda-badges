import React from 'react';

export default function WalletLoading() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
      <div style={{ height: 60, borderBottom: '1px solid var(--border-color)', backgroundColor: 'rgba(5,5,5,0.95)' }} />
      <main className="container">
        {/* Command Banner Skeleton */}
        <div
          style={{
            height: 108,
            borderRadius: 8,
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-secondary)',
            marginBottom: '1rem',
          }}
        />
        {/* Sticky Toolbar Skeleton */}
        <div
          style={{
            height: 48,
            borderRadius: 8,
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-secondary)',
            marginBottom: '1rem',
          }}
        />
        {/* 5-6 Column Grid Skeleton */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '1rem',
          }}
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              style={{
                height: 256,
                borderRadius: 7,
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-secondary)',
              }}
            />
          ))}
        </div>
      </main>
    </div>
  );
}
