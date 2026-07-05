'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Dialog, Message, Template } from '@/lib/types';
import { apiFetch, getAccessToken, getSocket, connectSocket } from '@/lib/api';
import { Header } from '@/components/Header';
import { DialogList } from '@/components/DialogList';
import { ChatWindow } from '@/components/ChatWindow';
import { ContactPanel } from '@/components/ContactPanel';
import { SearchModal } from '@/components/SearchModal';

export default function ChatPage() {
  const router = useRouter();
  const [selectedDialog, setSelectedDialog] = useState<Dialog | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [authChecked, setAuthChecked] = useState(false);

  // Проверка авторизации
  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      router.replace('/login');
      return;
    }
    connectSocket(token);
    setAuthChecked(true);
  }, [router]);

  // Загрузка шаблонов (для быстрых ответов)
  useEffect(() => {
    if (!authChecked) return;
    apiFetch<Template[]>('/api/templates').then(setTemplates).catch(() => {});
  }, [authChecked]);

  // WebSocket:实时 обновления
  useEffect(() => {
    if (!authChecked) return;
    const socket = getSocket();
    const onNewMessage = (msg: Message) => {
      // Обновляем список диалогов
      setRefreshKey((k) => k + 1);
      // Если сообщение в выбранном диалоге — обновляем ленту
      if (selectedDialog && msg.dialogId === selectedDialog.id) {
        // ChatWindow сам перезагрузит через свой useEffect
      }
    };
    const onMessageUpdated = () => setRefreshKey((k) => k + 1);
    const onDialogUpdated = () => setRefreshKey((k) => k + 1);

    socket.on('message:new', onNewMessage);
    socket.on('message:updated', onMessageUpdated);
    socket.on('dialog:updated', onDialogUpdated);

    return () => {
      socket.off('message:new', onNewMessage);
      socket.off('message:updated', onMessageUpdated);
      socket.off('dialog:updated', onDialogUpdated);
    };
  }, [authChecked, selectedDialog]);

  const triggerRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  // Открытие диалога из поиска
  async function pickDialog(id: number) {
    try {
      const d = await apiFetch<Dialog>(`/api/dialogs/${id}`);
      setSelectedDialog(d);
    } catch {}
  }

  if (!authChecked) {
    return <div className="flex h-screen items-center justify-center text-slate-400">Загрузка...</div>;
  }

  return (
    <div className="flex flex-col h-screen">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        {/* Список диалогов */}
        <div className="w-full md:w-80 lg:w-96 flex-shrink-0">
          <DialogList
            selectedId={selectedDialog?.id ?? null}
            onSelect={setSelectedDialog}
            refreshKey={refreshKey}
            search={search}
            onOpenSearch={() => setSearchOpen(true)}
          />
        </div>

        {/* Окно чата */}
        <ChatWindow dialog={selectedDialog} onMessagesChange={triggerRefresh} templates={templates} />

        {/* Панель клиента */}
        <ContactPanel dialog={selectedDialog} onChange={triggerRefresh} />
      </div>

      {/* Модальный поиск */}
      {searchOpen && (
        <SearchModal onClose={() => setSearchOpen(false)} onPickDialog={pickDialog} />
      )}
    </div>
  );
}
