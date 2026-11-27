import NextAuth, { type DefaultSession } from "next-auth"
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

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  pages: {
    signIn: '/',
    error: '/auth-error',
  },
  logger: {
    error(error) {
      console.error("[GuildaAuth Error]", error.name, error.message, (error as any)?.cause || "");
    },
  },
  providers: [
    Discord({
      checks: ["state"],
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
