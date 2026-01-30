import { v4 as uuidv4 } from 'uuid';
import { Cart, CartItem, Quote, AppliedPromotion, ShippingEstimationInput } from '../types/cart';
import { CartRepository } from '../repositories/cartRepository';

export class CartService {
  private repository: CartRepository;

  constructor(repository?: CartRepository) {
    this.repository = repository || new CartRepository();
  }

  /**
   * Create a new cart
   */
  async createCart(userId?: string, sessionId?: string): Promise<Cart> {
    const cartId = uuidv4();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days

    const cart: Cart = {
      id: cartId,
      userId,
      sessionId,
      items: [],
      quote: this.calculateQuote([]),
      saved: false,
      createdAt: now,
      updatedAt: now,
      expiresAt,
    };

    await this.repository.create(cart);
    return cart;
  }

  /**
   * Get cart by ID
   */
  async getCart(cartId: string): Promise<Cart | null> {
    return await this.repository.findById(cartId);
  }

  /**
   * Get cart by user ID or session ID
   */
  async getCartByUser(userId?: string, sessionId?: string): Promise<Cart | null> {
    return await this.repository.findByUser(userId, sessionId);
  }

  /**
   * Add item to cart
   */
  async addItem(cartId: string, item: Omit<CartItem, 'quantity'> & { quantity?: number }): Promise<Cart | null> {
    const cart = await this.repository.findById(cartId);
    if (!cart) return null;

    const quantity = item.quantity || 1;
    const existingItemIndex = cart.items.findIndex(
      (i) => i.productId === item.productId && i.sku === item.sku
    );

    if (existingItemIndex >= 0) {
      cart.items[existingItemIndex].quantity += quantity;
      await this.repository.updateItemQuantity(
        cartId,
        item.productId,
        item.sku,
        cart.items[existingItemIndex].quantity
      );
    } else {
      cart.items.push({
        ...item,
        quantity,
      });
      await this.repository.addItem(cartId, {
        ...item,
        quantity,
      });
    }

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions, cart.shippingEstimation);
    cart.updatedAt = new Date();
    await this.repository.update(cart);

    return cart;
  }

  /**
   * Update item quantity
   */
  async updateItemQuantity(cartId: string, productId: string, sku: string, quantity: number): Promise<Cart | null> {
    const cart = await this.repository.findById(cartId);
    if (!cart) return null;

    const itemIndex = cart.items.findIndex(
      (i) => i.productId === productId && i.sku === sku
    );

    if (itemIndex < 0) return null;

    if (quantity <= 0) {
      cart.items.splice(itemIndex, 1);
      await this.repository.removeItem(cartId, productId, sku);
    } else {
      cart.items[itemIndex].quantity = quantity;
      await this.repository.updateItemQuantity(cartId, productId, sku, quantity);
    }

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions, cart.shippingEstimation);
    cart.updatedAt = new Date();
    await this.repository.update(cart);

    return cart;
  }

  /**
   * Remove item from cart
   */
  async removeItem(cartId: string, productId: string, sku: string): Promise<Cart | null> {
    const cart = await this.repository.findById(cartId);
    if (!cart) return null;

    cart.items = cart.items.filter(
      (i) => !(i.productId === productId && i.sku === sku)
    );

    await this.repository.removeItem(cartId, productId, sku);

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions, cart.shippingEstimation);
    cart.updatedAt = new Date();
    await this.repository.update(cart);

    return cart;
  }

  /**
   * Clear all items from cart
   */
  async clearCart(cartId: string): Promise<Cart | null> {
    const cart = await this.repository.findById(cartId);
    if (!cart) return null;

    cart.items = [];
    await this.repository.clearItems(cartId);

    cart.quote = this.calculateQuote([], cart.quote.appliedPromotions, cart.shippingEstimation);
    cart.updatedAt = new Date();
    await this.repository.update(cart);

    return cart;
  }

  /**
   * Apply promotion to cart
   */
  async applyPromotion(cartId: string, promotion: AppliedPromotion): Promise<Cart | null> {
    const cart = await this.repository.findById(cartId);
    if (!cart) return null;

    // Remove existing promotion with same ID if exists
    cart.quote.appliedPromotions = cart.quote.appliedPromotions.filter(
      (p) => p.promotionId !== promotion.promotionId
    );

    cart.quote.appliedPromotions.push(promotion);
    await this.repository.removePromotion(cartId, promotion.promotionId);
    await this.repository.addPromotion(cartId, promotion);

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions, cart.shippingEstimation);
    cart.updatedAt = new Date();
    await this.repository.update(cart);

    return cart;
  }

  /**
   * Remove promotion from cart
   */
  async removePromotion(cartId: string, promotionId: string): Promise<Cart | null> {
    const cart = await this.repository.findById(cartId);
    if (!cart) return null;

    cart.quote.appliedPromotions = cart.quote.appliedPromotions.filter(
      (p) => p.promotionId !== promotionId
    );

    await this.repository.removePromotion(cartId, promotionId);

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions, cart.shippingEstimation);
    cart.updatedAt = new Date();
    await this.repository.update(cart);

    return cart;
  }

  /**
   * Update shipping estimation inputs
   */
  async updateShippingEstimation(cartId: string, estimation: ShippingEstimationInput): Promise<Cart | null> {
    const cart = await this.repository.findById(cartId);
    if (!cart) return null;

    cart.shippingEstimation = estimation;
    await this.repository.updateShippingEstimation(cartId, estimation);

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions, estimation);
    cart.updatedAt = new Date();
    await this.repository.update(cart);

    return cart;
  }

  /**
   * Save cart (mark as saved)
   */
  async saveCart(cartId: string): Promise<Cart | null> {
    const cart = await this.repository.findById(cartId);
    if (!cart) return null;

    cart.saved = true;
    cart.updatedAt = new Date();
    await this.repository.update(cart);

    return cart;
  }

  /**
   * Get saved carts for a user
   */
  async getSavedCarts(userId: string): Promise<Cart[]> {
    return await this.repository.getSavedCarts(userId);
  }

  /**
   * Delete cart
   */
  async deleteCart(cartId: string): Promise<boolean> {
    return await this.repository.delete(cartId);
  }

  /**
   * Reprice cart (recalculate quote - useful for checkout validation)
   */
  async repriceCart(cartId: string): Promise<Cart | null> {
    const cart = await this.repository.findById(cartId);
    if (!cart) return null;

    // Recalculate quote with current items and promotions
    cart.quote = this.calculateQuote(
      cart.items,
      cart.quote.appliedPromotions,
      cart.shippingEstimation
    );
    cart.updatedAt = new Date();
    await this.repository.update(cart);

    return cart;
  }

  /**
   * Calculate quote/pricing for cart items
   * This is eventually consistent - can be recalculated at checkout
   */
  private calculateQuote(
    items: CartItem[],
    existingPromotions: AppliedPromotion[] = [],
    shippingEstimation?: ShippingEstimationInput
  ): Quote {
    const currency = items[0]?.currency || 'USD';
    
    // Calculate subtotal
    const subtotal = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );

    // Calculate discount from promotions
    let discount = 0;
    const appliedPromotions: AppliedPromotion[] = [];

    for (const promotion of existingPromotions) {
      let promoDiscount = 0;
      
      if (promotion.discountType === 'percentage') {
        promoDiscount = (subtotal * promotion.discountAmount) / 100;
      } else {
        promoDiscount = Math.min(promotion.discountAmount, subtotal);
      }

      discount += promoDiscount;
      appliedPromotions.push(promotion);
    }

    // Calculate shipping (simple estimation)
    let shipping = 0;
    if (shippingEstimation) {
      // Simple shipping calculation based on subtotal and location
      if (subtotal > 0) {
        if (shippingEstimation.country === 'US') {
          shipping = subtotal < 50 ? 5.99 : 0; // Free shipping over $50
        } else {
          shipping = subtotal < 100 ? 15.99 : 9.99;
        }
      }
    }

    // Calculate tax (simplified - 10% of subtotal after discount)
    const taxableAmount = subtotal - discount;
    const tax = taxableAmount * 0.1;

    // Calculate total
    const total = subtotal - discount + shipping + tax;

    return {
      subtotal,
      tax,
      shipping,
      discount,
      total,
      currency,
      appliedPromotions,
      calculatedAt: new Date(),
    };
  }
}
