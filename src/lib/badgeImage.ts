import manifestData from './badgeManifest.json';

const manifest: Record<string, string> = manifestData;

export const FALLBACK_SVG = `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144"><rect width="144" height="144" rx="12" fill="%23111"/><circle cx="72" cy="72" r="44" fill="none" stroke="%23333" stroke-width="2"/></svg>`;

export const FALLBACK_MODAL_SVG = `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" rx="16" fill="%23111"/><circle cx="120" cy="120" r="76" fill="none" stroke="%23333" stroke-width="2"/></svg>`;

/**
 * Returns the optimal WebP path with content-hash cache buster if the badge exists
 * in the local static manifest, or falls back directly to badge.image_url (0 404s).
 */
export function getBadgeImageSrc(
  badge: { id: string; image_url: string },
  variant: 'card' | 'full' = 'card'
): string {
  const hash = manifest[badge.id];
  if (hash) {
    const suffix = variant === 'full' ? '-full' : '';
    return `/badges/${badge.id}${suffix}.webp?v=${hash}`;
  }
  return badge.image_url || (variant === 'full' ? FALLBACK_MODAL_SVG : FALLBACK_SVG);
}
