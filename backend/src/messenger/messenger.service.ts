import { Injectable, OnModuleInit, Logger, OnModuleDestroy } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import { Channel } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { MessagesService } from '../messages/messages.service';
import { ChannelConnector, InboundMessage } from './channel-connector.interface';
import { MockTelegramConnector } from './connectors/mock-telegram.connector';
import { MockWhatsAppConnector } from './connectors/mock-whatsapp.connector';
import { MockMaxConnector } from './connectors/mock-max.connector';

// Центральный сервис: управляет жизненным циклом коннекторов, маршрутизирует
// входящие/исходящие сообщения между внешними мессенджерами и БД.
//
// ВАЖНО: MessagesService не инжектируется через конструктор (циклическая зависимость
// MessengerService <-> MessagesService). Вместо этого резолвится лениво через ModuleRef.
@Injectable()
export class MessengerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MessengerService.name);
  private connectors = new Map<string, ChannelConnector>();
  private messagesService: MessagesService | null = null;

  constructor(
    private prisma: PrismaService,
    private moduleRef: ModuleRef,
    mockTelegram: MockTelegramConnector,
    mockWhatsApp: MockWhatsAppConnector,
    mockMax: MockMaxConnector,
  ) {
    this.connectors.set('TELEGRAM', mockTelegram);
    this.connectors.set('WHATSAPP', mockWhatsApp);
    this.connectors.set('MAX', mockMax);
  }

  async onModuleInit() {
    // Привязываем обработчик входящих сообщений для всех коннекторов.
    // MessagesService резолвится лениво при первом входящем, чтобы избежать
    // проблем с порядком инициализации модулей.
    for (const c of this.connectors.values()) {
      c.onInbound = (channelId, msg) => this.handleInbound(channelId, msg);
    }

    // При старте приложения подключаем все ACTIVE каналы
    const activeChannels = await this.prisma.channel.findMany({ where: { status: 'ACTIVE' } });
    this.logger.log(`Bootstrapping ${activeChannels.length} active channels...`);
    for (const ch of activeChannels) {
      await this.connectChannel(ch);
    }
  }

  async onModuleDestroy() {
    const channels = await this.prisma.channel.findMany({ where: { status: 'ACTIVE' } });
    for (const ch of channels) {
      await this.disconnectChannel(ch);
    }
  }

  private getMessagesService(): MessagesService {
    if (!this.messagesService) {
      this.messagesService = this.moduleRef.get(MessagesService, { strict: false });
    }
    return this.messagesService;
  }

  async connectChannel(channel: Channel) {
    const connector = this.getConnector(channel.type);
    if (!connector) {
      this.logger.warn(`No connector for channel type ${channel.type}`);
      return;
    }
    try {
      await connector.connect(channel);
    } catch (e: any) {
      this.logger.error(`Failed to connect channel #${channel.id}: ${e.message}`);
    }
  }

  async disconnectChannel(channel: Channel) {
    const connector = this.getConnector(channel.type);
    if (connector) await connector.disconnect(channel);
  }

  // Отправка исходящего сообщения через коннектор канала
  async sendOutbound(channel: Channel, dialog: any, message: any): Promise<string | null> {
    const connector = this.getConnector(channel.type);
    if (!connector) {
      this.logger.warn(`No connector for outbound, channel ${channel.type}`);
      return null;
    }
    const result = await connector.sendMessage(channel, dialog.externalChatId, message.text || '', message.mediaUrl);
    return result.externalId ?? null;
  }

  // Обработка входящего сообщения: сохраняем в БД
  private async handleInbound(channelId: number, msg: InboundMessage) {
    try {
      const channel = await this.prisma.channel.findUnique({ where: { id: channelId } });
      if (!channel) return;
      await this.getMessagesService().receiveInbound({
        channelId,
        externalChatId: msg.externalChatId,
        externalId: msg.externalId,
        text: msg.text,
        mediaUrl: msg.mediaUrl,
        mediaType: msg.mediaType,
        contact: msg.contact,
      });
    } catch (e: any) {
      this.logger.error(`Inbound handling failed: ${e.message}`);
    }
  }

  private getConnector(type: string): ChannelConnector | undefined {
    return this.connectors.get(type);
  }
}
