# Ficha de Infraestrutura — Guilda Badges (`wurm-aguilda-badges`)

- **Papel no Ecossistema:** Mural de conquistas, medalhas e resgate de códigos da comunidade
- **URL em Produção:** https://wurm-aguilda-badges.pages.dev (Cloudflare Pages)
- **Repositório GitHub:** https://github.com/Jotasiete7/wurm-aguilda-badges
- **Catálogo Mestre Local:** `D:\Projetos\CATALOGO_GERAL.md`

## Banco de Dados (Supabase)
- **Usa Supabase?** Sim (**Banco Compartilhado** `wurm-guild`)
- **Nome do Projeto no Painel:** `wurm-guild`
- **Project ID (`SUPABASE_PROJECT_REF`):** `gzhvqprdrtudyokhgxlj`
- **Endpoint API:** `https://gzhvqprdrtudyokhgxlj.supabase.co`
- **Conta / Organização Dona:** `jaimeengelmann@gmail.com` (Org: `jotasiete`)
- **Link Direto do Painel:** https://supabase.com/dashboard/project/gzhvqprdrtudyokhgxlj

### Tabelas & RPCs Usadas por este Projeto
- **Tabelas / Views (`.from`):** `admins`, `badges`, `code_redemptions`, `codes`, `ranking_view`, `security_logs`, `user_badges`, `users`
- **RPCs (`.rpc`):** `get_wallet_v2`, `redeem_code_atomic`
