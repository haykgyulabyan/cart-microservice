import { query } from './connection';

async function migrate() {
  try {
    console.log('Running database migrations...');

    // Create carts table
    await query(`
      CREATE TABLE IF NOT EXISTS carts (
        id VARCHAR(255) PRIMARY KEY,
        user_id VARCHAR(255),
        session_id VARCHAR(255),
        saved BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP
      )
    `);

    // Create cart_items table
    await query(`
      CREATE TABLE IF NOT EXISTS cart_items (
        id SERIAL PRIMARY KEY,
        cart_id VARCHAR(255) REFERENCES carts(id) ON DELETE CASCADE,
        product_id VARCHAR(255) NOT NULL,
        sku VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        quantity INTEGER NOT NULL,
        unit_price DECIMAL(10, 2) NOT NULL,
        currency VARCHAR(10) NOT NULL,
        image_url VARCHAR(500),
        UNIQUE(cart_id, product_id, sku)
      )
    `);

    // Create applied_promotions table
    await query(`
      CREATE TABLE IF NOT EXISTS applied_promotions (
        id SERIAL PRIMARY KEY,
        cart_id VARCHAR(255) REFERENCES carts(id) ON DELETE CASCADE,
        promotion_id VARCHAR(255) NOT NULL,
        code VARCHAR(100),
        name VARCHAR(255) NOT NULL,
        discount_amount DECIMAL(10, 2) NOT NULL,
        discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
        description TEXT
      )
    `);

    // Create quotes table
    await query(`
      CREATE TABLE IF NOT EXISTS quotes (
        id SERIAL PRIMARY KEY,
        cart_id VARCHAR(255) UNIQUE REFERENCES carts(id) ON DELETE CASCADE,
        subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0,
        tax DECIMAL(10, 2) NOT NULL DEFAULT 0,
        shipping DECIMAL(10, 2) NOT NULL DEFAULT 0,
        discount DECIMAL(10, 2) NOT NULL DEFAULT 0,
        total DECIMAL(10, 2) NOT NULL DEFAULT 0,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create shipping_estimations table
    await query(`
      CREATE TABLE IF NOT EXISTS shipping_estimations (
        id SERIAL PRIMARY KEY,
        cart_id VARCHAR(255) UNIQUE REFERENCES carts(id) ON DELETE CASCADE,
        country VARCHAR(100) NOT NULL,
        region VARCHAR(100),
        postal_code VARCHAR(50),
        shipping_method VARCHAR(100)
      )
    `);

    // Create indexes for better performance
    await query(`
      CREATE INDEX IF NOT EXISTS idx_carts_user_id ON carts(user_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_carts_session_id ON carts(session_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON cart_items(cart_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_applied_promotions_cart_id ON applied_promotions(cart_id)
    `);

    console.log('Migrations completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
