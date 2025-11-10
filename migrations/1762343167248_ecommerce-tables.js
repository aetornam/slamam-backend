/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
exports.shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.up = (pgm) => {
  // ========================================
  // PRODUCTS TABLE
  // ========================================
  pgm.createTable('products', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    name: { type: 'varchar(200)', notNull: true },
    slug: { type: 'varchar(200)', notNull: true, unique: true },
    description: { type: 'text' },
    short_description: { type: 'varchar(500)' },
    price: { type: 'decimal(10,2)', notNull: true },
    compare_price: { type: 'decimal(10,2)' }, // Original price for discounts
    cost_price: { type: 'decimal(10,2)' }, // For profit calculation
    stock_quantity: { type: 'integer', default: 0 },
    sku: { type: 'varchar(100)', unique: true },
    category_id: {
      type: 'uuid',
      references: 'categories(id)',
      onDelete: 'SET NULL',
    },
    subcategory_id: { type: 'varchar(100)' }, // From categories.subcategories jsonb
    is_featured: { type: 'boolean', default: false },
    is_active: { type: 'boolean', default: true },
    tags: { type: 'text[]' }, // Array of tags for search
    meta_title: { type: 'varchar(200)' },
    meta_description: { type: 'varchar(500)' },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  // Indexes for products
  pgm.createIndex('products', 'slug');
  pgm.createIndex('products', 'category_id');
  pgm.createIndex('products', 'is_active');
  pgm.createIndex('products', 'is_featured');
  pgm.createIndex('products', 'created_at');

  // ========================================
  // PRODUCT MEDIA TABLE
  // ========================================
  pgm.createTable('product_media', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    product_id: {
      type: 'uuid',
      notNull: true,
      references: 'products(id)',
      onDelete: 'CASCADE',
    },
    media_type: { type: 'varchar(20)', notNull: true }, // 'image' or 'video'
    url: { type: 'varchar(500)', notNull: true },
    thumbnail_url: { type: 'varchar(500)' }, // For videos
    alt_text: { type: 'varchar(200)' },
    display_order: { type: 'integer', default: 0 },
    is_primary: { type: 'boolean', default: false },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('product_media', 'product_id');
  pgm.createIndex('product_media', ['product_id', 'is_primary']);

  // ========================================
  // SERVICES TABLE
  // ========================================
  pgm.createTable('services', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    name: { type: 'varchar(200)', notNull: true },
    slug: { type: 'varchar(200)', notNull: true, unique: true },
    description: { type: 'text' },
    short_description: { type: 'varchar(500)' },
    price: { type: 'decimal(10,2)', notNull: true },
    duration_minutes: { type: 'integer' }, // Service duration
    category_id: {
      type: 'uuid',
      references: 'categories(id)',
      onDelete: 'SET NULL',
    },
    image_url: { type: 'varchar(500)' },
    is_active: { type: 'boolean', default: true },
    max_bookings_per_day: { type: 'integer', default: 10 },
    requires_approval: { type: 'boolean', default: true },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('services', 'slug');
  pgm.createIndex('services', 'is_active');

  // ========================================
  // BOOKINGS TABLE
  // ========================================
  pgm.createTable('bookings', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    user_id: {
      type: 'uuid',
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
    service_id: {
      type: 'uuid',
      notNull: true,
      references: 'services(id)',
      onDelete: 'CASCADE',
    },
    booking_date: { type: 'date', notNull: true },
    booking_time: { type: 'time', notNull: true },
    status: { type: 'varchar(20)', default: 'pending' }, // pending, confirmed, completed, cancelled
    customer_name: { type: 'varchar(100)', notNull: true },
    customer_email: { type: 'varchar(100)', notNull: true },
    customer_phone: { type: 'varchar(20)', notNull: true },
    notes: { type: 'text' },
    admin_notes: { type: 'text' },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('bookings', 'user_id');
  pgm.createIndex('bookings', 'service_id');
  pgm.createIndex('bookings', 'booking_date');
  pgm.createIndex('bookings', 'status');

  // ========================================
  // CART TABLE
  // ========================================
  pgm.createTable('cart', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    user_id: {
      type: 'uuid',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: 'uuid',
      notNull: true,
      references: 'products(id)',
      onDelete: 'CASCADE',
    },
    quantity: { type: 'integer', default: 1, notNull: true },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  // Unique constraint: one product per user in cart
  pgm.addConstraint('cart', 'unique_user_product', {
    unique: ['user_id', 'product_id'],
  });

  pgm.createIndex('cart', 'user_id');

  // ========================================
  // ORDERS TABLE
  // ========================================
  pgm.createTable('orders', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    order_number: { type: 'varchar(50)', notNull: true, unique: true },
    user_id: {
      type: 'uuid',
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
    customer_name: { type: 'varchar(100)', notNull: true },
    customer_email: { type: 'varchar(100)', notNull: true },
    customer_phone: { type: 'varchar(20)', notNull: true },
    shipping_address: { type: 'text' },
    subtotal: { type: 'decimal(10,2)', notNull: true },
    tax: { type: 'decimal(10,2)', default: 0 },
    shipping_fee: { type: 'decimal(10,2)', default: 0 },
    discount: { type: 'decimal(10,2)', default: 0 },
    total: { type: 'decimal(10,2)', notNull: true },
    status: { type: 'varchar(20)', default: 'pending' }, // pending, processing, shipped, delivered, cancelled
    payment_status: { type: 'varchar(20)', default: 'pending' }, // pending, paid, failed, refunded
    payment_method: { type: 'varchar(50)' },
    notes: { type: 'text' },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('orders', 'order_number');
  pgm.createIndex('orders', 'user_id');
  pgm.createIndex('orders', 'status');
  pgm.createIndex('orders', 'payment_status');
  pgm.createIndex('orders', 'created_at');

  // ========================================
  // ORDER ITEMS TABLE
  // ========================================
  pgm.createTable('order_items', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    order_id: {
      type: 'uuid',
      notNull: true,
      references: 'orders(id)',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: 'uuid',
      references: 'products(id)',
      onDelete: 'SET NULL',
    },
    product_name: { type: 'varchar(200)', notNull: true },
    product_sku: { type: 'varchar(100)' },
    quantity: { type: 'integer', notNull: true },
    unit_price: { type: 'decimal(10,2)', notNull: true },
    total_price: { type: 'decimal(10,2)', notNull: true },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('order_items', 'order_id');
  pgm.createIndex('order_items', 'product_id');

  // ========================================
  // PAYMENTS TABLE
  // ========================================
  pgm.createTable('payments', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    order_id: {
      type: 'uuid',
      notNull: true,
      references: 'orders(id)',
      onDelete: 'CASCADE',
    },
    transaction_id: { type: 'varchar(200)', unique: true },
    payment_gateway: { type: 'varchar(50)' }, // paystack, flutterwave
    amount: { type: 'decimal(10,2)', notNull: true },
    currency: { type: 'varchar(10)', default: 'GHS' },
    status: { type: 'varchar(20)' }, // success, failed, pending
    payment_method: { type: 'varchar(50)' }, // card, mobile_money, bank_transfer
    gateway_response: { type: 'jsonb' },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('payments', 'order_id');
  pgm.createIndex('payments', 'transaction_id');
  pgm.createIndex('payments', 'status');

  // ========================================
  // RECEIPTS TABLE
  // ========================================
  pgm.createTable('receipts', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    order_id: {
      type: 'uuid',
      notNull: true,
      references: 'orders(id)',
      onDelete: 'CASCADE',
    },
    receipt_number: { type: 'varchar(50)', notNull: true, unique: true },
    pdf_url: { type: 'varchar(500)' },
    sent_via: { type: 'varchar(50)' }, // email, sms, both
    email_sent_at: { type: 'timestamp' },
    sms_sent_at: { type: 'timestamp' },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('receipts', 'order_id');
  pgm.createIndex('receipts', 'receipt_number');

  // ========================================
  // TESTIMONIALS TABLE
  // ========================================
  pgm.createTable('testimonials', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    user_id: {
      type: 'uuid',
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
    customer_name: { type: 'varchar(100)', notNull: true },
    customer_email: { type: 'varchar(100)' },
    content: { type: 'text', notNull: true },
    rating: { type: 'integer', notNull: true },
    status: { type: 'varchar(20)', default: 'pending' }, // pending, approved, rejected
    is_featured: { type: 'boolean', default: false },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  // Add check constraint for rating (1-5)
  pgm.addConstraint('testimonials', 'rating_check', {
    check: 'rating >= 1 AND rating <= 5',
  });

  pgm.createIndex('testimonials', 'user_id');
  pgm.createIndex('testimonials', 'status');
  pgm.createIndex('testimonials', 'is_featured');

  // ========================================
  // TESTIMONIAL MEDIA TABLE
  // ========================================
  pgm.createTable('testimonial_media', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    testimonial_id: {
      type: 'uuid',
      notNull: true,
      references: 'testimonials(id)',
      onDelete: 'CASCADE',
    },
    media_type: { type: 'varchar(20)', notNull: true }, // 'image' or 'video'
    url: { type: 'varchar(500)', notNull: true },
    thumbnail_url: { type: 'varchar(500)' },
    created_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('testimonial_media', 'testimonial_id');

  // ========================================
  // SITE SETTINGS TABLE
  // ========================================
  pgm.createTable('site_settings', {
    id: {
      type: 'uuid',
      primaryKey: true,
      default: pgm.func('uuid_generate_v4()'),
    },
    key: { type: 'varchar(100)', notNull: true, unique: true },
    value: { type: 'text' },
    type: { type: 'varchar(50)' }, // string, number, boolean, json
    description: { type: 'text' },
    updated_at: { type: 'timestamp', default: pgm.func('now()') },
  });

  pgm.createIndex('site_settings', 'key');
};

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
exports.down = (pgm) => {
  // Drop tables in reverse order (to respect foreign key constraints)
  pgm.dropTable('site_settings');
  pgm.dropTable('testimonial_media');
  pgm.dropTable('testimonials');
  pgm.dropTable('receipts');
  pgm.dropTable('payments');
  pgm.dropTable('order_items');
  pgm.dropTable('orders');
  pgm.dropTable('cart');
  pgm.dropTable('bookings');
  pgm.dropTable('services');
  pgm.dropTable('product_media');
  pgm.dropTable('products');
};
