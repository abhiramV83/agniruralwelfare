import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { config } from "../src/config.js";
import { createApp } from "../src/app.js";

test("config fails loudly when JWT_ACCESS_SECRET is missing", () => {
  const oldSecret = process.env.JWT_ACCESS_SECRET;
  delete process.env.JWT_ACCESS_SECRET;
  try {
    assert.throws(() => config(), /JWT_ACCESS_SECRET/);
  } finally {
    process.env.JWT_ACCESS_SECRET = oldSecret;
  }
});

test("config fails loudly when JWT_ACCESS_SECRET is weak, default, or too short", () => {
  const oldSecret = process.env.JWT_ACCESS_SECRET;
  for (const weak of [
    "secret",
    "changeme",
    "short",
    "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "default123456789012345678901234567890",
    "replace-with-a-random-secret-of-at-least-32-characters",
    "your-super-secret-jwt-key-at-least-32-chars",
  ]) {
    process.env.JWT_ACCESS_SECRET = weak;
    try {
      assert.throws(() => config(), /JWT_ACCESS_SECRET/);
    } finally {
      process.env.JWT_ACCESS_SECRET = oldSecret;
    }
  }
});

test("config fails loudly when MONGODB_URI is missing, invalid, or placeholder", () => {
  const oldUri = process.env.MONGODB_URI;
  for (const badUri of [
    undefined,
    "http://not-mongo",
    "mongodb+srv://<database-user>:<url-encoded-password>@<cluster-host>/agni_rural_welfare",
  ]) {
    if (badUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = badUri;
    try {
      assert.throws(() => config(), /MONGODB_URI/);
    } finally {
      process.env.MONGODB_URI = oldUri;
    }
  }
});

test("config fails loudly when FIELD_ENCRYPTION_KEY is missing or invalid", () => {
  const oldKey = process.env.FIELD_ENCRYPTION_KEY;
  process.env.FIELD_ENCRYPTION_KEY = "weak-short-key";
  try {
    assert.throws(() => config(), /FIELD_ENCRYPTION_KEY/);
  } finally {
    process.env.FIELD_ENCRYPTION_KEY = oldKey;
  }
});

test("config fails loudly when NODE_ENV=production and CLIENT_ORIGIN is missing", () => {
  const oldEnv = process.env.NODE_ENV;
  const oldOrigin = process.env.CLIENT_ORIGIN;
  process.env.NODE_ENV = "production";
  delete process.env.CLIENT_ORIGIN;
  try {
    assert.throws(() => config(), /CLIENT_ORIGIN/);
  } finally {
    process.env.NODE_ENV = oldEnv;
    if (oldOrigin === undefined) delete process.env.CLIENT_ORIGIN;
    else process.env.CLIENT_ORIGIN = oldOrigin;
  }
});

test("production app rejects localhost and null origins", async () => {
  const app = createApp({
    secret: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
    origin: "https://agnirural.example.org",
    clientOrigins: ["https://agnirural.example.org"],
    production: true,
    test: true,
  });
  const resLocal = await request(app)
    .post("/api/auth/login")
    .set("Origin", "http://localhost:5173")
    .send({});
  assert.equal(resLocal.status, 403);

  const resNull = await request(app)
    .post("/api/auth/login")
    .set("Origin", "null")
    .send({});
  assert.equal(resNull.status, 403);
});

