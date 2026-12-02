import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
export const serverRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
dotenv.config({ path: path.join(serverRoot, ".env") });
export function config() {
  const production = process.env.NODE_ENV === "production";
  const secret = process.env.JWT_ACCESS_SECRET;
  if (
    !secret ||
    secret.trim().length < 32 ||
    new Set(secret).size < 8 ||
    /^(replace|generate|change|secret|changeme|default|admin|password|example|placeholder|your-)/i.test(secret.trim())
  )
    throw new Error(
      "JWT_ACCESS_SECRET must contain a generated secret of at least 32 characters. Copy server/.env.example to server/.env and generate a secret.",
    );
  const rawOrigins = process.env.CLIENT_ORIGIN?.trim();
  if (production && !rawOrigins)
    throw new Error("CLIENT_ORIGIN must be configured in production.");
  const clientOrigins = (
    rawOrigins ||
    "http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:5001,http://localhost:5001,http://127.0.0.1:5000,http://localhost:5000"
  )
    .split(",")
    .map((value) => value.trim().replace(/\/$/, ""))
    .filter(Boolean);
  if (!clientOrigins.length)
    throw new Error("CLIENT_ORIGIN must contain at least one valid origin.");
  const origin = clientOrigins[0];
  const mongo = (process.env.MONGODB_URI || "").trim().replace(/^["']|["']$/g, "");
  if (
    !mongo ||
    !/^mongodb(?:\+srv)?:\/\//i.test(mongo) ||
    /<database-user>|<url-encoded-password>|<cluster-host>/i.test(mongo)
  )
    throw new Error("MONGODB_URI is missing or invalid. Set the Atlas connection string in server/.env.");
  const encryptionKey = (process.env.FIELD_ENCRYPTION_KEY || "").trim().replace(/^["']|["']$/g, "");
  if (!encryptionKey || !/^(?:[a-f0-9]{64}|[A-Za-z0-9_-]{43}=?)$/i.test(encryptionKey))
    throw new Error("FIELD_ENCRYPTION_KEY must be a 32-byte hex or base64url key. Generate with: node -e \"console.log(require('crypto').randomBytes(32).toString('hex'))\"");
  return {
    secret,
    origin,
    clientOrigins,
    production,
    port: Number(process.env.PORT || 5001),
    mongo,
    dbName: (process.env.MONGODB_DATABASE || "agni_rural_welfare").trim(),
    encryptionKey,
    rateLimitMax: !production && process.env.RATE_LIMIT_MAX ? Number(process.env.RATE_LIMIT_MAX) : 300,
  };
}
