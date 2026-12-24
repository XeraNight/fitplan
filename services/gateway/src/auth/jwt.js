import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { unauthorized } from "@fitplan/shared";

// The only place that uses JWT_SECRET. Our own token, valid 7 days or until the user signs out.
export function signToken(user, secret) {
  const { id, name, email, picture } = user;
  return jwt.sign({ name, email, picture }, secret, {
    subject: id,
    jwtid: randomUUID(), // every token has its own id, so sign-out can end exactly this one
    algorithm: "HS256",
    expiresIn: "7d",
  });
}

// Returns who the user is and which token it was: { user, token: { id, expiresAt } }.
export function verifyToken(token, secret) {
  let claims;
  try {
    claims = jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw unauthorized("TOKEN_EXPIRED", "Sign-in expired, please sign in again");
    }
    throw invalid();
  }
  const { sub, name, email, picture, jti, exp } = claims;
  if (!jti) throw invalid(); // issued before tokens had an id, it could not be signed out
  return {
    user: { id: sub, name, email, picture },
    token: { id: jti, expiresAt: new Date(exp * 1000) },
  };
}

const invalid = () => unauthorized("TOKEN_INVALID", "Invalid sign-in token");
