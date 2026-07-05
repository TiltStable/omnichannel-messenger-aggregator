import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import * as jwt from 'jsonwebtoken';

// WebSocket-шлюз: реалтайм-доставка сообщений операторам
@WebSocketGateway({
  cors: { origin: ['http://localhost:3000', 'http://127.0.0.1:3000'], credentials: true },
  namespace: '/',
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private logger = new Logger('EventsGateway');

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) throw new Error('no token');
      const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'dev-access-secret') as any;
      (client as any).userId = payload.sub;
      (client as any).role = payload.role;
      // Все операторы слушают общую комнату "operators"
      client.join('operators');
      this.logger.log(`✅ WS connected: user #${payload.sub}`);
    } catch (e) {
      this.logger.warn(`❌ WS auth failed, disconnecting`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`WS disconnected: user #${(client as any).userId}`);
  }

  // Новое входящее/исходящее сообщение — рассылаем всем операторам
  emitNewMessage(message: any) {
    this.server?.to('operators').emit('message:new', message);
  }

  // Обновление статуса/контента сообщения
  emitMessageUpdated(message: any) {
    this.server?.to('operators').emit('message:updated', message);
  }

  // Обновление диалога (unread, статус, lastMessageAt)
  emitDialogUpdated(dialog: any) {
    this.server?.to('operators').emit('dialog:updated', dialog);
  }
}
