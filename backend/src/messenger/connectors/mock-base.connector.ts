import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Channel } from '@prisma/client';
import { ChannelConnector, InboundMessage, OutboundResult } from '../channel-connector.interface';

// Базовый класс мок-коннектора: периодически генерирует входящие сообщения,
// чтобы можно было тестировать UI и реалтайм без реальных мессенджеров.
@Injectable()
export abstract class MockBaseConnector implements ChannelConnector, OnModuleInit {
  public readonly channelType: string;
  public onInbound?: (channelId: number, msg: InboundMessage) => void;
  protected readonly logger: Logger;
  protected timers: Map<number, NodeJS.Timeout> = new Map();

  // Тестовые фразы клиентов
  protected samplePhrases = [
    'Здравствуйте! Хочу узнать стоимость доставки',
    'Подскажите, пожалуйста, сроки выполнения заказа',
    'Спасибо за информацию!',
    'Можете прислать каталог на почту?',
    'Добрый день! Подготовил документы, куда отправить?',
    'Когда сможем созвониться?',
    'Подскажите наличие товара на складе',
    'Здравствуйте, есть вопрос по возврату',
  ];

  // Тестовые имена клиентов
  protected sampleNames = ['Мария', 'Дмитрий', 'Елена', 'Андрей', 'Ольга', 'Павел', 'Наталья', 'Кирилл'];

  constructor(channelType: string) {
    this.channelType = channelType;
    this.logger = new Logger(`Mock[${channelType}]`);
  }

  onModuleInit() {
    // запуск отложен — реальные таймеры ставятся только для ACTIVE каналов в connect()
  }

  async connect(channel: Channel): Promise<void> {
    if (process.env.MESSENGER_MODE !== 'MOCK') {
      this.logger.log(`Mode != MOCK, connector idle for channel #${channel.id}`);
      return;
    }
    this.logger.log(`✅ Connected mock channel #${channel.id} (${channel.name})`);
    // Запускаем генерацию входящих раз в 60-120 сек
    const interval = 60_000 + Math.floor(Math.random() * 60_000);
    const timer = setInterval(() => this.generateInbound(channel), interval);
    this.timers.set(channel.id, timer);
  }

  async disconnect(channel: Channel): Promise<void> {
    const timer = this.timers.get(channel.id);
    if (timer) {
      clearInterval(timer);
      this.timers.delete(channel.id);
    }
    this.logger.log(`Disconnected mock channel #${channel.id}`);
  }

  async sendMessage(channel: Channel, externalChatId: string, text: string, mediaUrl?: string): Promise<OutboundResult> {
    // Мок: успешно «отправляем»
    this.logger.log(`📤 [mock] send to ${externalChatId}: "${text.slice(0, 40)}..."`);
    return { externalId: `mock-out-${Date.now()}`, ok: true };
  }

  // Генерация случайного входящего сообщения
  protected generateInbound(channel: Channel) {
    if (!this.onInbound) return;
    const name = this.sampleNames[Math.floor(Math.random() * this.sampleNames.length)];
    const text = this.samplePhrases[Math.floor(Math.random() * this.samplePhrases.length)];
    const phone = '+7' + String(Math.floor(1000000000 + Math.random() * 8999999999));

    const msg: InboundMessage = {
      externalChatId: `${this.channelType.toLowerCase()}-mock-${Date.now()}`,
      externalId: `mock-in-${Date.now()}`,
      text,
      contact: {
        name,
        phone,
        externalIds: { [this.channelType.toLowerCase()]: phone },
      },
    };
    this.logger.log(`📥 [mock] inbound from ${name}: "${text}"`);
    this.onInbound(channel.id, msg);
  }
}
