'use client';

import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useEffect } from 'react';

export function useAdminRedirect() {
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === 'loading') return;
    if (!session || session.user.role !== 'administrador') router.replace('/');
  }, [session, status, router]);

  if (status === 'loading' || !session || session.user.role !== 'administrador') return null;
}
