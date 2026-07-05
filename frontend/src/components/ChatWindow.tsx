'use client';

import { useState, useEffect, useRef } from 'react';
import { Dialog, Message, Template } from '@/lib/types';
import { apiFetch } from '@/lib/api';
import { Avatar } from './Avatar';
import { channelMeta, statusMeta, formatMessageTime } from '@/lib/utils';

interface Props {
  dialog: Dialog | null;
  onMessagesChange: () => void;
  templates: Template[];
}

export function ChatWindow({ dialog, onMessagesChange, templates }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Загрузка истории сообщений при выборе диалога
  useEffect(() => {
    if (!dialog) {
      setMessages([]);
      return;
    }
    apiFetch<Message[]>(`/api/messages/dialog/${dialog.id}?limit=100`)
      .then((m) => setMessages(m.reverse()))
      .catch(() => setMessages([]));
    // Сбрасываем счётчик непрочитанных
    apiFetch(`/api/dialogs/${dialog.id}/read`, { method: 'POST' }).catch(() => {});
  }, [dialog?.id]);

  // Автоскролл вниз
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Отправка сообщения
  async function handleSend() {
    if (!dialog || !text.trim() || sending) return;
    setSending(true);
    const draft = text;
    setText('');
    try {
      await apiFetch(`/api/messages/dialog/${dialog.id}`, {
        method: 'POST',
        body: JSON.stringify({ text: draft }),
      });
      // Сообщение обновится через WebSocket; для надёжности перезагружаем
      const m = await apiFetch<Message[]>(`/api/messages/dialog/${dialog.id}?limit=100`);
      setMessages(m.reverse());
      onMessagesChange();
    } catch (e: any) {
      setText(draft); // вернуть текст при ошибке
      alert('Ошибка отправки: ' + e.message);
    } finally {
      setSending(false);
    }
  }

  // Вставка шаблона с подстановкой переменных
  function insertTemplate(t: Template) {
    const name = dialog?.contact?.name || '';
    const phone = dialog?.contact?.phone || '';
    const rendered = t.body
      .replace(/\{\{\s*name\s*\}\}/g, name)
      .replace(/\{\{\s*phone\s*\}\}/g, phone);
    setText((prev) => prev + rendered);
    setShowTemplates(false);
  }

  // Быстрый поиск шаблона по shortcut вида "/privet "
  function handleTextChange(value: string) {
    setText(value);
    const match = value.match(/\/(\w+)$/);
    if (match) {
      const t = templates.find((tpl) => tpl.shortcut === '/' + match[1]);
      if (t) {
        const name = dialog?.contact?.name || '';
        const phone = dialog?.contact?.phone || '';
        const rendered = t.body
          .replace(/\{\{\s*name\s*\}\}/g, name)
          .replace(/\{\{\s*phone\s*\}\}/g, phone);
        setText(value.replace(/\/\w+$/, rendered));
      }
    }
  }

  if (!dialog) {
    return (
      <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-400">
        <div className="text-center">
          <div className="text-5xl mb-3">💬</div>
          <p>Выберите диалог, чтобы начать переписку</p>
        </div>
      </div>
    );
  }

  const meta = dialog.channel ? channelMeta[dialog.channel.type] : null;

  return (
    <div className="flex-1 flex flex-col bg-slate-50 min-w-0">
      {/* Шапка чата */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-slate-200">
        <Avatar name={dialog.contact?.name} size={40} />
        <div className="flex-1 min-w-0">
          <div className="font-medium text-slate-800 truncate">{dialog.contact?.name || 'Без имени'}</div>
          <div className="text-xs text-slate-500 flex items-center gap-2">
            {meta && <span className={`text-white text-[9px] font-bold rounded px-1 ${meta.color}`}>{meta.label}</span>}
            {dialog.contact?.phone && <span>{dialog.contact.phone}</span>}
          </div>
        </div>
      </div>

      {/* Лента сообщений */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((m) => {
          const isOut = m.direction === 'OUTBOUND';
          const st = statusMeta[m.status];
          return (
            <div key={m.id} className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[70%] rounded-2xl px-3.5 py-2 ${
                  isOut ? 'bg-blue-500 text-white rounded-br-sm' : 'bg-white text-slate-800 rounded-bl-sm shadow-sm border border-slate-100'
                }`}
              >
                {m.text && <div className="whitespace-pre-wrap break-words text-sm">{m.text}</div>}
                {m.mediaUrl && (
                  <div className="mt-1">
                    {m.mediaType === 'image' ? (
                      <img src={m.mediaUrl} alt="" className="rounded-lg max-w-full" />
                    ) : (
                      <a href={m.mediaUrl} target="_blank" rel="noreferrer" className={`text-xs underline ${isOut ? 'text-blue-100' : 'text-blue-600'}`}>
                        📎 Файл
                      </a>
                    )}
                  </div>
                )}
                <div className={`text-[10px] mt-1 flex items-center gap-1 ${isOut ? 'text-blue-100' : 'text-slate-400'}`}>
                  {m.author && isOut && <span>{m.author.fullName}</span>}
                  <span>{formatMessageTime(m.createdAt)}</span>
                  {isOut && <span className={isOut ? 'text-blue-100' : st.color}>{st.icon}</span>}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Поле ввода + шаблоны */}
      <div className="bg-white border-t border-slate-200 p-3">
        {showTemplates && (
          <div className="mb-2 max-h-48 overflow-y-auto border border-slate-200 rounded-lg bg-white shadow-sm">
            {templates.length === 0 ? (
              <div className="p-3 text-sm text-slate-400 text-center">Нет шаблонов</div>
            ) : (
              templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => insertTemplate(t)}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0"
                >
                  <div className="text-sm font-medium text-slate-700">
                    {t.title} {t.shortcut && <span className="text-xs text-slate-400">{t.shortcut}</span>}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{t.body}</div>
                </button>
              ))
            )}
          </div>
        )}
        <div className="flex items-end gap-2">
          <button
            onClick={() => setShowTemplates(!showTemplates)}
            className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
            title="Быстрые ответы"
          >
            📝
          </button>
          <textarea
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            rows={1}
            placeholder="Введите сообщение... (Enter — отправить, Shift+Enter — новая строка)"
            className="flex-1 resize-none px-3 py-2 border border-slate-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition text-sm max-h-32"
            style={{ minHeight: 40 }}
          />
          <button
            onClick={handleSend}
            disabled={!text.trim() || sending}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-lg transition font-medium text-sm"
          >
            {sending ? '...' : 'Отправить'}
          </button>
        </div>
      </div>
    </div>
  );
}
