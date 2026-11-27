import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { signIn } from '@/auth';
import Header from '@/components/Header';
import { T } from '@/lib/i18n';
import styles from './auth-error.module.css';

interface Props {
  searchParams: Promise<{ error?: string; reason?: string }>;
}

const REASON_MESSAGES: Record<string, { pt: string; en: string }> = {
  missing_discord_secret: {
    pt: 'A variável AUTH_DISCORD_SECRET não está definida nas variáveis de ambiente de Produção do Cloudflare Pages.',
    en: 'The AUTH_DISCORD_SECRET variable is missing in Cloudflare Pages Production Environment Variables.',
  },
  discord_invalid_client_secret: {
    pt: 'O Discord recusou o AUTH_DISCORD_SECRET (401 invalid_client). O Client Secret no Cloudflare Pages está diferente do Secret atual no Discord Developer Portal.',
    en: 'Discord rejected AUTH_DISCORD_SECRET (401 invalid_client). The secret in Cloudflare Pages does not match Discord Developer Portal.',
  },
  discord_rate_limited_429: {
    pt: 'O IP compartilhado da Cloudflare sofreu rate-limit temporário na API do Discord (HTTP 429). Aguarde 1 minuto e tente novamente.',
    en: 'Cloudflare shared IP hit a temporary rate-limit on Discord API (HTTP 429). Wait 1 minute and try again.',
  },
  discord_cloudflare_blocked_403: {
    pt: 'A proteção do Discord bloqueou a requisição de saída (HTTP 403). Tente novamente em instantes.',
    en: 'Discord firewall blocked the outbound request (HTTP 403). Please try again shortly.',
  },
  discord_invalid_grant_redirect_or_code: {
    pt: 'Código OAuth expirado ou já utilizado (400 invalid_grant). Clique abaixo para iniciar um novo login limpo.',
    en: 'OAuth code expired or already used (400 invalid_grant). Click below to start a fresh login.',
  },
  cookie_state_mismatch: {
    pt: 'O cookie de segurança da sessão expirou ou foi bloqueado pelo navegador. Clique abaixo para tentar novamente.',
    en: 'The session state cookie expired or was blocked by the browser. Click below to try again.',
  },
};

export default async function AuthErrorPage({ searchParams }: Props) {
  const params = await searchParams;
  const errorCode = params?.error || 'Configuration';
  const reasonCode = params?.reason || '';
  const isAccessDenied = errorCode === 'AccessDenied';
  const specificDiag = reasonCode ? REASON_MESSAGES[reasonCode] : null;

  return (
    <div>
      <Header />
      <main className={styles.container}>
        <div className={styles.card}>
          <div className={styles.iconBadge}>
            <ShieldAlert size={26} />
          </div>

          <p className={styles.eyebrow}>// {reasonCode || errorCode}</p>

          <h1 className={styles.title}>
            {isAccessDenied ? (
              <T en="Authorization Cancelled" pt="Autorização Cancelada" />
            ) : (
              <T en="Discord Connection Failed" pt="Falha na Conexão com o Discord" />
            )}
          </h1>

          <p className={styles.desc}>
            {isAccessDenied ? (
              <T
                en="You cancelled the Discord authorization prompt. Whenever you're ready, connect again to view your wallet."
                pt="Você cancelou a autorização no Discord. Quando quiser acessar seu inventário de insígnias, basta conectar novamente."
              />
            ) : specificDiag ? (
              <T en={specificDiag.en} pt={specificDiag.pt} />
            ) : (
              <T
                en="We couldn't complete the OAuth handshake with Discord. This usually happens if the login session expired, if you clicked twice, or if the server's Discord OAuth secret needs updating."
                pt="Não foi possível concluir a validação OAuth com o Discord. Isso costuma ocorrer se o tempo da janela expirou, em cliques duplos, ou caso a chave OAuth do servidor precise ser sincronizada."
              />
            )}
          </p>

          <div className={styles.actions}>
            <form
              action={async () => {
                'use server';
                await signIn('discord', { redirectTo: '/wallet' });
              }}
            >
              <button type="submit" className={`btn btn-primary ${styles.retryBtn}`}>
                <T en="Try Sign in with Discord Again" pt="Tentar Entrar com Discord Novamente" />
              </button>
            </form>

            <div className={styles.secondaryRow}>
              <Link href="/" className="btn">
                <T en="Back to Home" pt="Voltar ao Início" />
              </Link>
              <Link href="/ranking" className="btn btn-accent">
                <T en="Hall of Fame" pt="Hall da Fama" />
              </Link>
            </div>
          </div>

          {!isAccessDenied && (
            <details className={styles.adminDetails}>
              <summary className={styles.adminSummary}>
                <T en="⚙ Diagnostic Checklist (Guild Admins)" pt="⚙ Diagnóstico Técnico (Admins da Guilda)" />
              </summary>
              <div className={styles.adminBox}>
                <T
                  en={
                    <>
                      1. In <strong>Cloudflare Pages → Settings → Environment Variables</strong>, verify that <code>AUTH_DISCORD_ID</code> and <code>AUTH_DISCORD_SECRET</code> match the current Client Secret in the Discord Developer Portal (App ID <code>1498416167298269244</code>), then trigger a redeploy.<br />
                      2. Confirm the OAuth2 Redirect URI includes <code>https://wurm-aguilda-badges.pages.dev/api/auth/callback/discord</code>.
                    </>
                  }
                  pt={
                    <>
                      1. No painel <strong>Cloudflare Pages → Settings → Environment Variables</strong>, confira se <code>AUTH_DISCORD_SECRET</code> coincide com o Client Secret atual no Discord Developer Portal (App ID <code>1498416167298269244</code>) e faça um redeploy.<br />
                      2. Confirme se em OAuth2 Redirects consta <code>https://wurm-aguilda-badges.pages.dev/api/auth/callback/discord</code>.
                    </>
                  }
                />
              </div>
            </details>
          )}
        </div>
      </main>
    </div>
  );
}
