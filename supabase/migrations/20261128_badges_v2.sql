-- Guilda Badges v2 — Performance Indexes, Ranked Views & Consolidated Wallet RPC
-- Run once in the Supabase SQL Editor. The Next.js app includes an automatic fallback if not yet applied.

-- 0. Cleanup legacy duplicate badge ('jackal Returns 2026' with 0 claims) & fix Winery Gala 2026
DELETE FROM public.code_redemptions WHERE code_id IN (SELECT id FROM public.codes WHERE badge_id = '2145286c-dc38-4f65-9ee7-f7760ba873f0');
DELETE FROM public.codes WHERE badge_id = '2145286c-dc38-4f65-9ee7-f7760ba873f0';
DELETE FROM public.badges WHERE id = '2145286c-dc38-4f65-9ee7-f7760ba873f0';

UPDATE public.badges
SET name = 'Winery Gala 2026', image_url = 'https://i.postimg.cc/SxtxTjvZ/image.png'
WHERE id = '868d1d87-47c1-464d-9a2b-1f0b69cea25c';

UPDATE public.codes
SET code = 'WINERYGALA2026SHOWDEVINHOS'
WHERE code = 'WINERYGALA2027SHOWDEVINHOS';

INSERT INTO public.badges (id, name, description, image_url, category, rarity, max_supply)
VALUES (
  'c0262026-a71d-4e9b-9c26-2026feedbabe',
  'Retrospectiva 2026 — Quem Viveu, Viu!',
  E'Do Sabonete na bigorna à Lua de Jackal; dos Pomos de Ouro ao brinde da Winery Gala.\n\nCada canto deste brasão guarda um capítulo de 2026. Amplie a relíquia e veja quantas memórias você consegue reconhecer. Quem viveu, viu!',
  'https://i.postimg.cc/DZ46JWtt/image.png',
  'Evento',
  'Lendaria',
  NULL
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  image_url = EXCLUDED.image_url,
  category = EXCLUDED.category,
  rarity = EXCLUDED.rarity;

INSERT INTO public.codes (id, code, badge_id, max_uses, expires_at, note)
VALUES (
  'c0de2026-a71d-4e9b-9c26-2026feedbabe',
  'RETROSPECTIVAGUILDA2026VIVEMOS',
  'c0262026-a71d-4e9b-9c26-2026feedbabe',
  NULL,
  NULL,
  'Retrospectiva Oficial A Guilda 2026'
)
ON CONFLICT (code) DO NOTHING;

-- 1. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_user_badges_badge_date
  ON public.user_badges (badge_id, date_earned ASC, id ASC);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id
  ON public.user_badges (user_id);

-- 2. Ranked Claims View (computes serial_number and total_count in Postgres)
CREATE OR REPLACE VIEW public.badge_claims_ranked AS
SELECT
  ub.id,
  ub.user_id,
  ub.badge_id,
  ub.date_earned,
  ub.source,
  ROW_NUMBER() OVER (PARTITION BY ub.badge_id ORDER BY ub.date_earned ASC, ub.id ASC)::INT AS serial_number,
  COUNT(*) OVER (PARTITION BY ub.badge_id)::INT AS total_count
FROM public.user_badges ub;

GRANT SELECT ON public.badge_claims_ranked TO anon, authenticated, service_role;

-- 3. Pre-aggregated Hall of Fame View
CREATE OR REPLACE VIEW public.ranking_view AS
SELECT
  u.id,
  COALESCE(NULLIF(TRIM(u.display_name), ''), u.username, 'Aventureiro') AS name,
  u.username AS discord_name,
  u.avatar,
  COUNT(CASE WHEN b.rarity = 'Lendaria' THEN 1 END)::INT AS lendaria,
  COUNT(CASE WHEN b.rarity = 'Epica' THEN 1 END)::INT AS epica,
  COUNT(CASE WHEN b.rarity = 'Rara' THEN 1 END)::INT AS rara,
  COUNT(CASE WHEN b.rarity = 'Comum' THEN 1 END)::INT AS comum,
  COUNT(ub.id)::INT AS badge_count,
  (
    COUNT(CASE WHEN b.rarity = 'Lendaria' THEN 1 END) * 4 +
    COUNT(CASE WHEN b.rarity = 'Epica' THEN 1 END) * 3 +
    COUNT(CASE WHEN b.rarity = 'Rara' THEN 1 END) * 2 +
    COUNT(CASE WHEN b.rarity = 'Comum' THEN 1 END)
  )::INT AS total_score
FROM public.users u
INNER JOIN public.user_badges ub ON ub.user_id = u.id
INNER JOIN public.badges b ON b.id = ub.badge_id
GROUP BY u.id, u.display_name, u.username, u.avatar
ORDER BY total_score DESC, badge_count DESC;

GRANT SELECT ON public.ranking_view TO anon, authenticated, service_role;

-- 4. Single-Roundtrip Wallet & Public Profile RPC
CREATE OR REPLACE FUNCTION public.get_wallet_v2(
  p_user_id TEXT,
  p_only_owned BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH user_row AS (
    SELECT id, username, display_name, avatar
    FROM public.users
    WHERE id = p_user_id
    LIMIT 1
  ),
  badge_totals AS (
    SELECT badge_id, COUNT(*)::INT AS total_count
    FROM public.user_badges
    GROUP BY badge_id
  ),
  badge_list AS (
    SELECT
      b.id,
      b.name,
      b.description,
      b.image_url,
      b.category,
      b.rarity,
      b.max_supply,
      r.date_earned,
      r.source,
      (r.id IS NOT NULL) AS owned,
      r.serial_number,
      COALESCE(bt.total_count, 0) AS total_count
    FROM public.badges b
    LEFT JOIN public.badge_claims_ranked r
      ON r.badge_id = b.id AND r.user_id = p_user_id
    LEFT JOIN badge_totals bt
      ON bt.badge_id = b.id
    WHERE (NOT p_only_owned OR r.id IS NOT NULL)
    ORDER BY (r.id IS NOT NULL) DESC, b.name ASC
  )
  SELECT jsonb_build_object(
    'user', (SELECT to_jsonb(user_row) FROM user_row),
    'total_badges', (SELECT COUNT(*)::INT FROM public.badges),
    'badges', COALESCE((SELECT jsonb_agg(to_jsonb(badge_list)) FROM badge_list), '[]'::jsonb)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_wallet_v2(TEXT, BOOLEAN) TO anon, authenticated, service_role;
