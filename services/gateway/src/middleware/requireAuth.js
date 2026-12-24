import { unauthorized } from "@fitplan/shared";
import { verifyToken } from "../auth/jwt.js";
import { isRevoked } from "../auth/revokedTokens.js";

// Everything after this middleware needs a valid JWT that was not signed out. Sets
// req.user = { id, name, email, picture } and req.token = { id, expiresAt }.
export function requireAuth(config) {
  return async (req, res, next) => {
    const [scheme, bearer] = (req.get("authorization") ?? "").split(" ");
    if (scheme !== "Bearer" || !bearer) throw unauthorized("AUTH_REQUIRED", "Please sign in");

    const { user, token } = verifyToken(bearer, config.jwtSecret);
    if (await isRevoked(config.mongoUri, token.id)) {
      throw unauthorized("TOKEN_REVOKED", "Signed out, please sign in again");
    }
    req.user = user;
    req.token = token;
    next();
  };
}
