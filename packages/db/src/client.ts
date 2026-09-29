import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { PrismaClient } from './generated/client.ts';

export type Db = PrismaClient;

let singleton: PrismaClient | undefined;

/** One client per process. Serverless runtimes reuse the module scope between invocations. */
export function getDb(): PrismaClient {
	if (!singleton) {
		const url = process.env.DATABASE_URL;
		if (!url) throw new Error('DATABASE_URL is not set');
		const pool = new pg.Pool({ connectionString: url, max: 5 });
		singleton = new PrismaClient({ adapter: new PrismaPg(pool) });
	}
	return singleton;
}
