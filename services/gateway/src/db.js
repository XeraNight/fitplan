import mongoose from "mongoose";

// The gateway needs the database only for the list of signed-out tokens. The first request that
// needs it opens the connection, the next ones reuse it; after a failure the next one tries again.
let connecting;

export async function connectDb(uri) {
  mongoose.set("strictQuery", true);
  connecting ??= mongoose.connect(uri, { autoIndex: true, serverSelectionTimeoutMS: 10000 });
  try {
    await connecting;
  } catch (err) {
    connecting = undefined;
    throw err;
  }
}

export async function disconnectDb() {
  connecting = undefined;
  await mongoose.disconnect();
}
