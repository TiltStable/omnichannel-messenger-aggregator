'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, Channel, ChannelType, ConnectionMode } from '@/lib/types';
import { apiFetch, getAccessToken } from '@/lib/api';
import { Header } from '@/components/Header';
import { Avatar } from '@/components/Avatar';
import { channelMeta } from '@/lib/utils';

export default function AdminPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'users' | 'channels'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [authChecked, setAuthChecked] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace('/login');
      return;
    }
    setAuthChecked(true);
  }, [router]);

  async function loadAll() {
    try {
      const [u, c, me] = await Promise.all([
        apiFetch<User[]>('/api/users'),
        apiFetch<Channel[]>('/api/channels'),
        apiFetch<User>('/api/users/me'),
      ]);
      setUsers(u);
      setChannels(c);
      setCurrentUser(me);
      if (me.role !== 'ADMIN') {
        router.replace('/chat');
      }
    } catch {}
  }

  useEffect(() => {
    if (authChecked) loadAll();
  }, [authChecked]);

  if (!authChecked || !currentUser) {
    return <div className="flex h-screen items-center justify-center text-slate-400">Загрузка...</div>;
  }

  return (
    <div className="flex flex-col h-screen">
      <Header />
      <div className="flex-1 overflow-y-auto bg-slate-50 p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-2 mb-6">
            <button onClick={() => router.push('/chat')} className="text-slate-500 hover:text-slate-700 text-sm">← Назад</button>
            <h1 className="text-2xl font-bold text-slate-800 ml-2">Администрирование</h1>
          </div>

          {/* Табы */}
          <div className="flex gap-1 mb-4 bg-white p-1 rounded-lg border border-slate-200 w-fit">
            <TabBtn active={tab === 'users'} onClick={() => setTab('users')}>Сотрудники</TabBtn>
            <TabBtn active={tab === 'channels'} onClick={() => setTab('channels')}>Мессенджеры</TabBtn>
          </div>

          {tab === 'users' && <UsersTab users={users} currentUserId={currentUser.id} onChange={loadAll} />}
          {tab === 'channels' && <ChannelsTab channels={channels} onChange={loadAll} />}
        </div>
      </div>
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-md text-sm font-medium transition ${
        active ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  );
}

// ============ Сотрудники ============
function UsersTab({ users, currentUserId, onChange }: { users: User[]; currentUserId: number; onChange: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ email: '', fullName: '', password: '', role: 'OPERATOR' });

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/users', { method: 'POST', body: JSON.stringify(form) });
      setForm({ email: '', fullName: '', password: '', role: 'OPERATOR' });
      setShowForm(false);
      onChange();
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function toggleActive(u: User) {
    try {
      await apiFetch(`/api/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !u.isActive }) });
      onChange();
    } catch (e: any) { alert(e.message); }
  }

  async function changeRole(u: User) {
    const newRole = u.role === 'ADMIN' ? 'OPERATOR' : 'ADMIN';
    try {
      await apiFetch(`/api/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ role: newRole }) });
      onChange();
    } catch (e: any) { alert(e.message); }
  }

  async function resetPassword(u: User) {
    const pwd = prompt(`Новый пароль для ${u.fullName}:`);
    if (!pwd) return;
    try {
      await apiFetch(`/api/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ password: pwd }) });
      alert('Пароль изменён');
    } catch (e: any) { alert(e.message); }
  }

  async function removeUser(u: User) {
    if (!confirm(`Удалить сотрудника ${u.fullName}?`)) return;
    try {
      await apiFetch(`/api/users/${u.id}`, { method: 'DELETE' });
      onChange();
    } catch (e: any) { alert(e.message); }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-slate-200">
        <h2 className="font-semibold text-slate-800">Сотрудники ({users.length})</h2>
        <button onClick={() => setShowForm(!showForm)} className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
          + Добавить
        </button>
      </div>

      {showForm && (
        <form onSubmit={createUser} className="p-4 border-b border-slate-200 bg-slate-50 grid grid-cols-1 md:grid-cols-2 gap-3">
          <input type="email" placeholder="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <input placeholder="ФИО" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <input type="password" placeholder="Пароль" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="px-3 py-2 border border-slate-300 rounded-lg text-sm">
            <option value="OPERATOR">Оператор</option>
            <option value="ADMIN">Администратор</option>
          </select>
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">Создать</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-slate-600 text-sm">Отмена</button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-100">
        {users.map((u) => (
          <div key={u.id} className="flex items-center gap-3 p-4">
            <Avatar name={u.fullName} size={40} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-800">{u.fullName}</span>
                {u.id === currentUserId && <span className="text-xs text-blue-600">(вы)</span>}
                <span className={`text-xs px-2 py-0.5 rounded-full ${u.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>
                  {u.role === 'ADMIN' ? 'Админ' : 'Оператор'}
                </span>
                {!u.isActive && <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">отключён</span>}
              </div>
              <div className="text-xs text-slate-500">{u.email}</div>
            </div>
            <div className="flex gap-1">
              {u.id !== currentUserId ? (
                <>
                  <button onClick={() => changeRole(u)} className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded">роль</button>
                  <button onClick={() => resetPassword(u)} className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded">пароль</button>
                  <button onClick={() => toggleActive(u)} className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded">{u.isActive ? 'откл' : 'вкл'}</button>
                  <button onClick={() => removeUser(u)} className="text-xs px-2 py-1 text-red-600 hover:bg-red-50 rounded">удалить</button>
                </>
              ) : (
                <>
                  <button onClick={() => resetPassword(u)} className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded">пароль</button>
                  <span className="text-xs px-2 py-1 text-slate-400 self-center">нельзя изменить себя</span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============ Мессенджеры ============
function ChannelsTab({ channels, onChange }: { channels: Channel[]; onChange: () => void }) {
  async function toggleChannel(c: Channel) {
    const status = c.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    try {
      await apiFetch(`/api/channels/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      onChange();
    } catch (e: any) { alert(e.message); }
  }

  async function changeMode(c: Channel) {
    const newMode = c.mode === 'BOT' ? 'PHONE' : 'BOT';
    try {
      await apiFetch(`/api/channels/${c.id}`, { method: 'PATCH', body: JSON.stringify({ mode: newMode }) });
      onChange();
    } catch (e: any) { alert(e.message); }
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="p-4 border-b border-slate-200">
        <h2 className="font-semibold text-slate-800">Подключённые мессенджеры</h2>
        <p className="text-xs text-slate-500 mt-1">
          В демо-режиме работают мок-коннекторы. Реальные токены подключаются при предоставлении доступов.
        </p>
      </div>
      <div className="divide-y divide-slate-100">
        {channels.map((c) => {
          const meta = channelMeta[c.type as ChannelType];
          return (
            <div key={c.id} className="flex items-center gap-3 p-4">
              <div className={`w-12 h-12 rounded-xl ${meta.color} text-white flex items-center justify-center font-bold text-sm`}>
                {meta.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-slate-800">{meta.label}</div>
                <div className="text-xs text-slate-500">{c.name}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Режим: {c.mode === 'BOT' ? 'Бот' : 'Номер телефона'}
                  {c.type === 'MAX' && c.mode === 'PHONE' && ' (недоступно для MAX)'}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className={`text-xs px-2 py-0.5 rounded-full ${c.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                  {c.status === 'ACTIVE' ? 'активен' : 'выключен'}
                </span>
                <div className="flex gap-1">
                  {c.type !== 'MAX' && (
                    <button onClick={() => changeMode(c)} className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded">режим</button>
                  )}
                  <button onClick={() => toggleChannel(c)} className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded">
                    {c.status === 'ACTIVE' ? 'выкл' : 'вкл'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
