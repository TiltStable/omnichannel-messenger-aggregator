'use client';

import { useState, useEffect } from 'react';
import { Dialog, Channel, Tag, Folder } from '@/lib/types';
import { apiFetch } from '@/lib/api';
import { Avatar } from './Avatar';
import { channelMeta, formatDialogTime } from '@/lib/utils';

interface Props {
  selectedId: number | null;
  onSelect: (dialog: Dialog) => void;
  refreshKey: number;
  search: string;
  onOpenSearch: () => void;
}

export function DialogList({ selectedId, onSelect, refreshKey, search, onOpenSearch }: Props) {
  const [dialogs, setDialogs] = useState<Dialog[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);

  // Активные фильтры
  const [channelFilter, setChannelFilter] = useState<number | null>(null);
  const [tagFilter, setTagFilter] = useState<number | null>(null);
  const [folderFilter, setFolderFilter] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [assignedOnly, setAssignedOnly] = useState(false);

  // Загрузка справочников
  useEffect(() => {
    Promise.all([apiFetch<Channel[]>('/api/channels'), apiFetch<Tag[]>('/api/tags'), apiFetch<Folder[]>('/api/folders')])
      .then(([c, t, f]) => {
        setChannels(c);
        setTags(t);
        setFolders(f);
      })
      .catch(() => {});
  }, [refreshKey]);

  // Загрузка диалогов с фильтрами
  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (channelFilter) params.set('channelId', String(channelFilter));
    if (tagFilter) params.set('tagId', String(tagFilter));
    if (folderFilter) params.set('folderId', String(folderFilter));
    if (statusFilter) params.set('status', statusFilter);
    if (assignedOnly) params.set('assignedToMe', 'true');
    if (search) params.set('search', search);
    apiFetch<Dialog[]>(`/api/dialogs?${params.toString()}`)
      .then((d) => setDialogs(d))
      .catch(() => setDialogs([]))
      .finally(() => setLoading(false));
  }, [channelFilter, tagFilter, folderFilter, statusFilter, assignedOnly, search, refreshKey]);

  return (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Шапка: поиск + фильтры */}
      <div className="p-3 border-b border-slate-200 space-y-2">
        <button
          onClick={onOpenSearch}
          className="w-full flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm text-slate-500 transition"
        >
          <span>🔍</span>
          <span>Поиск по клиентам и переписке</span>
        </button>

        {/* Фильтр по каналам */}
        <div className="flex flex-wrap gap-1">
          <FilterChip active={channelFilter === null} onClick={() => setChannelFilter(null)}>Все</FilterChip>
          {channels.map((c) => (
            <FilterChip key={c.id} active={channelFilter === c.id} onClick={() => setChannelFilter(c.id)} color={channelMeta[c.type].color}>
              {channelMeta[c.type].label}
            </FilterChip>
          ))}
        </div>

        {/* Доп. фильтры */}
        <div className="flex flex-wrap gap-1">
          <FilterChip active={assignedOnly} onClick={() => setAssignedOnly(!assignedOnly)}>Мои</FilterChip>
          <FilterChip active={statusFilter === 'PENDING'} onClick={() => setStatusFilter(statusFilter === 'PENDING' ? null : 'PENDING')}>⚠ Ожидают</FilterChip>
          {tags.length > 0 && (
            <select
              value={tagFilter ?? ''}
              onChange={(e) => setTagFilter(e.target.value ? Number(e.target.value) : null)}
              className="text-xs px-2 py-1 rounded-full border border-slate-200 bg-white text-slate-600 outline-none"
            >
              <option value="">Ярлыки</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>🏷 {t.name}</option>
              ))}
            </select>
          )}
          {folders.length > 0 && (
            <select
              value={folderFilter ?? ''}
              onChange={(e) => setFolderFilter(e.target.value ? Number(e.target.value) : null)}
              className="text-xs px-2 py-1 rounded-full border border-slate-200 bg-white text-slate-600 outline-none"
            >
              <option value="">Папки</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>📁 {f.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Список диалогов */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="p-4 text-center text-slate-400 text-sm">Загрузка...</div>
        ) : dialogs.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-sm">Диалоги не найдены</div>
        ) : (
          dialogs.map((d) => {
            const meta = d.channel ? channelMeta[d.channel.type] : null;
            return (
              <button
                key={d.id}
                onClick={() => onSelect(d)}
                className={`w-full flex items-center gap-3 px-3 py-3 border-b border-slate-100 hover:bg-slate-50 transition text-left ${
                  selectedId === d.id ? 'bg-blue-50 hover:bg-blue-50' : ''
                }`}
              >
                <div className="relative">
                  <Avatar name={d.contact?.name} size={44} />
                  {meta && (
                    <span className={`absolute -bottom-0.5 -right-0.5 ${meta.color} text-white text-[9px] font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white`}>
                      {meta.icon}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800 truncate">{d.contact?.name || 'Без имени'}</span>
                    <span className="text-xs text-slate-400 flex-shrink-0">{formatDialogTime(d.lastMessageAt)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span className="text-sm text-slate-500 truncate">
                      {d.messages?.[0]?.text || 'Нет сообщений'}
                    </span>
                    {d.unreadCount > 0 && (
                      <span className="bg-green-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center flex-shrink-0">
                        {d.unreadCount}
                      </span>
                    )}
                  </div>
                  {/* Ярлыки */}
                  {d.tags && d.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {d.tags.map(({ tag }) => (
                        <span
                          key={tag.id}
                          className="text-[10px] px-1.5 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: tag.color }}
                        >
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

function FilterChip({ active, onClick, children, color }: { active: boolean; onClick: () => void; children: React.ReactNode; color?: string }) {
  return (
    <button
      onClick={onClick}
      className={`text-xs px-2.5 py-1 rounded-full border transition ${
        active
          ? `${color || 'bg-blue-600'} text-white border-transparent`
          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
      }`}
    >
      {children}
    </button>
  );
}
