// Общие типы данных для фронтенда

export type ChannelType = 'WHATSAPP' | 'TELEGRAM' | 'MAX';
export type ConnectionMode = 'BOT' | 'PHONE';
export type DialogStatus = 'OPEN' | 'PENDING' | 'CLOSED';
export type MessageDirection = 'INBOUND' | 'OUTBOUND';
export type MessageStatus = 'PENDING' | 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';
export type UserRole = 'ADMIN' | 'OPERATOR';

export interface Channel {
  id: number;
  type: ChannelType;
  name: string;
  mode: string;
  status: string;
  externalId?: string;
}

export interface Contact {
  id: number;
  name: string | null;
  phone: string | null;
  externalIds?: any;
  note?: string | null;
}

export interface Tag {
  id: number;
  name: string;
  color: string;
}

export interface Folder {
  id: number;
  name: string;
  sortOrder: number;
}

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

export interface Dialog {
  id: number;
  channelId: number;
  contactId: number;
  externalChatId: string;
  title: string | null;
  status: DialogStatus;
  unreadCount: number;
  lastMessageAt: string;
  channel?: Channel;
  contact?: Contact;
  tags?: { tag: Tag }[];
  folders?: { folder: Folder }[];
  assignments?: { user: { id: number; fullName: string } }[];
  messages?: Message[];
}

export interface Message {
  id: number;
  dialogId: number;
  channelId: number;
  authorId: number | null;
  author?: { id: number; fullName: string } | null;
  direction: MessageDirection;
  status: MessageStatus;
  externalId?: string | null;
  text: string | null;
  mediaUrl?: string | null;
  mediaType?: string | null;
  createdAt: string;
}

export interface Template {
  id: number;
  title: string;
  body: string;
  category: string | null;
  shortcut: string | null;
}
