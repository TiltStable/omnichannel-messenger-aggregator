import { Injectable } from '@nestjs/common';
import { MockBaseConnector } from './mock-base.connector';

@Injectable()
export class MockWhatsAppConnector extends MockBaseConnector {
  constructor() {
    super('WHATSAPP');
  }
}
