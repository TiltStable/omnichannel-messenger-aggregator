import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { DialogsModule } from '../dialogs/dialogs.module';
import { MessengerModule } from '../messenger/messenger.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [DialogsModule, MessengerModule, EventsModule],
  providers: [MessagesService],
  controllers: [MessagesController],
  exports: [MessagesService],
})
export class MessagesModule {}
