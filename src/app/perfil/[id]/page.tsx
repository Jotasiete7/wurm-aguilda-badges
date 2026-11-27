import React from 'react';
import Link from 'next/link';
import db from '@/lib/db';
import Header from '@/components/Header';
import PlayerProfile from '@/app/wallet/PlayerProfile';
import WalletGrid from '@/app/wallet/WalletGrid';
import walletStyles from '@/app/wallet/wallet.module.css';
import { notFound } from 'next/navigation';
import type { BadgeEntry } from '@/app/wallet/page';
import { T } from '@/lib/i18n';

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export default async function PublicProfilePage({ params }: Props) {
  const { id } = await params;

  // 1. Fetch user, all badges, and all claim records in parallel
  const [{ data: user }, { data: badgesRaw }, { data: allClaimsRaw }] = await Promise.all([
    db.from('users').select('*').eq('id', id).maybeSingle(),
    db.from('badges').select('*'),
    db.from('user_badges').select('id, user_id, badge_id, date_earned, source'),
  ]);

  if (!user) {
    notFound();
  }

  const total = badgesRaw?.length || 0;

  // 2. Group claims per badge sorted chronologically by date_earned (tie-breaker: id)
  const claimsByBadge = new Map<string, Array<{ id: string; user_id: string; date_earned: string; source: string }>>();
  for (const c of allClaimsRaw || []) {
    const list = claimsByBadge.get(c.badge_id) || [];
    list.push(c);
    claimsByBadge.set(c.badge_id, list);
  }
  for (const list of claimsByBadge.values()) {
    list.sort((a, b) => {
      const diff = new Date(a.date_earned).getTime() - new Date(b.date_earned).getTime();
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    });
  }

  // 3. Build owned badges for this public profile with accurate serial_number & total_count
  const badges: BadgeEntry[] = (badgesRaw || [])
    .map((b: any) => {
      const badgeClaims = claimsByBadge.get(b.id) || [];
      const userIdx = badgeClaims.findIndex((c) => c.user_id === id);
      if (userIdx < 0) return null;
      const ub = badgeClaims[userIdx];

      return {
        ...b,
        date_earned: ub.date_earned,
        source: ub.source,
        owned: true,
        serial_number: userIdx + 1,
        total_count: badgeClaims.length,
      };
    })
    .filter((b): b is BadgeEntry => b !== null)
    .sort((a, b) => a.name.localeCompare(b.name));

  const displayName = user.display_name || user.username || 'Aventureiro';
  const profileUser = {
    name: displayName,
    discordName: user.username,
    image: user.avatar,
    id: user.id,
  };

  return (
    <div className={walletStyles.wrapper}>
      <Header />
      <main className="container">
        <div style={{ marginTop: '0.5rem', marginBottom: '-0.5rem' }}>
          <Link href="/ranking" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            ← <T en="Back to Hall of Fame" pt="Voltar ao Hall da Fama" />
          </Link>
        </div>

        <PlayerProfile user={profileUser} owned={badges} total={total} isPublicView />

        <div className={walletStyles.walletHeader}>
          <div>
            <h1 className={walletStyles.title}>
              <T en="Collection of" pt="Coleção de" /> <strong>{displayName}</strong>
            </h1>
            <p className={walletStyles.subtitle}>
              {badges.length}{' '}
              <T
                en={badges.length === 1 ? 'badge collected' : 'badges collected'}
                pt={badges.length === 1 ? 'insígnia coletada' : 'insígnias coletadas'}
              />
            </p>
          </div>
        </div>

        <WalletGrid badges={badges} isPublicView />
      </main>
    </div>
  );
}
