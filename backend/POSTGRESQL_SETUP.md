# PostgreSQL Integration - Setup Guide

## ✅ Changes Applied

All PostgreSQL integration code has been successfully applied:

1. ✅ **Dependencies added**: `pg`, `dotenv`, `@types/pg`, `ts-node`
2. ✅ **Database connection module**: `src/db/connection.ts`
3. ✅ **Migration script**: `src/db/migrate.ts`
4. ✅ **Repository layer**: `src/repositories/cartRepository.ts`
5. ✅ **Service updated**: `CartService` now uses repository (all methods async)
6. ✅ **Routes updated**: All route handlers are async
7. ✅ **Environment file**: `.env` created with default values
8. ✅ **TypeScript compilation**: All code compiles successfully

## 📋 Next Steps

### 1. Install PostgreSQL

**macOS:**
```bash
brew install postgresql
brew services start postgresql
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
Download and install from: https://www.postgresql.org/download/windows/

### 2. Create Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE cartdb;

# Exit psql
\q
```

Or using command line:
```bash
createdb -U postgres cartdb
```

### 3. Update .env File (if needed)

The `.env` file has been created with default values:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cartdb
DB_USER=postgres
DB_PASSWORD=postgres
PORT=3000
```

**Update these values if your PostgreSQL setup differs:**
- If your PostgreSQL user is different, update `DB_USER`
- If your PostgreSQL password is different, update `DB_PASSWORD`
- If your database name is different, update `DB_NAME`

### 4. Run Database Migrations

```bash
cd backend
npm run migrate
```

This will create all necessary tables:
- `carts`
- `cart_items`
- `applied_promotions`
- `quotes`
- `shipping_estimations`

### 5. Start the Server

```bash
npm run dev
```

The server will connect to PostgreSQL and you'll see:
```
Connected to PostgreSQL database
Cart microservice running on http://localhost:3000
```

## 🧪 Testing

Once PostgreSQL is set up and migrations are run, test the API:

```bash
# Create a cart
curl -X POST http://localhost:3000/api/carts \
  -H "Content-Type: application/json" \
  -d '{"userId": "test-user"}'

# The cart will now be persisted in PostgreSQL!
```

## 🔍 Verify Database

You can verify data is being stored:

```bash
psql -U postgres -d cartdb

# Check carts
SELECT * FROM carts;

# Check items
SELECT * FROM cart_items;

# Exit
\q
```

## 📊 Database Schema

The migration creates the following structure:

- **carts**: Main cart table with metadata
- **cart_items**: Individual items in carts (with unique constraint on cart_id + product_id + sku)
- **applied_promotions**: Promotions applied to carts
- **quotes**: Pricing snapshots (one per cart)
- **shipping_estimations**: Shipping information (one per cart)

All tables have proper foreign key relationships and indexes for performance.

## 🚨 Troubleshooting

### Connection Error
If you see connection errors:
1. Verify PostgreSQL is running: `brew services list` (macOS) or `sudo systemctl status postgresql` (Linux)
2. Check `.env` file has correct credentials
3. Verify database exists: `psql -U postgres -l`

### Migration Errors
If migrations fail:
1. Make sure database exists
2. Check PostgreSQL user has CREATE privileges
3. Verify connection settings in `.env`

### Port Already in Use
If port 3000 is in use, change `PORT` in `.env` file.

## ✨ Benefits

Now your cart microservice has:
- ✅ **Persistent storage** - Data survives server restarts
- ✅ **ACID transactions** - Reliable data operations
- ✅ **Scalability** - Can handle multiple instances
- ✅ **Data integrity** - Foreign keys and constraints
- ✅ **Query capabilities** - Can run complex queries if needed
