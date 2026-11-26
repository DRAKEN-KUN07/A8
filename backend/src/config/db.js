import mongoose from 'mongoose';

let memoryServer = null;

/**
 * Connects Mongoose to the configured MongoDB URI or an optional in-memory MongoDB instance.
 * @param {string} [uriOverride]
 * @returns {Promise<typeof mongoose>}
 */
export async function connectDB(uriOverride) {
  let uri = uriOverride;

  if (!uri && process.env.USE_IN_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('[DB] Started ephemeral in-memory MongoDB instance');
  }

  if (!uri) {
    uri = process.env.MONGODB_URI;
  }

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not defined. Set MONGODB_URI in backend/.env or run with USE_IN_MEMORY_DB=true.'
    );
  }

  mongoose.set('strictQuery', true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  if (process.env.NODE_ENV !== 'test') {
    console.log(`[DB] Connected to MongoDB (${mongoose.connection.name || 'default'})`);
  }

  return mongoose;
}

/**
 * Cleanly closes Mongoose and stops any in-memory MongoDB instance.
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
