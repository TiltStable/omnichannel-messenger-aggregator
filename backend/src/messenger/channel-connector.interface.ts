import { Channel } from '@prisma/client';

// Унифицированное представление входящего сообщения от любого мессенджера
export interface InboundMessage {
  externalChatId: string;     // идентификатор чата во внешней системе
  externalId?: string;        // идентификатор самого сообщения
  text?: string;
  mediaUrl?: string;
  mediaType?: string;         // image | audio | document | video
  contact?: {
    name?: string;
    phone?: string;
    externalIds?: Record<string, string>;
  };
}

export interface OutboundResult {
  externalId?: string;        // идентификатор отправленного сообщения во внешней системе
  ok: boolean;
  error?: string;
}

// Интерфейс-контракт для всех коннекторов мессенджеров
export interface ChannelConnector {
  // Тип канала, который обслуживает коннектор
  readonly channelType: string;

  // Подключение к мессенджеру (webhook-регистрация, запуск polling и т.п.)
  connect(channel: Channel): Promise<void>;

  // Корректное отключение
  disconnect(channel: Channel): Promise<void>;

  // Отправка сообщения во внешний мессенджер
  sendMessage(channel: Channel, externalChatId: string, text: string, mediaUrl?: string): Promise<OutboundResult>;

  // Колбэк для приёма входящих сообщений (вызывается коннектором)
  // Регистрируется сервисом
  onInbound?: (channelId: number, msg: InboundMessage) => void;
}
