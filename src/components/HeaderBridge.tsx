'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Header } from '@ecossistema-guilda/layout/Header';
import { LanguageSwitch } from '@ecossistema-guilda/modules/LanguageSwitch';
import { useLanguage, T } from '@/lib/i18n';
import Link from 'next/link';
import agHeaderStyles from '@ecossistema-guilda/layout/Header.module.css';

interface HeaderBridgeProps {
    session: any;
    isAdmin: boolean;
    loginAction: () => Promise<void>;
    logoutAction: () => Promise<void>;
}

export const HeaderBridge: React.FC<HeaderBridgeProps> = ({ session, isAdmin, loginAction, logoutAction }) => {
    const { lang, setLang } = useLanguage();
    const pathname = usePathname();

    const navigation = [
        ...(session?.user ? [
            {
                label: (
                    <span style={pathname === '/wallet' ? { color: 'var(--ag-accent)', fontWeight: 700 } : undefined}>
                        <T en="Inventory" pt="Inventário" />
                    </span>
                ),
                href: '/wallet'
            },
        ] : []),
        {
            label: (
                <span style={pathname === '/ranking' ? { color: 'var(--ag-accent)', fontWeight: 700 } : undefined}>
                    <T en="Hall of Fame" pt="Hall da Fama" />
                </span>
            ),
            href: '/ranking'
        },
        ...(isAdmin ? [
            {
                label: (
                    <span style={pathname?.startsWith('/admin') ? { color: 'var(--ag-accent)', fontWeight: 700 } : undefined}>
                        <T en="⚔ Guild Panel" pt="⚔ Painel da Guilda" />
                    </span>
                ),
                href: '/admin',
                adminOnly: true
            }
        ] : [])
    ];

    const authData = {
        user: session?.user ? {
            name: session.user.name,
            image: session.user.image
        } : null,
        isAdmin,
        logoutForm: session?.user ? (
            <form action={logoutAction}>
                <button type="submit" className="btn" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
                    <T en="Logout" pt="Desconectar" />
                </button>
            </form>
        ) : null,
        loginButton: !session?.user && pathname !== '/' ? (
            <form action={loginAction}>
                <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem', backgroundColor: '#5865F2', borderColor: '#5865F2' }}
                >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.196.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                    </svg>
                    <T en="Sign in" pt="Entrar" />
                </button>
            </form>
        ) : null
    };

    return (
        <Header
            currentToolId="badges"
            brandSubName="Badges"
            lang={lang}
            auth={authData}
            navigation={navigation}
            LinkComponent={Link}
            extraModules={
                <LanguageSwitch
                    lang={lang}
                    onLanguageChange={setLang}
                    styles={agHeaderStyles}
                />
            }
        />
    );
};
