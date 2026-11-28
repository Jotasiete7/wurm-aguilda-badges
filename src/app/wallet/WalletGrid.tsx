'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Search, Shield, Lock, ChevronDown, ChevronRight, LayoutGrid, List } from 'lucide-react';
import BadgeCard from '@/components/BadgeCard';
import BadgeModal from '@/components/BadgeModal';
import { getBadgeImageSrc, FALLBACK_SVG } from '@/lib/badgeImage';
import styles from './WalletGrid.module.css';
import type { BadgeEntry } from '@/types/badges';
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
  const { t, lang } = useLanguage();
  const [rarityFilter, setRarityFilter] = useState<string>('Todas');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [sortBy, setSortBy] = useState<'default' | 'rarity' | 'recent'>('default');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [lockedOpen, setLockedOpen] = useState<boolean>(false);
  const [selectedBadgeId, setSelectedBadgeId] = useState<string | null>(null);

  useEffect(() => {
    const savedView = localStorage.getItem('guilda_badges_view_mode');
    if (savedView === 'grid' || savedView === 'list') {
      setViewMode(savedView);
    }
    const savedLocked = localStorage.getItem('guilda_badges_locked_open');
    if (savedLocked !== null) {
      setLockedOpen(savedLocked === 'true');
    } else {
      const ownedTotal = badges.filter((b) => b.owned).length;
      setLockedOpen(ownedTotal < badges.length / 2);
    }
  }, [badges]);

  const handleViewChange = (mode: 'grid' | 'list') => {
    setViewMode(mode);
    localStorage.setItem('guilda_badges_view_mode', mode);
  };

  const toggleLockedOpen = () => {
    setLockedOpen((prev) => {
      const next = !prev;
      localStorage.setItem('guilda_badges_locked_open', String(next));
      return next;
    });
  };

  const RARITIES = ['Todas', 'Lendaria', 'Epica', 'Rara', 'Comum'] as const;
  const RARITY_LABELS: Record<string, string> = {
    Todas: t('All', 'Todas'),
    Lendaria: t('Legendary', 'Lendária'),
    Epica: t('Epic', 'Épica'),
    Rara: t('Rare', 'Rara'),
    Comum: t('Common', 'Comum'),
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

  // Count owned badges per rarity for chip badges
  const rarityChipCounts = useMemo(() => {
    const ownedPool = badges.filter((b) => b.owned);
    const counts: Record<string, number> = { Todas: ownedPool.length };
    for (const r of ['Lendaria', 'Epica', 'Rara', 'Comum']) {
      counts[r] = ownedPool.filter((b) => normalizeKey(b.rarity) === normalizeKey(r)).length;
    }
    return counts;
  }, [badges]);

  const { ownedFiltered, lockedFiltered } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matchesFilters = (b: BadgeEntry, isLocked: boolean) => {
      if (rarityFilter !== 'Todas' && normalizeKey(b.rarity) !== normalizeKey(rarityFilter)) {
        return false;
      }
      if (categoryFilter !== 'Todas' && b.category !== categoryFilter) {
        return false;
      }
      if (q) {
        if (isLocked) return false;
        const matchName = b.name.toLowerCase().includes(q);
        const matchDesc = (b.description || '').toLowerCase().includes(q);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    };

    const sortList = (list: BadgeEntry[]) =>
      [...list].sort((a, b) => {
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

    const owned = sortList(badges.filter((b) => b.owned && matchesFilters(b, false)));
    const locked = isPublicView ? [] : sortList(badges.filter((b) => !b.owned && matchesFilters(b, true)));

    return { ownedFiltered: owned, lockedFiltered: locked };
  }, [badges, rarityFilter, categoryFilter, sortBy, searchQuery, isPublicView]);

  const selectedIndex = useMemo(
    () => (selectedBadgeId ? ownedFiltered.findIndex((b) => b.id === selectedBadgeId) : -1),
    [selectedBadgeId, ownedFiltered]
  );

  const selectedBadge = selectedIndex >= 0 ? ownedFiltered[selectedIndex] : null;

  if (badges.length === 0) {
    return (
      <div className={styles.empty}>
        <Shield size={36} className={styles.emptyIconSvg} />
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
      {/* Single-Row Sticky Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.filterGroup}>
          {RARITIES.map((r) => (
            <button
              key={r}
              onClick={() => setRarityFilter(r)}
              className={`${styles.chip} ${rarityFilter === r ? styles.chipActive : ''} ${
                r !== 'Todas' ? styles[`chip-${r.toLowerCase()}`] : ''
              }`}
            >
              <span>{RARITY_LABELS[r]}</span>
              <span className={styles.chipCount}>{rarityChipCounts[r] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className={styles.controlsGroup}>
          <div className={styles.searchWrap}>
            <Search size={14} className={styles.searchIcon} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('Search emblem...', 'Buscar insígnia...')}
              className={`input ${styles.searchInput}`}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={`input ${styles.customSelect}`}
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
            className={`input ${styles.customSelect}`}
            aria-label={t('Sort by', 'Ordenar por')}
          >
            <option value="default">{t('Sort: A–Z', 'Ordem: A–Z')}</option>
            <option value="rarity">{t('Sort: Rarity', 'Ordem: Raridade')}</option>
            <option value="recent">{t('Sort: Newest', 'Ordem: Recentes')}</option>
          </select>

          <div className={styles.viewToggle} role="group" aria-label={t('View mode', 'Modo de visualização')}>
            <button
              type="button"
              onClick={() => handleViewChange('grid')}
              className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
              title={t('Grid view', 'Visualização em grade')}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              onClick={() => handleViewChange('list')}
              className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
              title={t('List view', 'Visualização em lista')}
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Owned Badges: Grid or List */}
      {ownedFiltered.length === 0 ? (
        <div className={styles.empty} style={{ padding: '2.25rem 1.5rem' }}>
          <p>{t('No collected emblems match your filters.', 'Nenhuma insígnia conquistada corresponde aos filtros.')}</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className={styles.grid}>
          {ownedFiltered.map((badge, i) => (
            <div key={badge.id} className={styles.cardWrapper}>
              <BadgeCard
                badge={badge}
                priority={i < 12}
                onSelect={() => setSelectedBadgeId(badge.id)}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.listView}>
          {ownedFiltered.map((badge) => {
            const rKey = normalizeKey(badge.rarity);
            const dateStr = badge.date_earned
              ? new Date(badge.date_earned).toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en-US')
              : '—';
            return (
              <div
                key={badge.id}
                className={styles.listRow}
                onClick={() => setSelectedBadgeId(badge.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelectedBadgeId(badge.id)}
              >
                <img
                  src={getBadgeImageSrc(badge, 'card')}
                  alt={badge.name}
                  width={44}
                  height={44}
                  className={styles.listThumb}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src !== badge.image_url && badge.image_url) img.src = badge.image_url;
                    else img.src = FALLBACK_SVG;
                  }}
                />
                <div className={styles.listMain}>
                  <span className={styles.listName}>{badge.name}</span>
                  {badge.description && <span className={styles.listDesc}>{badge.description}</span>}
                </div>
                <span className={styles.listCategory}>{CATEGORY_LABELS[badge.category] || badge.category}</span>
                <span className={`${styles.listRarity} ${styles[`chip-${rKey}`]}`}>
                  {RARITY_LABELS[badge.rarity] || badge.rarity}
                </span>
                <span className={styles.listDate}>{dateStr}</span>
                <span className={styles.listSerial}>
                  {badge.serial_number ? `#${badge.serial_number}` : badge.total_count ?? 0}/
                  {badge.max_supply ? badge.max_supply : '∞'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Collapsible Locked Badges Section */}
      {!isPublicView && lockedFiltered.length > 0 && (
        <section className={styles.lockedSection}>
          <button type="button" onClick={toggleLockedOpen} className={styles.lockedToggleBtn}>
            <div className={styles.lockedToggleLeft}>
              <Lock size={14} />
              <span>
                {t('Locked Emblems', 'Insígnias Bloqueadas')} ({lockedFiltered.length})
              </span>
            </div>
            <div className={styles.lockedToggleRight}>
              <span>{lockedOpen ? t('Hide', 'Ocultar') : t('Reveal silhouettes', 'Mostrar silhuetas')}</span>
              {lockedOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            </div>
          </button>

          {lockedOpen && (
            <div className={styles.grid} style={{ marginTop: '0.85rem' }}>
              {lockedFiltered.map((badge) => (
                <div key={badge.id} className={styles.cardWrapper}>
                  <BadgeCard badge={badge} priority={false} />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Single Shared Modal Instance with ← / → Navigation */}
      {selectedBadge && (
        <BadgeModal
          badge={selectedBadge}
          onClose={() => setSelectedBadgeId(null)}
          hasPrev={selectedIndex > 0}
          hasNext={selectedIndex < ownedFiltered.length - 1}
          onPrev={() => {
            if (selectedIndex > 0) setSelectedBadgeId(ownedFiltered[selectedIndex - 1].id);
          }}
          onNext={() => {
            if (selectedIndex < ownedFiltered.length - 1) setSelectedBadgeId(ownedFiltered[selectedIndex + 1].id);
          }}
        />
      )}
    </div>
  );
}
