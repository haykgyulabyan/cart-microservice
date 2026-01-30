import { query } from '../db/connection';
import { Cart, CartItem, Quote, AppliedPromotion, ShippingEstimationInput } from '../types/cart';

export class CartRepository {
  async create(cart: Cart): Promise<Cart> {
    await query(
      `INSERT INTO carts (id, user_id, session_id, saved, created_at, updated_at, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        cart.id,
        cart.userId || null,
        cart.sessionId || null,
        cart.saved,
        cart.createdAt,
        cart.updatedAt,
        cart.expiresAt || null,
      ]
    );

    // Insert quote
    await query(
      `INSERT INTO quotes (cart_id, subtotal, tax, shipping, discount, total, currency, calculated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        cart.id,
        cart.quote.subtotal,
        cart.quote.tax,
        cart.quote.shipping,
        cart.quote.discount,
        cart.quote.total,
        cart.quote.currency,
        cart.quote.calculatedAt,
      ]
    );

    // Insert items
    for (const item of cart.items) {
      await this.addItem(cart.id, item);
    }

    // Insert promotions
    for (const promotion of cart.quote.appliedPromotions) {
      await this.addPromotion(cart.id, promotion);
    }

    // Insert shipping estimation if exists
    if (cart.shippingEstimation) {
      await this.updateShippingEstimation(cart.id, cart.shippingEstimation);
    }

    return cart;
  }

  async findById(cartId: string): Promise<Cart | null> {
    const cartResult = await query('SELECT * FROM carts WHERE id = $1', [cartId]);
    if (cartResult.rows.length === 0) return null;

    const cartRow = cartResult.rows[0];
    const items = await this.getItems(cartId);
    const quote = await this.getQuote(cartId);
    const shippingEstimation = await this.getShippingEstimation(cartId);

    return {
      id: cartRow.id,
      userId: cartRow.user_id,
      sessionId: cartRow.session_id,
      items,
      quote,
      shippingEstimation: shippingEstimation || undefined,
      saved: cartRow.saved,
      createdAt: cartRow.created_at,
      updatedAt: cartRow.updated_at,
      expiresAt: cartRow.expires_at || undefined,
    };
  }

  async findByUser(userId?: string, sessionId?: string): Promise<Cart | null> {
    let cartResult;
    if (userId) {
      cartResult = await query('SELECT * FROM carts WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1', [userId]);
    } else if (sessionId) {
      cartResult = await query('SELECT * FROM carts WHERE session_id = $1 ORDER BY created_at DESC LIMIT 1', [sessionId]);
    } else {
      return null;
    }

    if (cartResult.rows.length === 0) return null;
    return this.findById(cartResult.rows[0].id);
  }

  async update(cart: Cart): Promise<Cart> {
    await query(
      `UPDATE carts SET user_id = $1, session_id = $2, saved = $3, updated_at = $4, expires_at = $5
       WHERE id = $6`,
      [
        cart.userId || null,
        cart.sessionId || null,
        cart.saved,
        cart.updatedAt,
        cart.expiresAt || null,
        cart.id,
      ]
    );

    // Update quote
    await query(
      `UPDATE quotes SET subtotal = $1, tax = $2, shipping = $3, discount = $4, total = $5, currency = $6, calculated_at = $7
       WHERE cart_id = $8`,
      [
        cart.quote.subtotal,
        cart.quote.tax,
        cart.quote.shipping,
        cart.quote.discount,
        cart.quote.total,
        cart.quote.currency,
        cart.quote.calculatedAt,
        cart.id,
      ]
    );

    return cart;
  }

  async delete(cartId: string): Promise<boolean> {
    const result = await query('DELETE FROM carts WHERE id = $1', [cartId]);
    return (result.rowCount || 0) > 0;
  }

  async getItems(cartId: string): Promise<CartItem[]> {
    const result = await query('SELECT * FROM cart_items WHERE cart_id = $1', [cartId]);
    return result.rows.map((row) => ({
      productId: row.product_id,
      sku: row.sku,
      name: row.name,
      quantity: row.quantity,
      unitPrice: parseFloat(row.unit_price),
      currency: row.currency,
      imageUrl: row.image_url || undefined,
    }));
  }

  async addItem(cartId: string, item: CartItem): Promise<void> {
    await query(
      `INSERT INTO cart_items (cart_id, product_id, sku, name, quantity, unit_price, currency, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (cart_id, product_id, sku)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity`,
      [
        cartId,
        item.productId,
        item.sku,
        item.name,
        item.quantity,
        item.unitPrice,
        item.currency,
        item.imageUrl || null,
      ]
    );
  }

  async updateItemQuantity(cartId: string, productId: string, sku: string, quantity: number): Promise<void> {
    if (quantity <= 0) {
      await query('DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2 AND sku = $3', [
        cartId,
        productId,
        sku,
      ]);
    } else {
      await query(
        'UPDATE cart_items SET quantity = $1 WHERE cart_id = $2 AND product_id = $3 AND sku = $4',
        [quantity, cartId, productId, sku]
      );
    }
  }

  async removeItem(cartId: string, productId: string, sku: string): Promise<void> {
    await query('DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2 AND sku = $3', [
      cartId,
      productId,
      sku,
    ]);
  }

  async clearItems(cartId: string): Promise<void> {
    await query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);
  }

  async getQuote(cartId: string): Promise<Quote> {
    const quoteResult = await query('SELECT * FROM quotes WHERE cart_id = $1', [cartId]);
    if (quoteResult.rows.length === 0) {
      // Return default quote if not found
      return {
        subtotal: 0,
        tax: 0,
        shipping: 0,
        discount: 0,
        total: 0,
        currency: 'USD',
        appliedPromotions: [],
        calculatedAt: new Date(),
      };
    }

    const quoteRow = quoteResult.rows[0];
    const promotions = await this.getPromotions(cartId);

    return {
      subtotal: parseFloat(quoteRow.subtotal),
      tax: parseFloat(quoteRow.tax),
      shipping: parseFloat(quoteRow.shipping),
      discount: parseFloat(quoteRow.discount),
      total: parseFloat(quoteRow.total),
      currency: quoteRow.currency,
      appliedPromotions: promotions,
      calculatedAt: quoteRow.calculated_at,
    };
  }

  async getPromotions(cartId: string): Promise<AppliedPromotion[]> {
    const result = await query('SELECT * FROM applied_promotions WHERE cart_id = $1', [cartId]);
    return result.rows.map((row) => ({
      promotionId: row.promotion_id,
      code: row.code || undefined,
      name: row.name,
      discountAmount: parseFloat(row.discount_amount),
      discountType: row.discount_type as 'percentage' | 'fixed',
      description: row.description || undefined,
    }));
  }

  async addPromotion(cartId: string, promotion: AppliedPromotion): Promise<void> {
    // First remove existing promotion with same ID
    await query('DELETE FROM applied_promotions WHERE cart_id = $1 AND promotion_id = $2', [
      cartId,
      promotion.promotionId,
    ]);

    await query(
      `INSERT INTO applied_promotions (cart_id, promotion_id, code, name, discount_amount, discount_type, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        cartId,
        promotion.promotionId,
        promotion.code || null,
        promotion.name,
        promotion.discountAmount,
        promotion.discountType,
        promotion.description || null,
      ]
    );
  }

  async removePromotion(cartId: string, promotionId: string): Promise<void> {
    await query('DELETE FROM applied_promotions WHERE cart_id = $1 AND promotion_id = $2', [cartId, promotionId]);
  }

  async clearPromotions(cartId: string): Promise<void> {
    await query('DELETE FROM applied_promotions WHERE cart_id = $1', [cartId]);
  }

  async getShippingEstimation(cartId: string): Promise<ShippingEstimationInput | null> {
    const result = await query('SELECT * FROM shipping_estimations WHERE cart_id = $1', [cartId]);
    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    return {
      country: row.country,
      region: row.region || undefined,
      postalCode: row.postal_code || undefined,
      shippingMethod: row.shipping_method || undefined,
    };
  }

  async updateShippingEstimation(cartId: string, estimation: ShippingEstimationInput): Promise<void> {
    await query(
      `INSERT INTO shipping_estimations (cart_id, country, region, postal_code, shipping_method)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (cart_id)
       DO UPDATE SET country = EXCLUDED.country, region = EXCLUDED.region, 
                     postal_code = EXCLUDED.postal_code, shipping_method = EXCLUDED.shipping_method`,
      [
        cartId,
        estimation.country,
        estimation.region || null,
        estimation.postalCode || null,
        estimation.shippingMethod || null,
      ]
    );
  }

  async getSavedCarts(userId: string): Promise<Cart[]> {
    const result = await query('SELECT id FROM carts WHERE user_id = $1 AND saved = TRUE', [userId]);
    const carts: Cart[] = [];
    for (const row of result.rows) {
      const cart = await this.findById(row.id);
      if (cart) carts.push(cart);
    }
    return carts;
  }
}
