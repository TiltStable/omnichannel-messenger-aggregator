'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAccessToken } from '@/lib/api';

// Корневая страница: редирект на /chat или /login
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    if (getAccessToken()) router.replace('/chat');
    else router.replace('/login');
  }, [router]);
  return (
    <div className="flex h-screen items-center justify-center text-slate-400">
      Загрузка...
    </div>
  );
}
