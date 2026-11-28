'use client';

import React, { useState } from 'react';
import { Share2, Check } from 'lucide-react';
import styles from './PlayerProfile.module.css';
import type { BadgeEntry } from '@/types/badges';
import RedeemForm from './RedeemForm';
import { useLanguage } from '@/lib/i18n';

export interface PlayerProfileProps {
  user: { name: string; discordName?: string; image: string | null; id: string };
  owned: BadgeEntry[];
  total: number;
  isPublicView?: boolean;
  showRedeem?: boolean;
}

export default function PlayerProfile({
  user,
  owned,
  total,
  isPublicView = false,
  showRedeem = false,
}: PlayerProfileProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const safeTotal = Math.max(total || 0, owned.length);
  const progress = safeTotal > 0 ? Math.round((owned.length / safeTotal) * 100) : 0;

  const RARITIES = ['Lendaria', 'Epica', 'Rara', 'Comum'] as const;
  const RARITY_LABELS: Record<string, string> = {
    Lendaria: t('Legendary', 'Lendárias'),
    Epica: t('Epic', 'Épicas'),
    Rara: t('Rare', 'Raras'),
    Comum: t('Common', 'Comuns'),
  };

  const rarityCounts = RARITIES.reduce((acc, r) => {
    acc[r] = owned.filter(
      (b) =>
        b.rarity.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') ===
        r.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    ).length;
    return acc;
  }, {} as Record<string, number>);

  const handleShare = async () => {
    const url = `${window.location.origin}/perfil/${user.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(t('Copy your collection link:', 'Copie o link da sua coleção:'), url);
    }
  };

  const displayName = user.name === 'Adventurer' ? t('Adventurer', 'Aventureiro') : user.name;
  const hasCustomName = user.discordName && user.discordName !== displayName;

  return (
    <section className={styles.commandBanner} aria-label={t('Player Profile', 'Perfil do Jogador')}>
      {/* 1. Left: Avatar + Identity + Rarity Pills */}
      <div className={styles.left}>
        <div className={styles.avatarWrapper}>
          {user.image && !avatarFailed ? (
            <img
              src={user.image}
              alt={displayName}
              className={styles.avatar}
              onError={() => setAvatarFailed(true)}
              decoding="async"
            />
          ) : (
            <div className={styles.avatarFallback}>{(displayName[0] || 'U').toUpperCase()}</div>
          )}
        </div>

        <div className={styles.userInfo}>
          <div className={styles.nameRow}>
            <h1 className={styles.username}>{displayName}</h1>
            {hasCustomName && <span className={styles.discordSub}>@{user.discordName}</span>}
          </div>

          <div className={styles.rarityBreakdown}>
            {RARITIES.map((r) => (
              <span key={r} className={`${styles.rarityPill} ${styles[`rarity-${r.toLowerCase()}`]}`}>
                <span className={styles.rarityDot} />
                <strong>{rarityCounts[r]}</strong> {RARITY_LABELS[r]}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Center: Collection Progress + Share */}
      <div className={styles.center}>
        <div className={styles.progressHeader}>
          <span className={styles.progressText}>
            {isPublicView ? t('Collection Progress', 'Progresso da Coleção') : t('My Collection', 'Minha Coleção')}
          </span>
          <div className={styles.progressRightMeta}>
            <span className={styles.progressCount}>
              {owned.length} / {safeTotal}
            </span>
            <span className={styles.progressPct}>({progress}%)</span>
          </div>
        </div>

        <div className={styles.progressTrack}>
          <div className={styles.progressFill} style={{ width: `${progress}%` }} />
        </div>

        <div className={styles.centerFooter}>
          <span className={styles.progressHint}>
            {t('Ecosystem emblems unlocked', 'Insígnias do ecossistema desbloqueadas')}
          </span>

          <button
            onClick={handleShare}
            className={styles.shareBtn}
            title={
              isPublicView
                ? t('Copy profile link', 'Copiar link deste perfil')
                : t('Copy link to your collection', 'Copiar link da sua coleção')
            }
          >
            {copied ? (
              <>
                <Check size={12} />
                {t('Copied!', 'Copiado!')}
              </>
            ) : (
              <>
                <Share2 size={12} />
                {t('Share', 'Compartilhar')}
              </>
            )}
          </button>
        </div>
      </div>

      {/* 3. Right: Inline Code Redemption (Wallet only) */}
      {showRedeem && (
        <div className={styles.right}>
          <RedeemForm />
        </div>
      )}
    </section>
  );
}
