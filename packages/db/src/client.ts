import { PrismaPg } from '@prisma/adapter-pg';
import { requireVar } from '@tercero/config';
import pg from 'pg';
import { PrismaClient } from './generated/client.ts';

export type Db = PrismaClient;

let singleton: PrismaClient | undefined;

/** One client per process. Serverless runtimes reuse the module scope between invocations. */
export function getDb(): PrismaClient {
	if (!singleton) {
		const pool = new pg.Pool({ connectionString: requireVar('DATABASE_URL'), max: 5 });
		singleton = new PrismaClient({ adapter: new PrismaPg(pool) });
	}
	return singleton;
}
