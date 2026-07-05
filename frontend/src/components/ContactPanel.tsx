'use client';

import { useState, useEffect } from 'react';
import { Dialog, Tag, Folder } from '@/lib/types';
import { apiFetch } from '@/lib/api';
import { Avatar } from './Avatar';
import { channelMeta } from '@/lib/utils';

interface Props {
  dialog: Dialog | null;
  onChange: () => void;
}

export function ContactPanel({ dialog, onChange }: Props) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [showTagMenu, setShowTagMenu] = useState(false);
  const [showFolderMenu, setShowFolderMenu] = useState(false);

  useEffect(() => {
    Promise.all([apiFetch<Tag[]>('/api/tags'), apiFetch<Folder[]>('/api/folders')])
      .then(([t, f]) => {
        setTags(t);
        setFolders(f);
      })
      .catch(() => {});
  }, [dialog?.id]);

  if (!dialog) {
    return (
      <div className="w-72 bg-white border-l border-slate-200 hidden lg:flex items-center justify-center text-slate-400 text-sm">
        Карточка клиента
      </div>
    );
  }

  const dialogTagIds = new Set(dialog.tags?.map((t) => t.tag.id) || []);
  const dialogFolderIds = new Set(dialog.folders?.map((f) => f.folder.id) || []);
  const meta = dialog.channel ? channelMeta[dialog.channel.type] : null;

  async function toggleTag(tagId: number) {
    if (!dialog) return;
    const has = dialogTagIds.has(tagId);
    await apiFetch(`/api/tags/dialog/${dialog.id}/${tagId}`, { method: has ? 'DELETE' : 'POST' });
    setShowTagMenu(false);
    onChange();
  }

  async function toggleFolder(folderId: number) {
    if (!dialog) return;
    const has = dialogFolderIds.has(folderId);
    await apiFetch(`/api/folders/dialog/${dialog.id}/${folderId}`, { method: has ? 'DELETE' : 'POST' });
    setShowFolderMenu(false);
    onChange();
  }

  async function changeStatus(status: string) {
    if (!dialog) return;
    await apiFetch(`/api/dialogs/${dialog.id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    onChange();
  }

  return (
    <div className="w-72 bg-white border-l border-slate-200 hidden lg:flex flex-col overflow-y-auto">
      {/* Карточка клиента */}
      <div className="p-4 border-b border-slate-200 text-center">
        <div className="flex justify-center mb-3">
          <Avatar name={dialog.contact?.name} size={64} />
        </div>
        <h3 className="font-semibold text-slate-800">{dialog.contact?.name || 'Без имени'}</h3>
        {dialog.contact?.phone && <p className="text-sm text-slate-500 mt-0.5">{dialog.contact.phone}</p>}
        {meta && (
          <span className={`inline-block mt-2 text-white text-xs font-medium rounded-full px-2.5 py-1 ${meta.color}`}>
            {meta.label}
          </span>
        )}
      </div>

      {/* Статус диалога */}
      <div className="p-4 border-b border-slate-200">
        <div className="text-xs uppercase tracking-wide text-slate-400 mb-2">Статус</div>
        <div className="flex gap-1">
          {(['OPEN', 'PENDING', 'CLOSED'] as const).map((s) => (
            <button
              key={s}
              onClick={() => changeStatus(s)}
              className={`flex-1 text-xs py-1.5 rounded-lg border transition ${
                dialog.status === s
                  ? 'bg-blue-600 text-white border-transparent'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {s === 'OPEN' ? 'Открыт' : s === 'PENDING' ? 'Ожидает' : 'Закрыт'}
            </button>
          ))}
        </div>
      </div>

      {/* Ярлыки */}
      <div className="p-4 border-b border-slate-200 relative">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs uppercase tracking-wide text-slate-400">Ярлыки</span>
          <button onClick={() => setShowTagMenu(!showTagMenu)} className="text-blue-600 text-xs hover:underline">
            + добавить
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {dialog.tags && dialog.tags.length > 0 ? (
            dialog.tags.map(({ tag }) => (
              <span
                key={tag.id}
                className="text-xs px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: tag.color }}
              >
                {tag.name}
              </span>
            ))
          ) : (
            <span className="text-xs text-slate-400">Нет ярлыков</span>
          )}
        </div>
        {showTagMenu && (
          <div className="absolute z-10 mt-1 w-full left-0 right-0 px-4">
            <div className="bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {tags.map((t) => (
                <button
                  key={t.id}
                  onClick={() => toggleTag(t.id)}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0 flex items-center gap-2"
                >
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.color }} />
                  <span className="text-sm text-slate-700">{t.name}</span>
                  {dialogTagIds.has(t.id) && <span className="ml-auto text-green-500">✓</span>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Папки */}
      <div className="p-4 border-b border-slate-200 relative">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs uppercase tracking-wide text-slate-400">Папки</span>
          <button onClick={() => setShowFolderMenu(!showFolderMenu)} className="text-blue-600 text-xs hover:underline">
            + добавить
          </button>
        </div>
        <div className="space-y-1">
          {dialog.folders && dialog.folders.length > 0 ? (
            dialog.folders.map(({ folder }) => (
              <div key={folder.id} className="text-sm text-slate-700 flex items-center gap-1.5">
                📁 {folder.name}
              </div>
            ))
          ) : (
            <span className="text-xs text-slate-400">Не в папках</span>
          )}
        </div>
        {showFolderMenu && (
          <div className="absolute z-10 mt-1 w-full left-0 right-0 px-4">
            <div className="bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {folders.map((f) => (
                <button
                  key={f.id}
                  onClick={() => toggleFolder(f.id)}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0 flex items-center gap-2"
                >
                  <span>📁</span>
                  <span className="text-sm text-slate-700">{f.name}</span>
                  {dialogFolderIds.has(f.id) && <span className="ml-auto text-green-500">✓</span>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Заметка */}
      {dialog.contact?.note && (
        <div className="p-4 border-b border-slate-200">
          <div className="text-xs uppercase tracking-wide text-slate-400 mb-2">Заметка</div>
          <p className="text-sm text-slate-600">{dialog.contact.note}</p>
        </div>
      )}

      {/* Назначенные операторы */}
      <div className="p-4">
        <div className="text-xs uppercase tracking-wide text-slate-400 mb-2">Операторы</div>
        {dialog.assignments && dialog.assignments.length > 0 ? (
          <div className="space-y-1.5">
            {dialog.assignments.map(({ user }) => (
              <div key={user.id} className="flex items-center gap-2 text-sm text-slate-700">
                <Avatar name={user.fullName} size={24} />
                {user.fullName}
              </div>
            ))}
          </div>
        ) : (
          <span className="text-xs text-slate-400">Не назначен</span>
        )}
      </div>
    </div>
  );
}
