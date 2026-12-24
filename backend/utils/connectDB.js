import mongoose from "mongoose"

const OPTIONS = {
    bufferCommands: false,
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: 5,
    maxIdleTimeMS: 10000,
}

// Kept on globalThis so a warm instance reuses one connection
const cache = (globalThis.mongooseCache ??= { conn: null, promise: null })

const openConnection = async () => {
    // A client that lost its server still holds a pool, so close it before opening another
    await mongoose.disconnect()
    await mongoose.connect(process.env.MONGO_URI, OPTIONS)
    console.log("Database Connect Successfully")
    return mongoose.connection
}

const connectDB = async () => {
    if (cache.conn?.readyState === 1) return cache.conn

    // Parallel requests share this promise. Once it settles it is cleared,
    // so after a failure or a disconnect the next request connects again.
    cache.promise ??= openConnection().finally(() => {
        cache.promise = null
    })
    cache.conn = await cache.promise
    return cache.conn
}

export default connectDB
