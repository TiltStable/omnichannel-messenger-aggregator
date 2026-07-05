import { Module } from '@nestjs/common';
import { MessengerService } from './messenger.service';
import { MockTelegramConnector } from './connectors/mock-telegram.connector';
import { MockWhatsAppConnector } from './connectors/mock-whatsapp.connector';
import { MockMaxConnector } from './connectors/mock-max.connector';

@Module({
  providers: [MessengerService, MockTelegramConnector, MockWhatsAppConnector, MockMaxConnector],
  exports: [MessengerService],
})
export class MessengerModule {}
