import { Injectable } from '@nestjs/common';
import { MockBaseConnector } from './mock-base.connector';

@Injectable()
export class MockMaxConnector extends MockBaseConnector {
  constructor() {
    super('MAX');
  }
}
