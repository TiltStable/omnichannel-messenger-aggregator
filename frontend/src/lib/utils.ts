import { ChannelType, MessageStatus } from './types';

// Иконка/цвет мессенджера
export const channelMeta: Record<ChannelType, { label: string; color: string; icon: string }> = {
  WHATSAPP: { label: 'WhatsApp', color: 'bg-wa', icon: 'WA' },
  TELEGRAM: { label: 'Telegram', color: 'bg-tg', icon: 'TG' },
  MAX: { label: 'MAX', color: 'bg-mx', icon: 'MX' },
};

// Статусы сообщений → иконка/цвет
export const statusMeta: Record<MessageStatus, { label: string; icon: string; color: string }> = {
  PENDING: { label: 'В очереди', icon: '◷', color: 'text-slate-400' },
  SENT: { label: 'Отправлено', icon: '✓', color: 'text-slate-400' },
  DELIVERED: { label: 'Доставлено', icon: '✓✓', color: 'text-slate-400' },
  READ: { label: 'Прочитано', icon: '✓✓', color: 'text-blue-500' },
  FAILED: { label: 'Ошибка', icon: '✕', color: 'text-red-500' },
};

// Форматирование времени для списка диалогов
export function formatDialogTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Вчера';
  return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
}

// Полная дата для сообщений
export function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

// Инициалы для аватара
export function initials(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

// Цвет аватара по строке (детерминированный)
export function avatarColor(seed: string): string {
  const colors = ['bg-rose-500', 'bg-pink-500', 'bg-violet-500', 'bg-indigo-500', 'bg-blue-500', 'bg-cyan-500', 'bg-teal-500', 'bg-emerald-500', 'bg-amber-500', 'bg-orange-500'];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}
