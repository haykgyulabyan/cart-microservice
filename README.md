# E-Commerce Cart Microservice

A complete Node.js/TypeScript microservice for managing e-commerce shopping carts with a test frontend.

## Project Structure

```
cartMicroserviceCursor/
├── backend/          # Node.js/TypeScript cart microservice
│   ├── src/
│   │   ├── types/    # TypeScript type definitions
│   │   ├── services/ # Business logic
│   │   ├── routes/   # API routes
│   │   └── index.ts  # Entry point
│   └── package.json
└── frontend/         # Simple HTML/JS test frontend
    ├── index.html
    └── app.js
```

## Features

### Backend
- ✅ Cart lifecycle management (create, read, update, delete)
- ✅ Add/remove items from cart
- ✅ Update item quantities
- ✅ Cart pricing snapshots (Quote)
- ✅ Shipping estimation inputs
- ✅ Promotions/discounts (percentage or fixed)
- ✅ Saved carts functionality
- ✅ Eventually consistent pricing (can reprice at checkout)
- ✅ RESTful API with Express

### Frontend
- ✅ Simple, modern UI for testing
- ✅ Create and manage carts
- ✅ Add/remove items
- ✅ Apply promotions
- ✅ Update shipping
- ✅ View cart quote/pricing

## Key Concepts

- **Cart**: Main entity managing the shopping basket
- **CartItem**: Individual products in the cart
- **Quote**: Pricing snapshot (subtotal, tax, shipping, discounts, total)
- **AppliedPromotion**: Discounts applied to the cart
- **ShippingEstimationInput**: Shipping calculation inputs

## Getting Started

### Backend Setup

```bash
cd backend
npm install
npm run dev
```

The backend will run on `http://localhost:3000`

### Frontend Setup

Simply open `frontend/index.html` in a web browser. Make sure the backend is running first!

## API Endpoints

### Cart Management
- `POST /api/carts` - Create a new cart
- `GET /api/carts/:cartId` - Get cart by ID
- `GET /api/carts/user/:userId` - Get cart by user ID
- `DELETE /api/carts/:cartId` - Delete cart

### Items
- `POST /api/carts/:cartId/items` - Add item to cart
- `PUT /api/carts/:cartId/items/:productId/:sku` - Update item quantity
- `DELETE /api/carts/:cartId/items/:productId/:sku` - Remove item
- `DELETE /api/carts/:cartId/items` - Clear all items

### Promotions
- `POST /api/carts/:cartId/promotions` - Apply promotion
- `DELETE /api/carts/:cartId/promotions/:promotionId` - Remove promotion

### Shipping
- `PUT /api/carts/:cartId/shipping` - Update shipping estimation

### Other
- `POST /api/carts/:cartId/save` - Save cart
- `GET /api/carts/user/:userId/saved` - Get saved carts
- `POST /api/carts/:cartId/reprice` - Reprice cart (for checkout validation)

## Example API Usage

### Create Cart
```bash
curl -X POST http://localhost:3000/api/carts \
  -H "Content-Type: application/json" \
  -d '{"userId": "user123"}'
```

### Add Item
```bash
curl -X POST http://localhost:3000/api/carts/{cartId}/items \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "prod1",
    "sku": "SKU001",
    "name": "Product Name",
    "unitPrice": 29.99,
    "currency": "USD",
    "quantity": 2
  }'
```

### Apply Promotion
```bash
curl -X POST http://localhost:3000/api/carts/{cartId}/promotions \
  -H "Content-Type: application/json" \
  -d '{
    "promotionId": "promo1",
    "code": "SAVE10",
    "name": "10% Off",
    "discountAmount": 10,
    "discountType": "percentage"
  }'
```

## Notes

- The cart uses in-memory storage (Map) for simplicity. In production, use Redis or a database.
- Pricing is eventually consistent - quotes can be recalculated at checkout using the `reprice` endpoint.
- Carts expire after 30 days (configurable).
- Shipping calculation is simplified for demonstration purposes.

## Production Considerations

- Add authentication/authorization
- Use Redis or database for cart persistence
- Add rate limiting
- Implement proper error handling and logging
- Add input validation middleware
- Use environment variables for configuration
- Add unit and integration tests
- Implement proper CORS configuration
- Add monitoring and health checks
