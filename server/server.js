import crypto from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";
import { MongoClient } from "mongodb";

const serverDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(serverDir, ".env") });

const port = Number(process.env.PORT || 5000);
const adminPassword = process.env.ADMIN_PASSWORD;
const mongoUri = process.env.MONGODB_URI;
const clientOrigin = process.env.CLIENT_URL
  ? new URL(process.env.CLIENT_URL).origin
  : null;

if (!adminPassword || !mongoUri) {
  throw new Error("Set ADMIN_PASSWORD and MONGODB_URI in server/.env.");
}

const app = express();
const mongo = new MongoClient(mongoUri);
const sessions = new Map();
const requestTypes = [
  "Fan meet & greet",
  "Private or group session",
  "Event or brand appearance",
];
const sessionLifetime = 8 * 60 * 60 * 1000;
const root = path.resolve(serverDir, "..");

app.disable("x-powered-by");
app.use((req, res, next) => {
  const origin = req.get("Origin");
  if (origin && clientOrigin && origin !== clientOrigin) {
    return res.status(403).json({ error: "Origin not allowed." });
  }
  if (origin && clientOrigin) {
    res.setHeader("Access-Control-Allow-Origin", clientOrigin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Vary", "Origin");
    if (req.method === "OPTIONS") return res.sendStatus(204);
  }
  next();
});
app.use(express.json({ limit: "20kb" }));

function sessionFromRequest(req) {
  const cookie = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("admin_session="));
  const token = cookie?.slice("admin_session=".length);
  const expiresAt = token && sessions.get(token);
  if (!expiresAt || expiresAt <= Date.now()) {
    if (token) sessions.delete(token);
    return null;
  }
  return token;
}

function requireAdmin(req, res, next) {
  if (!sessionFromRequest(req)) {
    return res.status(401).json({ error: "Admin sign-in required." });
  }
  next();
}

function validText(value, maxLength) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength
  );
}

app.post("/api/requests", async (req, res, next) => {
  const { name, email, city, type, message } = req.body ?? {};
  if (
    !validText(name, 120) ||
    !validText(email, 254) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    !validText(city, 120) ||
    !requestTypes.includes(type) ||
    !validText(message, 5000)
  ) {
    return res
      .status(400)
      .json({
        error:
          "Please provide a valid name, email, city, request type, and message.",
      });
  }

  try {
    const request = {
      name: name.trim(),
      email: email.trim(),
      city: city.trim(),
      type,
      message: message.trim(),
      createdAt: new Date(),
    };
    const result = await req.app.locals.requests.insertOne(request);
    res.status(201).json({ id: result.insertedId.toString() });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/login", (req, res) => {
  const submittedPassword =
    typeof req.body?.password === "string" ? req.body.password : "";
  const expectedHash = crypto
    .createHash("sha256")
    .update(adminPassword)
    .digest();
  const submittedHash = crypto
    .createHash("sha256")
    .update(submittedPassword)
    .digest();
  if (!crypto.timingSafeEqual(expectedHash, submittedHash)) {
    return res.status(401).json({ error: "Incorrect admin password." });
  }

  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, Date.now() + sessionLifetime);
  const production = process.env.NODE_ENV === "production";
  const secure = production ? "; Secure" : "";
  const sameSite = production && clientOrigin ? "None" : "Strict";
  res.setHeader(
    "Set-Cookie",
    `admin_session=${token}; HttpOnly; SameSite=${sameSite}; Path=/; Max-Age=28800${secure}`,
  );
  res.json({ ok: true });
});

app.post("/api/admin/logout", requireAdmin, (req, res) => {
  const token = sessionFromRequest(req);
  sessions.delete(token);
  const production = process.env.NODE_ENV === "production";
  const secure = production ? "; Secure" : "";
  const sameSite = production && clientOrigin ? "None" : "Strict";
  res.setHeader(
    "Set-Cookie",
    `admin_session=; HttpOnly; SameSite=${sameSite}; Path=/; Max-Age=0${secure}`,
  );
  res.json({ ok: true });
});

app.get("/api/admin/requests", requireAdmin, async (req, res, next) => {
  try {
    const requests = await req.app.locals.requests
      .find(
        {},
        {
          projection: {
            name: 1,
            email: 1,
            city: 1,
            type: 1,
            message: 1,
            createdAt: 1,
          },
        },
      )
      .sort({ createdAt: -1 })
      .limit(500)
      .toArray();
    res.json({
      requests: requests.map(({ _id, ...request }) => ({
        id: _id.toString(),
        ...request,
      })),
    });
  } catch (error) {
    next(error);
  }
});

if (process.env.NODE_ENV === "production") {
  const clientDist = path.join(root, "client", "dist");
  const clientIndex = path.join(clientDist, "index.html");
  if (existsSync(clientIndex)) {
    app.use(express.static(clientDist));
    app.get("/{*path}", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      res.sendFile(clientIndex);
    });
  }
}

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  const status =
    Number.isInteger(error.status) && error.status >= 400 && error.status < 500
      ? error.status
      : 500;
  res.status(status).json({
    error:
      status < 500
        ? "The submitted request could not be processed."
        : "An unexpected server error occurred.",
  });
});

try {
  await mongo.connect();
  app.locals.requests = mongo.db().collection("contact_requests");
  app.listen(port, () =>
    console.log(`Server listening on http://localhost:${port}`),
  );
} catch (error) {
  console.error("Could not connect to MongoDB:", error);
  process.exitCode = 1;
}
