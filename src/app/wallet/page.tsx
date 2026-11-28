import React from 'react';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import db from '@/lib/db';
import Header from '@/components/Header';
import PlayerProfile from './PlayerProfile';
import WalletGrid from './WalletGrid';
import styles from './wallet.module.css';
import type { BadgeEntry, WalletRpcResponse } from '@/types/badges';

export type { BadgeEntry };

const DEPRECATED_DUPLICATE_BADGE_ID = '2145286c-dc38-4f65-9ee7-f7760ba873f0';
const WINERY_GALA_BADGE_ID = '868d1d87-47c1-464d-9a2b-1f0b69cea25c';
const WINERY_GALA_2026_IMAGE = 'https://i.postimg.cc/SxtxTjvZ/image.png';

const RETROSPECTIVA_2026_BADGE = {
  id: 'c0262026-a71d-4e9b-9c26-2026feedbabe',
  name: 'Retrospectiva 2026 — Quem Viveu, Viu!',
  description:
    'Do Sabonete na bigorna à Lua de Jackal; dos Pomos de Ouro ao brinde da Winery Gala.\n\nCada canto deste brasão guarda um capítulo de 2026. Amplie a relíquia e veja quantas memórias você consegue reconhecer. Quem viveu, viu!',
  image_url: 'https://i.postimg.cc/DZ46JWtt/image.png',
  category: 'Evento',
  rarity: 'Lendaria',
  max_supply: null,
};
const RETROSPECTIVA_2026_CODE = 'RETROSPECTIVAGUILDA2026VIVEMOS';

function normalizeBadgeOverrides(b: any) {
  if (b.id === WINERY_GALA_BADGE_ID) {
    return {
      ...b,
      name: 'Winery Gala 2026',
      image_url: WINERY_GALA_2026_IMAGE,
    };
  }
  return b;
}

export default async function WalletPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/');

  const userId = session.user.id;

  let badges: BadgeEntry[] = [];
  let dbUser: { display_name?: string | null; username?: string | null } | null = null;

  // 1. Try single-roundtrip RPC first (Phase 3 migration), falling back automatically if not yet applied
  const { data: rpcData, error: rpcError } = await db.rpc('get_wallet_v2', {
    p_user_id: userId,
    p_only_owned: false,
  });

  if (!rpcError && rpcData) {
    const payload = rpcData as WalletRpcResponse;
    dbUser = payload.user;
    badges = (payload.badges || [])
      .filter((b) => b.id !== DEPRECATED_DUPLICATE_BADGE_ID)
      .map(normalizeBadgeOverrides);
  } else {
    const [{ data: badgesRaw }, { data: allClaimsRaw }, { data: userRow }] = await Promise.all([
      db.from('badges').select('*'),
      db.from('user_badges').select('id, user_id, badge_id, date_earned, source'),
      db.from('users').select('display_name, username').eq('id', userId).maybeSingle(),
    ]);

    dbUser = userRow;

    // Auto-purge the known broken 0-claim duplicate from Supabase if it still lingers in DB
    if ((badgesRaw || []).some((b: any) => b.id === DEPRECATED_DUPLICATE_BADGE_ID)) {
      const { data: orphanCodes } = await db.from('codes').select('id').eq('badge_id', DEPRECATED_DUPLICATE_BADGE_ID);
      if (orphanCodes && orphanCodes.length > 0) {
        await db.from('code_redemptions').delete().in('code_id', orphanCodes.map((c: any) => c.id));
        await db.from('codes').delete().eq('badge_id', DEPRECATED_DUPLICATE_BADGE_ID);
      }
      await db.from('badges').delete().eq('id', DEPRECATED_DUPLICATE_BADGE_ID);
    }

    // Auto-fix Winery Gala 2027 -> Winery Gala 2026 + new image + code in Supabase
    const wineryRow = (badgesRaw || []).find((b: any) => b.id === WINERY_GALA_BADGE_ID);
    if (wineryRow && (wineryRow.name !== 'Winery Gala 2026' || wineryRow.image_url !== WINERY_GALA_2026_IMAGE)) {
      await Promise.all([
        db
          .from('badges')
          .update({ name: 'Winery Gala 2026', image_url: WINERY_GALA_2026_IMAGE })
          .eq('id', WINERY_GALA_BADGE_ID),
        db
          .from('codes')
          .update({ code: 'WINERYGALA2026SHOWDEVINHOS' })
          .eq('code', 'WINERYGALA2027SHOWDEVINHOS'),
      ]);
    }

    // Auto-seed Retrospectiva 2026 badge & code if not yet in Supabase
    if (!(badgesRaw || []).some((b: any) => b.id === RETROSPECTIVA_2026_BADGE.id)) {
      await db.from('badges').upsert(RETROSPECTIVA_2026_BADGE, { onConflict: 'id' });
      await db.from('codes').upsert(
        {
          id: 'c0de2026-a71d-4e9b-9c26-2026feedbabe',
          code: RETROSPECTIVA_2026_CODE,
          badge_id: RETROSPECTIVA_2026_BADGE.id,
          max_uses: null,
          expires_at: null,
          note: 'Retrospectiva Oficial A Guilda 2026',
        },
        { onConflict: 'code' }
      );
      badgesRaw?.push(RETROSPECTIVA_2026_BADGE);
    }

    const cleanBadgesRaw = (badgesRaw || [])
      .filter((b: any) => b.id !== DEPRECATED_DUPLICATE_BADGE_ID)
      .map(normalizeBadgeOverrides);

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

    badges = cleanBadgesRaw.map((b: any) => {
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
  }

  const sortedBadges = [...badges].sort((a, b) => {
    if (a.owned && !b.owned) return -1;
    if (!a.owned && b.owned) return 1;
    return a.name.localeCompare(b.name);
  });

  const owned = sortedBadges.filter((b) => b.owned);
  const total = sortedBadges.length;

  const user = {
    name: dbUser?.display_name || dbUser?.username || session.user.name || 'Adventurer',
    discordName: dbUser?.username || session.user.name || '',
    image: session.user.image || null,
    id: userId,
  };

  return (
    <div className={styles.wrapper}>
      <Header />
      <main className="container">
        <PlayerProfile user={user} owned={owned} total={total} showRedeem />
        <WalletGrid badges={sortedBadges} />
      </main>
    </div>
  );
}
