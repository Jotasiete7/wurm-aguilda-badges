'use client';

import React, { useState, useEffect } from 'react';
import { Lock } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { getBadgeImageSrc, FALLBACK_SVG } from '@/lib/badgeImage';
import type { BadgeEntry } from '@/types/badges';
import styles from './BadgeModal.module.css';

interface BadgeCardProps {
  badge: BadgeEntry;
  priority?: boolean;
  onSelect?: () => void;
}

export default function BadgeCard({ badge, priority = false, onSelect }: BadgeCardProps) {
  const { t, lang } = useLanguage();
  const [thumbSrc, setThumbSrc] = useState<string>(() => getBadgeImageSrc(badge, 'card'));

  useEffect(() => {
    setThumbSrc(getBadgeImageSrc(badge, 'card'));
  }, [badge.id, badge.image_url]);

  const rarityClass = badge.rarity.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const RARITY_LABELS: Record<string, string> = {
    comum: t('Common', 'Comum'),
    Comum: t('Common', 'Comum'),
    rara: t('Rare', 'Rara'),
    Rara: t('Rare', 'Rara'),
    epica: t('Epic', 'Épica'),
    Epica: t('Epic', 'Épica'),
    lendaria: t('Legendary', 'Lendária'),
    Lendaria: t('Legendary', 'Lendária'),
  };

  const CATEGORY_LABELS: Record<string, string> = {
    Evento: t('Event', 'Evento'),
    'Ofício': t('Craft', 'Ofício'),
    'Contribuição': t('Contribution', 'Contribuição'),
    Combate: t('Combat', 'Combate'),
    'Território': t('Territory', 'Território'),
    Segredo: t('Secret', 'Segredo'),
  };

  const formattedDate = badge.date_earned
    ? new Date(badge.date_earned).toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  const isGhost = badge.owned === false;

  const handleThumbError = () => {
    if (thumbSrc !== badge.image_url && badge.image_url) {
      setThumbSrc(badge.image_url);
    } else {
      setThumbSrc(FALLBACK_SVG);
    }
  };

  return (
    <div
      className={`${styles.badgeCard} ${styles[`rarity-${rarityClass}`]} ${isGhost ? styles.ghostCard : ''}`}
      data-tooltip={
        !isGhost && formattedDate ? `${t('Earned on', 'Conquistada em')} ${formattedDate}` : undefined
      }
      onClick={() => !isGhost && onSelect?.()}
      role={isGhost ? undefined : 'button'}
      tabIndex={isGhost ? -1 : 0}
      onKeyDown={(e) => !isGhost && (e.key === 'Enter' || e.key === ' ') && onSelect?.()}
    >
      <div className={`${styles.imageContainer} ${!isGhost ? styles[`halo-${rarityClass}`] : ''}`}>
        <img
          src={thumbSrc}
          alt={isGhost ? t('Locked emblem', 'Insígnia bloqueada') : badge.name}
          width={144}
          height={144}
          className={`${styles.badgeImage} ${isGhost ? styles.ghostImage : ''} select-none`}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={handleThumbError}
          onContextMenu={(e) => e.preventDefault()}
          draggable={false}
        />

        {!isGhost && (
          <div className={styles.supplyLabel}>
            {badge.serial_number ? `#${badge.serial_number}` : badge.total_count ?? 0}/
            {badge.max_supply ? badge.max_supply : '∞'}
          </div>
        )}

        {isGhost && (
          <div className={styles.lockSeal} aria-hidden="true">
            <Lock size={18} strokeWidth={1.75} />
          </div>
        )}
      </div>

      <div className={styles.badgeInfo}>
        <h3 className={styles.badgeName} title={!isGhost ? badge.name : undefined}>
          {isGhost ? t('Locked Emblem', 'Insígnia Bloqueada') : badge.name}
        </h3>
        <div className={styles.badgeMeta}>
          <span className={styles.badgeCategory}>{CATEGORY_LABELS[badge.category] || badge.category}</span>
          <span className={`${styles.rarityTag} ${styles[`rarityTag-${rarityClass}`]} ${isGhost ? styles.ghostTag : ''}`}>
            {RARITY_LABELS[badge.rarity] || badge.rarity}
          </span>
        </div>
      </div>
    </div>
  );
}
