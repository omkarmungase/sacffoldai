import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

export async function connectDB(customUri) {
  let uri = customUri || env.mongoUri;

  if (env.useInMemoryDb && !customUri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('Connected to in-memory MongoDB for local development');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
