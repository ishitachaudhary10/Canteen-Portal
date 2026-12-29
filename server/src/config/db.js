import mongoose from 'mongoose';

export async function connectDB(uri) {
  // Strict query prevents unexpected filter keys from passing through silently.
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}
