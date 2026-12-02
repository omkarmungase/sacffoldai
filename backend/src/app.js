import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later.' },
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      message: 'ScaffoldAI (Interview-IQ) API is running',
      data: {
        environment: env.nodeEnv,
        aiProviders: {
          openaiConfigured: Boolean(env.openAiApiKey),
          mistralConfigured: Boolean(env.mistralApiKey),
          demoFallbackEnabled: env.aiDemoFallback,
        },
      },
    });
  });

  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/interviews', interviewRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
