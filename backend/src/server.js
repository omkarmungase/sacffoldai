import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    await connectDB();
    console.log('MongoDB connected successfully');

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`ScaffoldAI backend listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error('Failed to start ScaffoldAI server:', error);
    process.exit(1);
  }
}

startServer();
