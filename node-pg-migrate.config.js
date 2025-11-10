require('dotenv').config();

module.exports = {
  migrationsTable: 'pgmigrations',
  dir: './migrations', // Always use `./` for safety
  migrationFileExtension: '.ts',
  language: 'ts',
  tsconfigPath: './tsconfig.json',
  databaseUrl: process.env.DATABASE_URL,
};
