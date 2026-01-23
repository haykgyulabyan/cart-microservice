import { v4 as uuidv4 } from 'uuid';
import { Cart, CartItem, Quote, AppliedPromotion, ShippingEstimationInput } from '../types/cart';

// In-memory store (in production, use Redis or database)
const carts: Map<string, Cart> = new Map();

export class CartService {
  /**
   * Create a new cart
   */
  createCart(userId?: string, sessionId?: string): Cart {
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

    carts.set(cartId, cart);
    return cart;
  }

  /**
   * Get cart by ID
   */
  getCart(cartId: string): Cart | null {
    return carts.get(cartId) || null;
  }

  /**
   * Get cart by user ID or session ID
   */
  getCartByUser(userId?: string, sessionId?: string): Cart | null {
    for (const cart of carts.values()) {
      if (userId && cart.userId === userId) {
        return cart;
      }
      if (sessionId && cart.sessionId === sessionId) {
        return cart;
      }
    }
    return null;
  }

  /**
   * Add item to cart
   */
  addItem(cartId: string, item: Omit<CartItem, 'quantity'> & { quantity?: number }): Cart | null {
    const cart = carts.get(cartId);
    if (!cart) return null;

    const existingItemIndex = cart.items.findIndex(
      (i) => i.productId === item.productId && i.sku === item.sku
    );

    if (existingItemIndex >= 0) {
      // Update quantity
      cart.items[existingItemIndex].quantity += item.quantity || 1;
    } else {
      // Add new item
      cart.items.push({
        ...item,
        quantity: item.quantity || 1,
      });
    }

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions);
    cart.updatedAt = new Date();
    carts.set(cartId, cart);

    return cart;
  }

  /**
   * Update item quantity
   */
  updateItemQuantity(cartId: string, productId: string, sku: string, quantity: number): Cart | null {
    const cart = carts.get(cartId);
    if (!cart) return null;

    const itemIndex = cart.items.findIndex(
      (i) => i.productId === productId && i.sku === sku
    );

    if (itemIndex < 0) return null;

    if (quantity <= 0) {
      cart.items.splice(itemIndex, 1);
    } else {
      cart.items[itemIndex].quantity = quantity;
    }

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions);
    cart.updatedAt = new Date();
    carts.set(cartId, cart);

    return cart;
  }

  /**
   * Remove item from cart
   */
  removeItem(cartId: string, productId: string, sku: string): Cart | null {
    const cart = carts.get(cartId);
    if (!cart) return null;

    cart.items = cart.items.filter(
      (i) => !(i.productId === productId && i.sku === sku)
    );

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions);
    cart.updatedAt = new Date();
    carts.set(cartId, cart);

    return cart;
  }

  /**
   * Clear all items from cart
   */
  clearCart(cartId: string): Cart | null {
    const cart = carts.get(cartId);
    if (!cart) return null;

    cart.items = [];
    cart.quote = this.calculateQuote([], cart.quote.appliedPromotions);
    cart.updatedAt = new Date();
    carts.set(cartId, cart);

    return cart;
  }

  /**
   * Apply promotion to cart
   */
  applyPromotion(cartId: string, promotion: AppliedPromotion): Cart | null {
    const cart = carts.get(cartId);
    if (!cart) return null;

    // Remove existing promotion with same ID if exists
    cart.quote.appliedPromotions = cart.quote.appliedPromotions.filter(
      (p) => p.promotionId !== promotion.promotionId
    );

    cart.quote.appliedPromotions.push(promotion);
    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions);
    cart.updatedAt = new Date();
    carts.set(cartId, cart);

    return cart;
  }

  /**
   * Remove promotion from cart
   */
  removePromotion(cartId: string, promotionId: string): Cart | null {
    const cart = carts.get(cartId);
    if (!cart) return null;

    cart.quote.appliedPromotions = cart.quote.appliedPromotions.filter(
      (p) => p.promotionId !== promotionId
    );

    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions);
    cart.updatedAt = new Date();
    carts.set(cartId, cart);

    return cart;
  }

  /**
   * Update shipping estimation inputs
   */
  updateShippingEstimation(cartId: string, estimation: ShippingEstimationInput): Cart | null {
    const cart = carts.get(cartId);
    if (!cart) return null;

    cart.shippingEstimation = estimation;
    // Recalculate quote with shipping
    cart.quote = this.calculateQuote(cart.items, cart.quote.appliedPromotions, estimation);
    cart.updatedAt = new Date();
    carts.set(cartId, cart);

    return cart;
  }

  /**
   * Save cart (mark as saved)
   */
  saveCart(cartId: string): Cart | null {
    const cart = carts.get(cartId);
    if (!cart) return null;

    cart.saved = true;
    cart.updatedAt = new Date();
    carts.set(cartId, cart);

    return cart;
  }

  /**
   * Get saved carts for a user
   */
  getSavedCarts(userId: string): Cart[] {
    return Array.from(carts.values()).filter(
      (cart) => cart.userId === userId && cart.saved
    );
  }

  /**
   * Delete cart
   */
  deleteCart(cartId: string): boolean {
    return carts.delete(cartId);
  }

  /**
   * Reprice cart (recalculate quote - useful for checkout validation)
   */
  repriceCart(cartId: string): Cart | null {
    const cart = carts.get(cartId);
    if (!cart) return null;

    // Recalculate quote with current items and promotions
    cart.quote = this.calculateQuote(
      cart.items,
      cart.quote.appliedPromotions,
      cart.shippingEstimation
    );
    cart.updatedAt = new Date();
    carts.set(cartId, cart);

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
