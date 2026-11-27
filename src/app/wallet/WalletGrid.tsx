'use client';

import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import BadgeCard from '@/components/BadgeCard';
import styles from './WalletGrid.module.css';
import type { BadgeEntry } from './page';
import { useLanguage } from '@/lib/i18n';

interface Props {
  badges: BadgeEntry[];
  isPublicView?: boolean;
}

const RARITY_ORDER: Record<string, number> = {
  lendaria: 4,
  epica: 3,
  rara: 2,
  comum: 1,
};

function normalizeKey(str: string): string {
  return (str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export default function WalletGrid({ badges, isPublicView = false }: Props) {
  const { t } = useLanguage();
  const [rarityFilter, setRarityFilter] = useState<string>('Todas');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [sortBy, setSortBy] = useState<'default' | 'rarity' | 'recent'>('default');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showGhosts, setShowGhosts] = useState(true);

  const RARITIES = ['Todas', 'Comum', 'Rara', 'Epica', 'Lendaria'] as const;
  const RARITY_LABELS: Record<string, string> = {
    Todas: t('All', 'Todas'),
    Comum: t('Common', 'Comum'),
    Rara: t('Rare', 'Rara'),
    Epica: t('Epic', 'Épica'),
    Lendaria: t('Legendary', 'Lendária'),
  };

  const CATEGORY_LABELS: Record<string, string> = {
    Todas: t('All Categories', 'Todas Categorias'),
    Evento: t('Event', 'Evento'),
    'Ofício': t('Craft', 'Ofício'),
    'Contribuição': t('Contribution', 'Contribuição'),
    Combate: t('Combat', 'Combate'),
    'Território': t('Territory', 'Território'),
    Segredo: t('Secret', 'Segredo'),
  };

  const availableCategories = useMemo(() => {
    const cats = Array.from(new Set(badges.map((b) => b.category).filter(Boolean)));
    return ['Todas', ...cats];
  }, [badges]);

  const hasAnyGhosts = useMemo(() => badges.some((b) => !b.owned), [badges]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = badges.filter((b) => {
      if (!isPublicView && !showGhosts && !b.owned) return false;
      if (rarityFilter !== 'Todas' && normalizeKey(b.rarity) !== normalizeKey(rarityFilter)) {
        return false;
      }
      if (categoryFilter !== 'Todas' && b.category !== categoryFilter) {
        return false;
      }
      if (q) {
        if (!b.owned && !isPublicView) return false; // Locked badges hide their names as ???
        const matchName = b.name.toLowerCase().includes(q);
        const matchDesc = (b.description || '').toLowerCase().includes(q);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      // Keep owned badges first in personal wallet view
      if (!isPublicView) {
        if (a.owned && !b.owned) return -1;
        if (!a.owned && b.owned) return 1;
      }

      if (sortBy === 'rarity') {
        const diff = (RARITY_ORDER[normalizeKey(b.rarity)] || 0) - (RARITY_ORDER[normalizeKey(a.rarity)] || 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'recent') {
        const tA = a.date_earned ? new Date(a.date_earned).getTime() : 0;
        const tB = b.date_earned ? new Date(b.date_earned).getTime() : 0;
        if (tB !== tA) return tB - tA;
      }

      return a.name.localeCompare(b.name);
    });
  }, [badges, rarityFilter, categoryFilter, sortBy, searchQuery, showGhosts, isPublicView]);

  const ownedCount = filtered.filter((b) => b.owned).length;
  const ghostCount = filtered.filter((b) => !b.owned).length;

  if (badges.length === 0) {
    return (
      <div className={styles.empty}>
        <span className={styles.emptyIcon}>🎒</span>
        <h2>
          {isPublicView
            ? t('No badges collected yet', 'Nenhuma insígnia conquistada ainda')
            : t('No badges registered', 'Nenhuma insígnia cadastrada')}
        </h2>
        <p>
          {isPublicView
            ? t('This adventurer has not claimed any emblems yet.', 'Este aventureiro ainda não resgatou emblemas.')
            : t('Wait for the Guild Master to forge the first badges.', 'Aguarde o Mestre da Guilda forjar as primeiras insígnias.')}
        </p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Filter & Search Bar */}
      <div className={styles.filterBar}>
        <div className={styles.topRow}>
          <div className={styles.filterGroup}>
            {RARITIES.map((r) => (
              <button
                key={r}
                onClick={() => setRarityFilter(r)}
                className={`${styles.chip} ${rarityFilter === r ? styles.chipActive : ''} ${r !== 'Todas' ? styles[`chip-${r.toLowerCase()}`] : ''}`}
              >
                {RARITY_LABELS[r]}
              </button>
            ))}
          </div>

          {!isPublicView && hasAnyGhosts && (
            <button
              onClick={() => setShowGhosts((v) => !v)}
              className={`${styles.ghostToggle} ${showGhosts ? styles.ghostToggleActive : ''}`}
            >
              {showGhosts ? t('🔒 Hide locked', '🔒 Ocultar bloqueadas') : t('🔒 Show locked', '🔒 Mostrar bloqueadas')}
            </button>
          )}
        </div>

        <div className={styles.controlsRow}>
          <div className={styles.searchWrap}>
            <Search size={14} className={styles.searchIcon} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('Search emblem by name...', 'Buscar insígnia pelo nome...')}
              className={`input ${styles.searchInput}`}
            />
          </div>

          <div className={styles.selectGroup}>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={`input ${styles.compactSelect}`}
              aria-label={t('Filter by category', 'Filtrar por categoria')}
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat] || cat}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'default' | 'rarity' | 'recent')}
              className={`input ${styles.compactSelect}`}
              aria-label={t('Sort by', 'Ordenar por')}
            >
              <option value="default">{t('Sort: A–Z', 'Ordem: A–Z')}</option>
              <option value="rarity">{t('Sort: Rarity', 'Ordem: Raridade')}</option>
              <option value="recent">{t('Sort: Newest', 'Ordem: Mais recentes')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Count line */}
      <p className={styles.countLine}>
        <span>
          {ownedCount} {ownedCount === 1 ? t('collected', 'coletada') : t('collected', 'coletadas')}
        </span>
        {ghostCount > 0 && showGhosts && !isPublicView && (
          <span className={styles.ghostCount}>
            {' '}· {ghostCount} {ghostCount === 1 ? t('locked', 'bloqueada') : t('locked', 'bloqueadas')}
          </span>
        )}
      </p>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className={styles.empty} style={{ padding: '2.5rem 1.5rem' }}>
          <p>{t('No emblems match your current filters.', 'Nenhuma insígnia corresponde aos filtros selecionados.')}</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map((badge, i) => (
            <div
              key={badge.id}
              className={styles.cardWrapper}
              style={{ '--delay': Math.min(i, 12) } as React.CSSProperties}
            >
              <BadgeCard badge={badge} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
