import React from 'react';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import db from '@/lib/db';
import Header from '@/components/Header';
import PlayerProfile from './PlayerProfile';
import WalletGrid from './WalletGrid';
import RedeemForm from './RedeemForm';
import styles from './wallet.module.css';
import { T } from '@/lib/i18n';

export interface BadgeEntry {
  id: string;
  name: string;
  description: string;
  image_url: string;
  category: string;
  rarity: string;
  date_earned: string | null;
  source: string | null;
  owned: boolean;
  serial_number?: number;
  total_count?: number;
  max_supply?: number | null;
}

export default async function WalletPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/');

  const userId = session.user.id;

  // 1. Fetch badges, all claim timestamps (for real serial_number & total_count), and profile data in parallel
  const [{ data: badgesRaw }, { data: allClaimsRaw }, { data: dbUser }] = await Promise.all([
    db.from('badges').select('*'),
    db.from('user_badges').select('id, user_id, badge_id, date_earned, source'),
    db.from('users').select('display_name, username').eq('id', userId).maybeSingle(),
  ]);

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

  // 3. Build badge entries with accurate serial_number and total_count
  const badges: BadgeEntry[] = (badgesRaw || []).map((b: any) => {
    const badgeClaims = claimsByBadge.get(b.id) || [];
    const userIdx = badgeClaims.findIndex((c) => c.user_id === userId);
    const ub = userIdx >= 0 ? badgeClaims[userIdx] : null;

    return {
      ...b,
      date_earned: ub ? ub.date_earned : null,
      source: ub ? ub.source : null,
      owned: !!ub,
      serial_number: ub ? userIdx + 1 : undefined,
      total_count: badgeClaims.length,
    };
  });

  const sortedBadges = badges.sort((a, b) => {
    if (a.owned && !b.owned) return -1;
    if (!a.owned && b.owned) return 1;
    return a.name.localeCompare(b.name);
  });

  const owned = sortedBadges.filter(b => b.owned);
  const total = sortedBadges.length;

  const user = {
    name: dbUser?.display_name || dbUser?.username || session.user.name || 'Adventurer',
    discordName: session.user.name || '',
    image: session.user.image || null,
    id: userId,
  };

  return (
    <div className={styles.wrapper}>
      <Header />
      <main className="container">
        <PlayerProfile user={user} owned={owned} total={total} />

        <div className={styles.walletHeader}>
          <div>
            <h1 className={styles.title}>
              <T en="My" pt="Meu" /> <strong><T en="Inventory" pt="Inventário" /></strong>
            </h1>
            <p className={styles.subtitle}>
              {owned.length} <T en={owned.length === 1 ? 'badge collected' : 'badges collected'} pt={owned.length === 1 ? 'insígnia coletada' : 'insígnias coletadas'} />
            </p>
          </div>
          <RedeemForm />
        </div>

        <WalletGrid badges={badges} />
      </main>
    </div>
  );
}
