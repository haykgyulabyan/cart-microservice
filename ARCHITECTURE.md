# Cart Microservice Architecture

## Overview

This is a **layered, service-oriented architecture** built with Node.js/TypeScript and Express. The design follows separation of concerns with clear boundaries between layers.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Test UI)                    │
│              (HTML/JavaScript - Static)                  │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP/REST
                     │
┌────────────────────▼────────────────────────────────────┐
│              API Layer (Express Routes)                   │
│  ┌──────────────────────────────────────────────────┐   │
│  │  /api/carts/*                                    │   │
│  │  - Request/Response handling                     │   │
│  │  - Input validation                              │   │
│  │  - HTTP status codes                             │   │
│  └──────────────────────────────────────────────────┘   │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│            Service Layer (Business Logic)                 │
│  ┌──────────────────────────────────────────────────┐   │
│  │  CartService                                      │   │
│  │  - Cart lifecycle management                      │   │
│  │  - Item operations                                │   │
│  │  - Quote calculation                              │   │
│  │  - Promotion handling                             │   │
│  │  - Shipping estimation                            │   │
│  └──────────────────────────────────────────────────┘   │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│            Data Layer (In-Memory Storage)                │
│  ┌──────────────────────────────────────────────────┐   │
│  │  Map<string, Cart>                               │   │
│  │  - Key: cartId                                   │   │
│  │  - Value: Cart object                            │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

## Layer Breakdown

### 1. **API Layer** (`routes/cartRoutes.ts`)

**Responsibility**: HTTP request/response handling, routing, and basic validation

**Pattern**: RESTful API with Express Router

**Key Features**:
- RESTful endpoints following REST conventions
- HTTP method mapping (GET, POST, PUT, DELETE)
- Status code management (200, 201, 404, 500)
- Error handling and response formatting
- Request parameter extraction

**Example Flow**:
```typescript
POST /api/carts/:cartId/items
  → Extract cartId from params
  → Extract item data from body
  → Call cartService.addItem()
  → Return cart or error
```

### 2. **Service Layer** (`services/cartService.ts`)

**Responsibility**: Business logic, domain operations, and data manipulation

**Pattern**: Service class with encapsulated business rules

**Key Features**:
- **Cart Lifecycle**: Create, read, update, delete
- **Item Management**: Add, update quantity, remove, clear
- **Quote Calculation**: Automatic pricing recalculation
- **Promotion Engine**: Apply/remove discounts
- **Shipping Logic**: Calculate shipping based on location
- **Saved Carts**: Persistence and retrieval

**Design Decisions**:
- **Single Responsibility**: Each method handles one operation
- **Immutability**: Returns new cart state after operations
- **Automatic Recalculation**: Quote recalculates after any change
- **Eventually Consistent**: Quote is a snapshot that can be repriced

### 3. **Type/Model Layer** (`types/cart.ts`)

**Responsibility**: Type definitions and domain models

**Pattern**: TypeScript interfaces defining the domain model

**Key Entities**:

#### `Cart`
- Root aggregate containing all cart data
- Owns items, quote, shipping estimation
- Tracks lifecycle (created, updated, expires)

#### `CartItem`
- Represents a product in the cart
- Identified by `productId` + `sku` (composite key)
- Contains pricing snapshot

#### `Quote`
- Pricing snapshot (eventually consistent)
- Contains: subtotal, tax, shipping, discount, total
- Includes applied promotions
- Has `calculatedAt` timestamp

#### `AppliedPromotion`
- Discount applied to cart
- Supports percentage or fixed amount
- Can be removed/replaced

#### `ShippingEstimationInput`
- Inputs for shipping calculation
- Country, region, postal code

## Data Flow

### Request Flow
```
1. Client → HTTP Request
2. Express Router → Parse request
3. Route Handler → Extract params/body
4. CartService → Execute business logic
5. CartService → Update in-memory store
6. CartService → Return updated Cart
7. Route Handler → Format response
8. Express → Send HTTP response
9. Client ← JSON response
```

### Quote Calculation Flow
```
1. Any cart modification triggers:
   - addItem()
   - updateItemQuantity()
   - removeItem()
   - applyPromotion()
   - updateShippingEstimation()

2. calculateQuote() is called with:
   - Current items
   - Applied promotions
   - Shipping estimation

3. Calculation steps:
   a. Calculate subtotal (sum of item prices × quantities)
   b. Calculate discount (from promotions)
   c. Calculate shipping (based on location/subtotal)
   d. Calculate tax (10% of taxable amount)
   e. Calculate total (subtotal - discount + shipping + tax)

4. Quote object created with timestamp
5. Cart updated with new quote
```

## Key Design Patterns

### 1. **Layered Architecture**
- Clear separation: API → Service → Data
- Each layer has single responsibility
- Easy to test and maintain

### 2. **Service Pattern**
- Business logic encapsulated in `CartService`
- Stateless service (uses shared in-memory store)
- Reusable across different API endpoints

### 3. **Repository Pattern** (Implicit)
- In-memory `Map` acts as repository
- Could be swapped for Redis/database
- Service doesn't know storage implementation

### 4. **Snapshot Pattern** (Quote)
- Quote is a snapshot of pricing at a point in time
- Can be recalculated (eventually consistent)
- Useful for checkout validation

### 5. **Aggregate Root Pattern**
- `Cart` is the aggregate root
- Owns all related entities (items, quote, promotions)
- Operations go through Cart

## Storage Architecture

### Current: In-Memory (Map)
```typescript
const carts: Map<string, Cart> = new Map();
```

**Characteristics**:
- Fast (O(1) lookup)
- No persistence (lost on restart)
- Single instance only
- Good for development/testing

### Production Options

#### Option 1: Redis
```typescript
// Pros: Fast, distributed, TTL support
// Cons: Additional infrastructure
```

#### Option 2: Database (PostgreSQL/MongoDB)
```typescript
// Pros: Persistent, ACID transactions
// Cons: Slower, more complex
```

#### Option 3: Hybrid
```typescript
// Redis for active carts (hot data)
// Database for saved carts (cold data)
```

## Quote Calculation Strategy

### Eventually Consistent Pricing

The quote is **eventually consistent** because:
1. Prices may change in product catalog
2. Inventory may become unavailable
3. Promotions may expire
4. Shipping rates may update

### Repricing Flow
```
User browses → Cart has quote snapshot
User adds items → Quote recalculated
User applies promo → Quote recalculated
User goes to checkout → repriceCart() called
  → Validates current prices
  → Validates inventory
  → Recalculates with latest rates
  → Returns updated quote
```

### Calculation Formula
```
subtotal = Σ(item.unitPrice × item.quantity)

discount = Σ(promotion.discount)
  - percentage: (subtotal × discountAmount) / 100
  - fixed: min(discountAmount, subtotal)

taxableAmount = subtotal - discount
tax = taxableAmount × 0.1

shipping = calculateShipping(country, subtotal)
  - US: $5.99 if subtotal < $50, else $0
  - International: $15.99 if subtotal < $100, else $9.99

total = subtotal - discount + shipping + tax
```

## API Design Principles

### RESTful Conventions
- **Resources**: `/api/carts`, `/api/carts/:id/items`
- **Methods**: GET (read), POST (create), PUT (update), DELETE (remove)
- **Status Codes**: 200 (OK), 201 (Created), 404 (Not Found), 500 (Error)

### Nested Resources
```
/api/carts/:cartId/items          → Cart items
/api/carts/:cartId/promotions     → Cart promotions
/api/carts/:cartId/shipping       → Shipping estimation
```

### Idempotency
- GET, PUT, DELETE are idempotent
- POST operations may create duplicates (by design)

## Error Handling Strategy

### Three-Tier Error Handling

1. **Route Level**: HTTP errors (404, 400, 500)
2. **Service Level**: Returns `null` for not found
3. **Calculation Level**: Handles edge cases (empty cart, zero discount)

### Error Response Format
```json
{
  "error": "Cart not found"
}
```

## Scalability Considerations

### Current Limitations
- Single instance (in-memory storage)
- No horizontal scaling
- No persistence

### Production Enhancements

1. **Distributed Storage**
   - Redis cluster for cart storage
   - Shared state across instances

2. **Caching Strategy**
   - Cache frequently accessed carts
   - TTL for cart expiration

3. **Load Balancing**
   - Multiple service instances
   - Stateless service design supports this

4. **Event-Driven Updates**
   - Publish cart events (item added, quote changed)
   - Other services can react (inventory, analytics)

5. **Database Sharding**
   - Partition carts by userId or cartId
   - Distribute load across shards

## Security Considerations

### Current State
- No authentication/authorization
- No input sanitization
- CORS enabled for all origins

### Production Requirements
- JWT authentication
- User authorization (users can only access their carts)
- Input validation middleware
- Rate limiting
- CORS whitelist
- SQL injection prevention (if using SQL)

## Testing Strategy

### Unit Tests (Recommended)
- Test `CartService` methods in isolation
- Mock storage layer
- Test quote calculations

### Integration Tests (Recommended)
- Test API endpoints
- Test full request/response cycle
- Test error scenarios

### Current Testing
- Manual API testing (curl)
- Frontend UI testing

## Future Enhancements

1. **Event Sourcing**: Track all cart changes as events
2. **CQRS**: Separate read/write models
3. **Microservices**: Split into cart, pricing, promotion services
4. **Message Queue**: Async processing for heavy operations
5. **Analytics**: Track cart abandonment, conversion rates

## Summary

This architecture follows **clean architecture principles** with:
- ✅ Clear layer separation
- ✅ Single responsibility per component
- ✅ Business logic in service layer
- ✅ Type-safe domain models
- ✅ RESTful API design
- ✅ Eventually consistent pricing
- ✅ Extensible storage layer

The design is **production-ready** with the addition of:
- Persistent storage (Redis/Database)
- Authentication/Authorization
- Input validation
- Comprehensive testing
- Monitoring and logging
