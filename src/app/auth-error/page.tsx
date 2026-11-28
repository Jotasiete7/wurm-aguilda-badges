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

const isDev = process.env.NODE_ENV === 'development';

const REASON_MESSAGES: Record<string, { pt: string; en: string }> = {
  missing_discord_secret: {
    pt: 'A variável AUTH_DISCORD_SECRET não está definida no ambiente local.',
    en: 'The AUTH_DISCORD_SECRET variable is missing in the local environment.',
  },
  discord_invalid_client_secret: {
    pt: 'O Discord recusou o AUTH_DISCORD_SECRET (401 invalid_client).',
    en: 'Discord rejected AUTH_DISCORD_SECRET (401 invalid_client).',
  },
  discord_rate_limited_429: {
    pt: 'Rate-limit temporário na API do Discord (HTTP 429). Aguarde 1 minuto e tente novamente.',
    en: 'Temporary rate-limit on Discord API (HTTP 429). Wait 1 minute and try again.',
  },
  discord_cloudflare_blocked_403: {
    pt: 'A requisição de saída recebeu HTTP 403. Tente novamente em instantes.',
    en: 'Outbound request received HTTP 403. Please try again shortly.',
  },
  discord_invalid_grant_redirect_or_code: {
    pt: 'Código OAuth expirado ou já utilizado (400 invalid_grant). Inicie um novo login.',
    en: 'OAuth code expired or already used (400 invalid_grant). Start a fresh login.',
  },
  cookie_state_mismatch: {
    pt: 'O cookie de estado da sessão expirou. Clique abaixo para tentar novamente.',
    en: 'The session state cookie expired. Click below to try again.',
  },
};

export default async function AuthErrorPage({ searchParams }: Props) {
  const params = await searchParams;
  const errorCode = params?.error || 'Configuration';
  const reasonCode = isDev ? (params?.reason || '') : '';
  const isAccessDenied = errorCode === 'AccessDenied';
  const specificDiag = isDev && reasonCode ? REASON_MESSAGES[reasonCode] : null;
  const eyebrowLabel = isAccessDenied ? 'ACCESS_DENIED' : (isDev && reasonCode ? reasonCode : 'AUTH_ERROR');

  return (
    <div>
      <Header />
      <main className={styles.container}>
        <div className={styles.card}>
          <div className={styles.iconBadge}>
            <ShieldAlert size={26} />
          </div>

          <p className={styles.eyebrow}>// {eyebrowLabel}</p>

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
                en="We couldn't complete the sign-in session with Discord. Your browser session may have expired or been interrupted. Click below to try again."
                pt="Não foi possível concluir a sessão de entrada com o Discord. A janela de autorização pode ter expirado ou sido interrompida. Clique abaixo para tentar novamente."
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

          {isDev && !isAccessDenied && (
            <details className={styles.adminDetails}>
              <summary className={styles.adminSummary}>
                ⚙ Diagnóstico Local (Dev Only)
              </summary>
              <div className={styles.adminBox}>
                Verifique as variáveis OAuth locais em <code>.env.local</code> ou use o botão de teste local na Home.
              </div>
            </details>
          )}
        </div>
      </main>
    </div>
  );
}
