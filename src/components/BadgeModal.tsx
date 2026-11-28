'use client';

import React, { useState, useEffect } from 'react';
import { Maximize2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';
import { getBadgeImageSrc, FALLBACK_SVG, FALLBACK_MODAL_SVG } from '@/lib/badgeImage';
import type { BadgeEntry } from '@/types/badges';
import styles from './BadgeModal.module.css';

interface BadgeModalProps {
  badge: BadgeEntry;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export default function BadgeModal({
  badge,
  onClose,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}: BadgeModalProps) {
  const { t, lang } = useLanguage();
  const [isZoomed, setIsZoomed] = useState(false);
  const [modalSrc, setModalSrc] = useState<string>(() => getBadgeImageSrc(badge, 'card'));
  const [zoomSrc, setZoomSrc] = useState<string>(() => getBadgeImageSrc(badge, 'full'));
  const [zoomLoaded, setZoomLoaded] = useState(false);

  useEffect(() => {
    setModalSrc(getBadgeImageSrc(badge, 'card'));
    setZoomSrc(getBadgeImageSrc(badge, 'full'));
    setZoomLoaded(false);
    setIsZoomed(false);
  }, [badge]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZoomed) setIsZoomed(false);
        else onClose();
      } else if (e.key === 'ArrowLeft' && !isZoomed && hasPrev && onPrev) {
        onPrev();
      } else if (e.key === 'ArrowRight' && !isZoomed && hasNext && onNext) {
        onNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isZoomed, onClose, onPrev, onNext, hasPrev, hasNext]);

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

  const SOURCE_LABELS: Record<string, string> = {
    code: t('Redemption Code', 'Código de Resgate'),
    manual: t('Guild Assignment', 'Atribuição da Guilda'),
    event: t('Event', 'Evento'),
    system: t('Guild Membership', 'Boas-vindas da Guilda'),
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
        month: 'long',
        year: 'numeric',
      })
    : t('Unknown', 'Desconhecido');

  const handleModalError = () => {
    if (modalSrc !== badge.image_url && badge.image_url) {
      setModalSrc(badge.image_url);
    } else {
      setModalSrc(FALLBACK_SVG);
    }
  };

  const handleZoomError = () => {
    if (zoomSrc !== badge.image_url && badge.image_url) {
      setZoomSrc(badge.image_url);
    } else {
      setZoomSrc(FALLBACK_MODAL_SVG);
    }
  };

  return (
    <>
      <div className={styles.overlay} onClick={onClose}>
        <div
          className={`${styles.modal} ${styles[`modal-${rarityClass}`]}`}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={badge.name}
        >
          <button className={styles.closeBtn} onClick={onClose} aria-label={t('Close', 'Fechar')}>
            <X size={15} />
          </button>

          {hasPrev && onPrev && (
            <button
              className={`${styles.navArrow} ${styles.navPrev}`}
              onClick={onPrev}
              title={t('Previous emblem (←)', 'Insígnia anterior (←)')}
              aria-label={t('Previous emblem', 'Insígnia anterior')}
            >
              <ChevronLeft size={18} />
            </button>
          )}

          {hasNext && onNext && (
            <button
              className={`${styles.navArrow} ${styles.navNext}`}
              onClick={onNext}
              title={t('Next emblem (→)', 'Próxima insígnia (→)')}
              aria-label={t('Next emblem', 'Próxima insígnia')}
            >
              <ChevronRight size={18} />
            </button>
          )}

          <div className={`${styles.modalImageWrapper} ${styles[`halo-${rarityClass}`]}`}>
            <img
              src={modalSrc}
              alt={badge.name}
              width={184}
              height={184}
              className={`${styles.modalImage} select-none`}
              decoding="async"
              onError={handleModalError}
              onContextMenu={(e) => e.preventDefault()}
              draggable={false}
            />
            <button
              className={styles.zoomTrigger}
              onClick={() => setIsZoomed(true)}
              title={t('View full resolution (800px)', 'Ver em alta resolução (800px)')}
            >
              <Maximize2 size={15} />
            </button>
          </div>

          <div className={styles.modalBody}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalName}>{badge.name}</h2>
              <span className={`${styles.rarityTag} ${styles[`rarityTag-${rarityClass}`]}`}>
                {RARITY_LABELS[badge.rarity] || badge.rarity}
              </span>
            </div>

            {badge.description && <p className={styles.modalDesc}>{badge.description}</p>}

            <div className={styles.modalMeta}>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>{t('Category', 'Categoria')}</span>
                <span className={styles.metaValue}>{CATEGORY_LABELS[badge.category] || badge.category}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>{t('Earned on', 'Obtida em')}</span>
                <span className={styles.metaValue}>{formattedDate}</span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>{t('Source', 'Origem')}</span>
                <span className={styles.metaValue}>
                  {badge.source ? SOURCE_LABELS[badge.source] || badge.source : t('Unknown', 'Desconhecido')}
                </span>
              </div>
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>{t('Serial / Supply', 'Série / Tiragem')}</span>
                <span className={styles.metaValue} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                  {badge.serial_number ? `#${badge.serial_number}` : badge.total_count ?? 0} /{' '}
                  {badge.max_supply ? badge.max_supply : '∞'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isZoomed && (
        <div className={styles.zoomOverlay} onClick={() => setIsZoomed(false)}>
          <button className={styles.zoomClose} onClick={() => setIsZoomed(false)} aria-label={t('Close zoom', 'Fechar zoom')}>
            <X size={22} />
          </button>
          {!zoomLoaded && <div className={styles.zoomSpinner} />}
          <img
            src={zoomSrc}
            alt={badge.name}
            className={`${styles.zoomedImage} select-none`}
            style={{ opacity: zoomLoaded ? 1 : 0 }}
            onLoad={() => setZoomLoaded(true)}
            onError={handleZoomError}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            draggable={false}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
