/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.shorthands = undefined;

exports.up = async function (pgm) {
  // Enable UUID extension for generating UUIDs elsewhere
  pgm.createExtension('uuid-ossp', { ifNotExists: true });

  // USERS table
  pgm.createTable('users', {
    id: {
      type: 'uuid',
      primaryKey: true,
    },
    full_name: { type: 'varchar(100)', notNull: true },
    email: { type: 'varchar(100)', notNull: true },
    phone: { type: 'varchar(20)', notNull: true },
    password_hash: { type: 'varchar(255)', notNull: true },
    email_verified: { type: 'varchar(5)', notNull: true, default: 'no' },
    phone_verified: { type: 'varchar(5)', notNull: true, default: 'no' },
    role: { type: 'varchar(10)', notNull: true, default: 'user' },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  // CATEGORIES table with subcategories as array of { id, title, slug }
  pgm.createTable('categories', {
    id: {
      type: 'uuid',
      primaryKey: true,
    },
    title: { type: 'varchar(100)', notNull: true },
    slug: { type: 'varchar(100)', notNull: true, unique: true },
    image_url: { type: 'varchar(255)' },
    subcategories: { type: 'jsonb', notNull: false }, // e.g. [ { id, title, slug } ]
    created_at: { type: 'timestamp', default: pgm.func('now()') },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  // Indexes
  pgm.createIndex('users', 'email');
  pgm.createIndex('users', 'phone');
  pgm.createIndex('users', 'created_at');
  pgm.createIndex('categories', 'slug');
};

exports.down = async function (pgm) {
  pgm.dropTable('categories');
  pgm.dropTable('users');
};
