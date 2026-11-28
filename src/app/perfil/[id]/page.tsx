import React from 'react';
import Link from 'next/link';
import db from '@/lib/db';
import Header from '@/components/Header';
import PlayerProfile from '@/app/wallet/PlayerProfile';
import WalletGrid from '@/app/wallet/WalletGrid';
import walletStyles from '@/app/wallet/wallet.module.css';
import { notFound } from 'next/navigation';
import type { BadgeEntry, WalletRpcResponse } from '@/types/badges';
import { T } from '@/lib/i18n';

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export default async function PublicProfilePage({ params }: Props) {
  const { id } = await params;

  let user: { id: string; username: string; display_name: string | null; avatar: string | null } | null = null;
  let total = 0;
  let badges: BadgeEntry[] = [];

  // 1. Try single-roundtrip RPC first, with automatic fallback if migration not yet applied
  const { data: rpcData, error: rpcError } = await db.rpc('get_wallet_v2', {
    p_user_id: id,
    p_only_owned: true,
  });

  if (!rpcError && rpcData) {
    const payload = rpcData as WalletRpcResponse;
    user = payload.user;
    total = payload.total_badges || 0;
    badges = (payload.badges || []).sort((a, b) => a.name.localeCompare(b.name));
  } else {
    const [{ data: userRow }, { data: badgesRaw }, { data: allClaimsRaw }] = await Promise.all([
      db.from('users').select('*').eq('id', id).maybeSingle(),
      db.from('badges').select('*'),
      db.from('user_badges').select('id, user_id, badge_id, date_earned, source'),
    ]);

    const cleanBadgesRaw = (badgesRaw || [])
      .filter((b: any) => b.id !== '2145286c-dc38-4f65-9ee7-f7760ba873f0')
      .map((b: any) =>
        b.id === '868d1d87-47c1-464d-9a2b-1f0b69cea25c'
          ? { ...b, name: 'Winery Gala 2026', image_url: 'https://i.postimg.cc/SxtxTjvZ/image.png' }
          : b
      );
    user = userRow;
    total = cleanBadgesRaw.length;

    if (user) {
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

      badges = (badgesRaw || [])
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
    }
  }

  if (!user) {
    notFound();
  }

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
        <div className={walletStyles.backBar}>
          <Link href="/ranking" className={walletStyles.backLink}>
            ← <T en="Back to Hall of Fame" pt="Voltar ao Hall da Fama" />
          </Link>
        </div>

        <PlayerProfile user={profileUser} owned={badges} total={total} isPublicView />
        <WalletGrid badges={badges} isPublicView />
      </main>
    </div>
  );
}
