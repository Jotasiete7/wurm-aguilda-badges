import NextAuth, { customFetch, type DefaultSession } from "next-auth"
import Discord from "next-auth/providers/discord"
import Credentials from "next-auth/providers/credentials"
import db from "./lib/db"

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      isAdmin?: boolean;
    } & DefaultSession["user"];
  }
}

const isDev = process.env.NODE_ENV === 'development';

function cleanEnv(val?: string): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim().replace(/^["']+|["']+$/g, '').trim();
  return trimmed || undefined;
}

// Holds the most recent safe diagnostic reason code on the current Edge isolate request
let lastAuthDiagReason = '';
export function consumeLastAuthDiagReason(): string {
  const r = lastAuthDiagReason;
  lastAuthDiagReason = '';
  return r;
}

const discordClientId = cleanEnv(process.env.AUTH_DISCORD_ID || process.env.DISCORD_CLIENT_ID);
const discordClientSecret = cleanEnv(process.env.AUTH_DISCORD_SECRET || process.env.DISCORD_CLIENT_SECRET);

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  secret: cleanEnv(process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET),
  pages: {
    signIn: '/',
    error: '/auth-error',
  },
  logger: {
    error(error) {
      const cause: any = (error as any)?.cause;
      const innerErr: any = cause?.err;
      const errType = (error as any)?.type || error.name || '';
      const fullText = `${errType} | ${error.message || ''} | ${innerErr?.name || ''}: ${innerErr?.message || ''}`;

      if (!lastAuthDiagReason) {
        if (!discordClientSecret) {
          lastAuthDiagReason = 'missing_discord_secret';
        } else if (fullText.includes('invalid_client')) {
          lastAuthDiagReason = 'discord_invalid_client_secret';
        } else if (fullText.includes('invalid_grant')) {
          lastAuthDiagReason = 'discord_invalid_grant_redirect_or_code';
        } else if (fullText.includes('iss')) {
          lastAuthDiagReason = 'discord_iss_mismatch';
        } else if (fullText.includes('InvalidCheck') || fullText.includes('state')) {
          lastAuthDiagReason = 'cookie_state_mismatch';
        } else if (fullText.includes('UntrustedHost')) {
          lastAuthDiagReason = 'untrusted_host';
        } else {
          const cleanDetail = (innerErr?.message || errType || 'unknown_auth_error')
            .replace(/[^a-zA-Z0-9_:\-. ]/g, '')
            .slice(0, 60)
            .trim()
            .replace(/\s+/g, '_');
          lastAuthDiagReason = cleanDetail || 'unknown_auth_error';
        }
      }
      console.error("[GuildaAuth Error]", lastAuthDiagReason, fullText);
    },
  },
  providers: [
    Discord({
      clientId: discordClientId,
      clientSecret: discordClientSecret,
      checks: ["state"],
      client: {
        token_endpoint_auth_method: "client_secret_post",
      },
      [customFetch]: async (input, init) => {
        const headers = new Headers(init?.headers);
        if (!headers.has('User-Agent')) {
          headers.set('User-Agent', 'DiscordBot (https://wurm-aguilda-badges.pages.dev, 1.0)');
        }
        headers.set('Accept', 'application/json');

        const res = await fetch(input, { ...init, headers });
        if (!res.ok) {
          const clone = res.clone();
          const bodyText = await clone.text().catch(() => '');
          if (res.status === 401 || bodyText.includes('invalid_client')) {
            lastAuthDiagReason = 'discord_invalid_client_secret';
          } else if (res.status === 429 || bodyText.includes('1015')) {
            lastAuthDiagReason = 'discord_rate_limited_429';
          } else if (res.status === 403 || bodyText.includes('1010')) {
            lastAuthDiagReason = 'discord_cloudflare_blocked_403';
          } else if (res.status === 400 && bodyText.includes('invalid_grant')) {
            lastAuthDiagReason = 'discord_invalid_grant_redirect_or_code';
          } else {
            lastAuthDiagReason = `discord_http_${res.status}`;
          }
          console.error(`[GuildaAuth Discord HTTP ${res.status}]`, bodyText.slice(0, 300));
        }
        return res;
      },
    }),
    // DEV ONLY — removed automatically in production
    ...(isDev ? [Credentials({
      id: "teste_local",
      name: "Bypass Local",
      credentials: {},
      async authorize() {
        return { id: "dev_admin_123", name: "Administrador (Local)", image: "https://i.imgur.com/6M3h1q1.png" }
      }
    })] : []),
  ],
  callbacks: {
    async signIn({ user, profile, account }) {
      try {
        if (account?.provider === "teste_local" && user.id) {
          await db.from('users').upsert(
            { id: user.id, discord_id: user.id, username: user.name || "Admin Local", avatar: user.image },
            { onConflict: 'id' }
          );
          return true;
        }

        // For Discord: profile.id is the real Discord snowflake ID
        if (account?.provider === "discord" && profile?.id) {
          const discordId = String(profile.id);
          const discordUsername = (profile as any).username || user.name || "Adventurer";

          const { data: existingUser } = await db
            .from('users')
            .select('id')
            .eq('id', discordId)
            .maybeSingle();

          const isNewUser = !existingUser;

          const { error } = await db.from('users').upsert(
            { id: discordId, discord_id: discordId, username: discordUsername, avatar: user.image },
            { onConflict: 'id' }
          );

          if (error) {
            console.error("[GuildaAuth] Erro ao salvar usuário no banco:", error);
          }

          // Automatic "First Login" Badge
          if (isNewUser) {
            const { data: badgeExists } = await db
              .from('badges')
              .select('id')
              .eq('id', 'membro')
              .maybeSingle();

            if (badgeExists) {
              await db.from('user_badges').insert({
                id: crypto.randomUUID(),
                user_id: discordId,
                badge_id: 'membro',
                source: 'system'
              });
            }
          }
        }
      } catch (err) {
        // Never block OAuth login if non-critical DB sync experiences transient failure
        console.error("[GuildaAuth] Exceção não fatal no callback signIn:", err);
      }
      return true;
    },

    // Store Discord ID and Admin status in the JWT token (re-validated every 5 min)
    async jwt({ token, profile, account }) {
      if (account?.provider === "discord" && profile?.id) {
        token.discordId = String(profile.id);
        token.sub = String(profile.id);
      }

      const userId = (token.discordId as string) || token.sub;
      const now = Date.now();
      const lastChecked = (token.adminCheckedAt as number) || 0;

      if (userId && (account || now - lastChecked > 5 * 60 * 1000)) {
        try {
          const { data: adminRow } = await db
            .from('admins')
            .select('id')
            .eq('discord_id', userId)
            .maybeSingle();
          token.isAdmin = !!adminRow;
          token.adminCheckedAt = now;
        } catch {
          // Keep previous token.isAdmin if DB check fails
        }
      }

      return token;
    },

    // Expose Discord ID and isAdmin on the session
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.discordId as string) || token.sub || session.user.id;
        session.user.isAdmin = Boolean(token.isAdmin);
      }
      return session;
    },
  },
})
