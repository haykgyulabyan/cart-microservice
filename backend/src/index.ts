import express from 'express';
import cors from 'cors';
import cartRoutes from './routes/cartRoutes';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/carts', cartRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'cart-microservice' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Cart microservice running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`API base: http://localhost:${PORT}/api/carts`);
});
