import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { adminRouter } from './routes/admin';
import { authRouter } from './routes/auth';
import { menuRouter } from './routes/menu';
import { ordersRouter } from './routes/orders';
import { profileRouter } from './routes/profile';
import { errorHandler } from './utils/http';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);
app.use('/api/menu', menuRouter);
app.use('/api/profile', profileRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin', adminRouter);
app.use(errorHandler);

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`FoodHub API running on http://localhost:${port}`));