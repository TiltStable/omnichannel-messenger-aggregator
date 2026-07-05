'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User } from '@/lib/types';
import { apiFetch, clearTokens, disconnectSocket } from '@/lib/api';
import { Avatar } from './Avatar';

export function Header() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    apiFetch<User>('/api/users/me')
      .then(setUser)
      .catch(() => {});
  }, []);

  function logout() {
    clearTokens();
    disconnectSocket();
    router.push('/login');
  }

  return (
    <header className="flex items-center justify-between px-4 py-2 bg-slate-800 text-white flex-shrink-0">
      <div className="flex items-center gap-2">
        <span className="text-lg font-bold">◆ Омни</span>
        <span className="text-xs text-slate-400 hidden sm:inline">единое окно переписки</span>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/admin')}
          className="text-xs px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg transition"
        >
          ⚙ Админка
        </button>
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 hover:bg-slate-700 rounded-lg px-2 py-1 transition"
          >
            <Avatar name={user?.fullName} size={28} />
            <span className="text-sm hidden sm:inline">{user?.fullName}</span>
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-1 w-48 bg-white text-slate-700 rounded-lg shadow-lg py-1 z-50">
              <div className="px-3 py-2 border-b border-slate-100">
                <div className="text-sm font-medium">{user?.fullName}</div>
                <div className="text-xs text-slate-400">{user?.email}</div>
                <div className="text-xs text-blue-600 mt-1">
                  {user?.role === 'ADMIN' ? 'Администратор' : 'Оператор'}
                </div>
              </div>
              <button onClick={logout} className="w-full text-left px-3 py-2 hover:bg-slate-50 text-sm text-red-600">
                Выйти
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
