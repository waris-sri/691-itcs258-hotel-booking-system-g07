import { Pool } from 'pg';
import { OnApplicationShutdown } from '@nestjs/common';

export class DatabaseService implements OnApplicationShutdown {
  readonly pool = new Pool({
    max: 5,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000,
  });
  constructor() {
    this.pool.on('error', () =>
      console.warn(
        'Database connection interrupted; a later request will reconnect.'
      )
    );
  }
  async onApplicationShutdown() {
    await this.pool.end();
  }
}
