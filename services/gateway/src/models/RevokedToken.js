import mongoose from "mongoose";

// One document per token the user signed out: only its id (jti) and when it would expire anyway.
const RevokedTokenSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { collection: "revokedtokens", versionKey: false },
);

// TTL index: MongoDB deletes the document by itself at the time in expiresAt.
RevokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RevokedToken = mongoose.model("RevokedToken", RevokedTokenSchema);
