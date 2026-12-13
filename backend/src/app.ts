import express from 'express';
import apiRoutes from './routes';
import { env } from './config/env';
import { sessionMiddleware } from './config/session';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

const app = express();

if (env.nodeEnv === 'production') {
  app.set('trust proxy', 1);
}

app.use(express.json());
app.use(sessionMiddleware);
app.use('/api', apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
