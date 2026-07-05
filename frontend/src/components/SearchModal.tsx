'use client';

import { useState } from 'react';
import { Dialog, Message } from '@/lib/types';
import { apiFetch } from '@/lib/api';
import { Avatar } from './Avatar';
import { channelMeta, formatMessageTime } from '@/lib/utils';

interface Props {
  onClose: () => void;
  onPickDialog: (id: number) => void;
}

interface SearchResult {
  contacts: any[];
  dialogs: Dialog[];
  messages: (Message & { dialog?: Dialog })[];
}

export function SearchModal({ onClose, onPickDialog }: Props) {
  const [q, setQ] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSearch(value: string) {
    setQ(value);
    if (value.trim().length < 2) {
      setResult(null);
      return;
    }
    setLoading(true);
    try {
      const r = await apiFetch<SearchResult>(`/api/search?q=${encodeURIComponent(value)}`);
      setResult(r);
    } catch {
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const hasResults = result && (result.contacts.length || result.dialogs.length || result.messages.length);

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center pt-20 px-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[70vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        {/* Поле поиска */}
        <div className="p-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="text-xl">🔍</span>
            <input
              autoFocus
              value={q}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Поиск по имени, телефону или тексту сообщений..."
              className="flex-1 text-lg outline-none"
            />
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 px-2">✕</button>
          </div>
        </div>

        {/* Результаты */}
        <div className="flex-1 overflow-y-auto">
          {loading && <div className="p-4 text-center text-slate-400 text-sm">Поиск...</div>}
          {!loading && q.trim().length < 2 && (
            <div className="p-8 text-center text-slate-400 text-sm">
              Введите минимум 2 символа для поиска
            </div>
          )}
          {!loading && q.trim().length >= 2 && !hasResults && (
            <div className="p-8 text-center text-slate-400 text-sm">Ничего не найдено</div>
          )}

          {result?.dialogs.length ? (
            <Section title="Диалоги и клиенты">
              {result.dialogs.map((d) => {
                const meta = d.channel ? channelMeta[d.channel.type] : null;
                return (
                  <button
                    key={d.id}
                    onClick={() => { onPickDialog(d.id); onClose(); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 text-left"
                  >
                    <Avatar name={d.contact?.name} size={36} />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-slate-800 text-sm">{d.contact?.name || 'Без имени'}</div>
                      <div className="text-xs text-slate-500">{d.contact?.phone}</div>
                    </div>
                    {meta && <span className={`text-white text-[9px] font-bold rounded px-1 ${meta.color}`}>{meta.icon}</span>}
                  </button>
                );
              })}
            </Section>
          ) : null}

          {result?.messages.length ? (
            <Section title="Сообщения">
              {result.messages.map((m) => (
                <button
                  key={m.id}
                  onClick={() => { if (m.dialogId) { onPickDialog(m.dialogId); onClose(); } }}
                  className="w-full flex items-start gap-3 px-4 py-2.5 hover:bg-slate-50 text-left"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-slate-500 mb-0.5">
                      {m.dialog?.contact?.name} • {formatMessageTime(m.createdAt)}
                    </div>
                    <div className="text-sm text-slate-700 line-clamp-2">{m.text}</div>
                  </div>
                </button>
              ))}
            </Section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="px-4 py-1.5 text-xs uppercase tracking-wide text-slate-400 bg-slate-50 border-y border-slate-100">
        {title}
      </div>
      {children}
    </div>
  );
}
