import * as dotenv from 'dotenv';
import { Kysely, PostgresDialect } from 'kysely';
import { Pool } from 'pg';
import { cleanEnv, str, port } from 'envalid';
import { DB } from './types';
dotenv.config(); 
 

const env = cleanEnv(process.env, {
  DATABASE_URL: str(), 
  NODE_ENV: str({ choices: ['development', 'test', 'production'] }),
  DB_PORT: port({ default: 5432 }),
});


const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined, 
});

export const db = new Kysely<DB>({
  dialect: new PostgresDialect({
    pool: pool,
  }),
}); 