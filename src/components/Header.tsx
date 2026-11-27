import React from 'react';
import { auth, signIn, signOut } from '@/auth';
import { HeaderBridge } from './HeaderBridge';

export default async function Header() {
  const session = await auth();
  const isAdmin = Boolean(session?.user?.isAdmin);

  const loginAction = async () => {
    "use server"
    await signIn('discord', { redirectTo: '/wallet' })
  };

  const logoutAction = async () => {
    "use server"
    await signOut({ redirectTo: '/' })
  };

  return (
    <HeaderBridge
      session={session}
      isAdmin={isAdmin}
      loginAction={loginAction}
      logoutAction={logoutAction}
    />
  );
}
