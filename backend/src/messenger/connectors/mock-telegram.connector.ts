import { Injectable } from '@nestjs/common';
import { MockBaseConnector } from './mock-base.connector';

@Injectable()
export class MockTelegramConnector extends MockBaseConnector {
  constructor() {
    super('TELEGRAM');
  }
}
