import React from 'react';
import db from '@/lib/db';
import Header from '@/components/Header';
import RankingBoard, { type RankedUser } from './RankingBoard';
import styles from './ranking.module.css';

export const revalidate = 300;

export default async function RankingPage() {
  const [{ count: totalBadgesCount }, { data: viewRows, error: viewError }] = await Promise.all([
    db.from('badges').select('id', { count: 'exact', head: true }).neq('id', '2145286c-dc38-4f65-9ee7-f7760ba873f0'),
    db.from('ranking_view').select('*'),
  ]);

  const totalBadges = totalBadgesCount || 1;
  let ranking: RankedUser[] = [];

  if (!viewError && viewRows) {
    ranking = viewRows.map((row: any) => ({
      id: String(row.id),
      name: String(row.name || 'Aventureiro'),
      discordName: row.discord_name ? String(row.discord_name) : undefined,
      avatar: row.avatar ? String(row.avatar) : null,
      counts: {
        Lendaria: Number(row.lendaria || 0),
        Epica: Number(row.epica || 0),
        Rara: Number(row.rara || 0),
        Comum: Number(row.comum || 0),
      },
      totalScore: Number(row.total_score || 0),
      badgeCount: Number(row.badge_count || 0),
      completion: Math.round((Number(row.badge_count || 0) / totalBadges) * 100),
    }));
  } else {
    // Fallback if ranking_view migration has not been applied yet
    const { data: usersWithBadges, error } = await db.from('users').select(`
      id,
      username,
      display_name,
      avatar,
      user_badges (
        badges (
          rarity
        )
      )
    `);

    if (error) {
      console.error('Ranking Query Error:', JSON.stringify(error, null, 2));
      return (
        <div className={styles.wrapper}>
          <Header />
          <main className="container">
            <div className={styles.emptyBox}>Erro ao carregar o ranking (DB Error).</div>
          </main>
        </div>
      );
    }

    ranking = (usersWithBadges || [])
      .map((user: any): RankedUser | null => {
        const userBadges = user.user_badges || [];
        if (userBadges.length === 0) return null;

        const counts = { Lendaria: 0, Epica: 0, Rara: 0, Comum: 0 };
        let totalScore = 0;

        userBadges.forEach((ub: any) => {
          const rarity = ub.badges?.rarity;
          if (rarity === 'Lendaria') {
            counts.Lendaria++;
            totalScore += 4;
          } else if (rarity === 'Epica') {
            counts.Epica++;
            totalScore += 3;
          } else if (rarity === 'Rara') {
            counts.Rara++;
            totalScore += 2;
          } else if (rarity === 'Comum') {
            counts.Comum++;
            totalScore += 1;
          }
        });

        return {
          id: String(user.id),
          name: String(user.display_name || user.username || 'Aventureiro'),
          discordName: user.username ? String(user.username) : undefined,
          avatar: user.avatar ? String(user.avatar) : null,
          counts,
          totalScore,
          badgeCount: userBadges.length,
          completion: Math.round((userBadges.length / totalBadges) * 100),
        };
      })
      .filter((u): u is RankedUser => u !== null)
      .sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
        return b.badgeCount - a.badgeCount;
      });
  }

  return (
    <div className={styles.wrapper}>
      <Header />
      <main className="container">
        <RankingBoard ranking={ranking} />
      </main>
    </div>
  );
}
