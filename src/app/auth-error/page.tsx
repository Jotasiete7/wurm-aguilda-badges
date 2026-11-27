import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { signIn } from '@/auth';
import Header from '@/components/Header';
import { T } from '@/lib/i18n';
import styles from './auth-error.module.css';

interface Props {
  searchParams: Promise<{ error?: string }>;
}

export default async function AuthErrorPage({ searchParams }: Props) {
  const params = await searchParams;
  const errorCode = params?.error || 'Configuration';
  const isAccessDenied = errorCode === 'AccessDenied';

  return (
    <div>
      <Header />
      <main className={styles.container}>
        <div className={styles.card}>
          <div className={styles.iconBadge}>
            <ShieldAlert size={26} />
          </div>

          <p className={styles.eyebrow}>// {errorCode}</p>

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
