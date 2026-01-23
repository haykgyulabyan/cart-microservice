# Cart Microservice

A Node.js/TypeScript microservice for managing e-commerce shopping carts.

## Features

- Cart lifecycle management
- Add/remove items
- Cart pricing snapshots (quotes)
- Shipping estimation
- Promotions/discounts
- Saved carts
- Eventually consistent pricing (can reprice at checkout)

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

## Build

```bash
npm run build
npm start
```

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

## Example Usage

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
