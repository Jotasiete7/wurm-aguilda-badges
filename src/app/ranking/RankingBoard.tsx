'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Crown, Search, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import styles from './ranking.module.css';

export interface RankedUser {
  id: string;
  name: string;
  discordName?: string;
  avatar: string | null;
  counts: {
    Lendaria: number;
    Epica: number;
    Rara: number;
    Comum: number;
  };
  totalScore: number;
  badgeCount: number;
  completion: number;
}

function AvatarBadge({ src, name, className }: { src: string | null; name: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        className={className}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <div className={`${className} ${styles.avatarFallback}`}>
      {(name[0] || 'A').toUpperCase()}
    </div>
  );
}

export default function RankingBoard({ ranking }: { ranking: RankedUser[] }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ranking;
    return ranking.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        (u.discordName && u.discordName.toLowerCase().includes(q))
    );
  }, [ranking, query]);

  const showPodium = !query.trim() && ranking.length >= 3;
  const topThree = showPodium ? [ranking[1], ranking[0], ranking[2]] : [];
  const podiumRanks = [2, 1, 3];

  return (
    <>
      <header className={styles.rankingHeader}>
        <p className={styles.eyebrow}>// {t('Guild Leaderboard', 'Classificação da Guilda')}</p>
        <h1 className={styles.title}>
          {t('Hall of', 'Hall da')} <strong>{t('Fame', 'Fama')}</strong>
        </h1>
        <p className={styles.subtitle}>
          {t('Click any adventurer to inspect their emblem collection', 'Clique em qualquer aventureiro para inspecionar sua coleção de emblemas')}
        </p>
      </header>

      {ranking.length === 0 ? (
        <div className={styles.emptyBox}>
          {t('No adventurers ranked yet.', 'Ainda não há aventureiros no ranking.')}
        </div>
      ) : (
        <>
          {showPodium && (
            <section className={styles.podiumGrid} aria-label={t('Top 3 Collectors', 'Top 3 Colecionadores')}>
              {topThree.map((user, idx) => {
                const pos = podiumRanks[idx];
                return (
                  <Link
                    key={user.id}
                    href={`/perfil/${user.id}`}
                    className={`${styles.podiumCard} ${styles[`podium-${pos}`]}`}
                  >
                    <div className={styles.podiumMedal}>
                      {pos === 1 && <Crown size={15} />}
                      <span>#{pos}</span>
                    </div>

                    <AvatarBadge src={user.avatar} name={user.name} className={styles.podiumAvatar} />

                    <h2 className={styles.podiumName}>{user.name}</h2>

                    <div className={styles.podiumScoreRow}>
                      <span className={styles.podiumScore}>{user.totalScore}</span>
                      <span className={styles.podiumScoreLabel}>{t('pts', 'pts')}</span>
                    </div>

                    <div className={styles.rarityCounts} style={{ justifyContent: 'center', marginTop: '0.5rem' }}>
                      <div className={styles.countGroup} title={t('Legendary', 'Lendárias')}>
                        <span className={styles.rarityDot} style={{ backgroundColor: 'var(--rarity-legendary)' }} />
                        {user.counts.Lendaria}
                      </div>
                      <div className={styles.countGroup} title={t('Epic', 'Épicas')}>
                        <span className={styles.rarityDot} style={{ backgroundColor: 'var(--rarity-epic)' }} />
                        {user.counts.Epica}
                      </div>
                      <div className={styles.countGroup} title={t('Rare', 'Raras')}>
                        <span className={styles.rarityDot} style={{ backgroundColor: 'var(--rarity-rare)' }} />
                        {user.counts.Rara}
                      </div>
                      <div className={styles.countGroup} title={t('Common', 'Comuns')}>
                        <span className={styles.rarityDot} style={{ backgroundColor: 'var(--rarity-common)' }} />
                        {user.counts.Comum}
                      </div>
                    </div>

                    <div className={styles.podiumFooter}>
                      <span>{user.badgeCount} {user.badgeCount === 1 ? t('badge', 'insígnia') : t('badges', 'insígnias')}</span>
                      <span>·</span>
                      <span>{user.completion}%</span>
                    </div>
                  </Link>
                );
              })}
            </section>
          )}

          {/* Search Filter */}
          <div className={styles.searchBarWrap}>
            <div className={styles.searchBox}>
              <Search size={15} className={styles.searchIcon} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search adventurer...', 'Buscar aventureiro...')}
                className={`input ${styles.searchInput}`}
              />
            </div>
            <span className={styles.totalCollectors}>
              {filtered.length} {filtered.length === 1 ? t('collector', 'colecionador') : t('collectors', 'colecionadores')}
            </span>
          </div>

          <div className={styles.rankingList}>
            {filtered.map((user) => {
              const globalRank = ranking.findIndex((r) => r.id === user.id) + 1;
              return (
                <Link
                  key={user.id}
                  href={`/perfil/${user.id}`}
                  className={`${styles.rankItem} ${globalRank <= 3 ? styles[`rankTop-${globalRank}`] : ''}`}
                >
                  <div className={styles.rankPos}>#{globalRank}</div>

                  <AvatarBadge src={user.avatar} name={user.name} className={styles.avatar} />

                  <div className={styles.userInfo}>
                    <span className={styles.username}>{user.name}</span>
                    <div className={styles.rarityCounts}>
                      <div className={styles.countGroup} title={t('Legendary', 'Lendárias')}>
                        <span className={styles.rarityDot} style={{ backgroundColor: 'var(--rarity-legendary)' }} />
                        {user.counts.Lendaria}
                      </div>
                      <div className={styles.countGroup} title={t('Epic', 'Épicas')}>
                        <span className={styles.rarityDot} style={{ backgroundColor: 'var(--rarity-epic)' }} />
                        {user.counts.Epica}
                      </div>
                      <div className={styles.countGroup} title={t('Rare', 'Raras')}>
                        <span className={styles.rarityDot} style={{ backgroundColor: 'var(--rarity-rare)' }} />
                        {user.counts.Rara}
                      </div>
                      <div className={styles.countGroup} title={t('Common', 'Comuns')}>
                        <span className={styles.rarityDot} style={{ backgroundColor: 'var(--rarity-common)' }} />
                        {user.counts.Comum}
                      </div>
                    </div>
                  </div>

                  <div className={styles.scoreContainer}>
                    <span className={styles.scoreValue}>{user.totalScore}</span>
                    <span className={styles.scoreLabel}>{t('Points', 'Pontos')}</span>
                  </div>

                  <div className={styles.completionContainer}>
                    <div className={styles.completionValue}>{user.completion}%</div>
                    <div className={styles.completionBar}>
                      <div
                        className={styles.completionFill}
                        style={{ width: `${Math.min(user.completion, 100)}%` }}
                      />
                    </div>
                  </div>

                  <ChevronRight size={16} className={styles.chevron} />
                </Link>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
