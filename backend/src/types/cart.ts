export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  imageUrl?: string;
}

export interface AppliedPromotion {
  promotionId: string;
  code?: string;
  name: string;
  discountAmount: number;
  discountType: 'percentage' | 'fixed';
  description?: string;
}

export interface Quote {
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  currency: string;
  appliedPromotions: AppliedPromotion[];
  calculatedAt: Date;
}

export interface ShippingEstimationInput {
  country: string;
  region?: string;
  postalCode?: string;
  shippingMethod?: string;
}

export interface Cart {
  id: string;
  userId?: string;
  sessionId?: string;
  items: CartItem[];
  quote: Quote;
  shippingEstimation?: ShippingEstimationInput;
  saved: boolean;
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}
