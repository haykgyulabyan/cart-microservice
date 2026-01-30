import { Router, Request, Response } from 'express';
import { CartService } from '../services/cartService';
import { CartItem, AppliedPromotion, ShippingEstimationInput } from '../types/cart';

const router = Router();
const cartService = new CartService();

// Create a new cart
router.post('/', async (req: Request, res: Response) => {
  try {
    const { userId, sessionId } = req.body;
    const cart = await cartService.createCart(userId, sessionId);
    res.status(201).json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create cart' });
  }
});

// Get cart by ID
router.get('/:cartId', async (req: Request, res: Response) => {
  try {
    const { cartId } = req.params;
    const cart = await cartService.getCart(cartId);

    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get cart' });
  }
});

// Get cart by user/session
router.get('/user/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { sessionId } = req.query;
    const cart = await cartService.getCartByUser(userId, sessionId as string);

    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get cart' });
  }
});

// Add item to cart
router.post('/:cartId/items', async (req: Request, res: Response) => {
  try {
    const { cartId } = req.params;
    const item: Omit<CartItem, 'quantity'> & { quantity?: number } = req.body;

    const cart = await cartService.addItem(cartId, item);

    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add item' });
  }
});

// Update item quantity
router.put('/:cartId/items/:productId/:sku', async (req: Request, res: Response) => {
  try {
    const { cartId, productId, sku } = req.params;
    const { quantity } = req.body;

    if (typeof quantity !== 'number' || quantity < 0) {
      return res.status(400).json({ error: 'Invalid quantity' });
    }

    const cart = await cartService.updateItemQuantity(cartId, productId, sku, quantity);

    if (!cart) {
      return res.status(404).json({ error: 'Cart or item not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update item' });
  }
});

// Remove item from cart
router.delete('/:cartId/items/:productId/:sku', async (req: Request, res: Response) => {
  try {
    const { cartId, productId, sku } = req.params;
    const cart = await cartService.removeItem(cartId, productId, sku);

    if (!cart) {
      return res.status(404).json({ error: 'Cart or item not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

// Clear cart
router.delete('/:cartId/items', async (req: Request, res: Response) => {
  try {
    const { cartId } = req.params;
    const cart = await cartService.clearCart(cartId);

    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear cart' });
  }
});

// Apply promotion
router.post('/:cartId/promotions', async (req: Request, res: Response) => {
  try {
    const { cartId } = req.params;
    const promotion: AppliedPromotion = req.body;

    const cart = await cartService.applyPromotion(cartId, promotion);

    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to apply promotion' });
  }
});

// Remove promotion
router.delete('/:cartId/promotions/:promotionId', async (req: Request, res: Response) => {
  try {
    const { cartId, promotionId } = req.params;
    const cart = await cartService.removePromotion(cartId, promotionId);

    if (!cart) {
      return res.status(404).json({ error: 'Cart or promotion not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to remove promotion' });
  }
});

// Update shipping estimation
router.put('/:cartId/shipping', async (req: Request, res: Response) => {
  try {
    const { cartId } = req.params;
    const estimation: ShippingEstimationInput = req.body;

    const cart = await cartService.updateShippingEstimation(cartId, estimation);

    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update shipping estimation' });
  }
});

// Save cart
router.post('/:cartId/save', async (req: Request, res: Response) => {
  try {
    const { cartId } = req.params;
    const cart = await cartService.saveCart(cartId);

    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to save cart' });
  }
});

// Get saved carts for user
router.get('/user/:userId/saved', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const savedCarts = await cartService.getSavedCarts(userId);
    res.json(savedCarts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get saved carts' });
  }
});

// Reprice cart (for checkout validation)
router.post('/:cartId/reprice', async (req: Request, res: Response) => {
  try {
    const { cartId } = req.params;
    const cart = await cartService.repriceCart(cartId);

    if (!cart) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    res.json(cart);
  } catch (error) {
    res.status(500).json({ error: 'Failed to reprice cart' });
  }
});

// Delete cart
router.delete('/:cartId', async (req: Request, res: Response) => {
  try {
    const { cartId } = req.params;
    const deleted = await cartService.deleteCart(cartId);

    if (!deleted) {
      return res.status(404).json({ error: 'Cart not found' });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete cart' });
  }
});

export default router;
