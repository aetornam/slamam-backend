/* eslint-disable no-unused-vars */
/**
 * @param {import('node-pg-migrate').MigrationBuilder} pgm
 */
exports.shorthands = undefined;

exports.up = async function (pgm) {
  pgm.createTable('slides', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('uuid_generate_v4()') },
    title: { type: 'varchar(200)', notNull: true },
    subtitle: { type: 'varchar(500)' },
    image_url: { type: 'varchar(1000)', notNull: true },
    cta_text: { type: 'varchar(200)' },
    cta_href: { type: 'varchar(500)' },
    is_active: { type: 'boolean', default: true },
    display_order: { type: 'integer', default: 0 },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('slides', 'display_order');
  pgm.createIndex('slides', 'is_active');
};

exports.down = async function (pgm) {
  pgm.dropTable('slides');
};
