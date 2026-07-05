import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ChannelsModule } from './channels/channels.module';
import { DialogsModule } from './dialogs/dialogs.module';
import { MessagesModule } from './messages/messages.module';
import { TagsModule } from './tags/tags.module';
import { FoldersModule } from './folders/folders.module';
import { TemplatesModule } from './templates/templates.module';
import { SearchModule } from './search/search.module';
import { MessengerModule } from './messenger/messenger.module';
import { EventsModule } from './events/events.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ChannelsModule,
    EventsModule,
    DialogsModule,
    MessagesModule,
    TagsModule,
    FoldersModule,
    TemplatesModule,
    SearchModule,
    MessengerModule,
  ],
})
export class AppModule {}
