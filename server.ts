import dotenv from "dotenv";
dotenv.config({ override: true });
import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";
import { z } from "zod";
import { INITIAL_PRODUCTS } from "./src/data/products";

const app = express();
const PORT = 3000;

// Security: Disable express fingerprint header
app.disable("x-powered-by");

// Security: Only trust the hop(s) added by our own reverse proxy so that a client
// cannot spoof X-Forwarded-For and bypass the IP based rate limiters.
// Set TRUST_PROXY_HOPS=0 when the process is exposed directly, without any proxy.
const TRUST_PROXY_HOPS = Number.isFinite(Number(process.env.TRUST_PROXY_HOPS))
  ? Number(process.env.TRUST_PROXY_HOPS)
  : 1;
app.set("trust proxy", TRUST_PROXY_HOPS);

const IS_PRODUCTION = process.env.NODE_ENV === "production";

// Security: Global Security Headers Middleware with HSTS, CSP, COOP, CORP
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  res.setHeader("X-Permitted-Cross-Domain-Policies", "none");

  // Vite's dev server needs inline/eval scripts; the production bundle does not,
  // so the strict policy is only relaxed outside production.
  const scriptSrc = IS_PRODUCTION
    ? "script-src 'self' https://sdk.mercadopago.com https://*.mercadopago.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://sdk.mercadopago.com https://*.mercadopago.com";

  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      scriptSrc,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https:",
      "connect-src 'self' https://api.mercadopago.com https://*.mercadopago.com https://viacep.com.br",
      "frame-src https://*.mercadopago.com",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'"
    ].join("; ")
  );

  // Only API answers carry private data; static assets keep their normal caching.
  if (req.path.startsWith("/api/")) {
    res.setHeader("Cache-Control", "no-store");
  }
  next();
});

// Security: block any attempt to download the local data stores. In development
// the Vite middleware serves the project directory, so this guard runs before it.
const BLOCKED_PATH_PATTERN = /(^\/\.data(\/|$))|(^\/\.env)|(\/(users|orders|products)\.json$)/i;
app.use((req, res, next) => {
  if (BLOCKED_PATH_PATTERN.test(decodeURIComponent(req.path))) {
    console.warn(`[SECURITY AUDIT] Tentativa de acesso a arquivo interno bloqueada: ${req.path}`);
    return res.status(404).send("Not found");
  }
  next();
});

// Security: Request payload limit to prevent DoS
app.use(express.json({ limit: "500kb" }));

// Security: In-Memory Rate Limiting Engine with periodic memory garbage collection and suspicious attempt logging
interface RateLimitEntry {
  count: number;
  resetTime: number;
  blockedUntil?: number;
}
const rateLimitMap = new Map<string, RateLimitEntry>();

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitMap.entries()) {
    if (now > entry.resetTime && (!entry.blockedUntil || now > entry.blockedUntil)) {
      rateLimitMap.delete(key);
    }
  }
}, 10 * 60 * 1000);

function createRateLimiter(options: {
  windowMs: number;
  maxAttempts: number;
  blockDurationMs?: number;
  message?: string;
}) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    // req.ip is resolved through the "trust proxy" setting above, so a forged
    // X-Forwarded-For header cannot be used to reset the counter.
    const rawIp = req.ip || req.socket.remoteAddress || "unknown_ip";
    const key = `${req.path}:${rawIp}`;
    const now = Date.now();

    let entry = rateLimitMap.get(key);

    if (entry) {
      if (entry.blockedUntil && now < entry.blockedUntil) {
        const retryAfterSec = Math.ceil((entry.blockedUntil - now) / 1000);
        console.warn(`[SECURITY AUDIT] Blocked request attempt from IP ${rawIp} on route ${req.path}. User-Agent: ${req.headers["user-agent"] || "unknown"}. Retry-After: ${retryAfterSec}s.`);
        res.setHeader("Retry-After", retryAfterSec);
        return res.status(429).json({
          error: options.message || `Muitas tentativas. Bloqueio temporário de segurança. Tente novamente em ${retryAfterSec}s.`,
          retryAfter: retryAfterSec
        });
      }

      if (now > entry.resetTime) {
        entry = { count: 1, resetTime: now + options.windowMs };
        rateLimitMap.set(key, entry);
      } else {
        entry.count += 1;
        if (entry.count > options.maxAttempts) {
          if (options.blockDurationMs) {
            entry.blockedUntil = now + options.blockDurationMs;
          }
          const retryAfterSec = Math.ceil(((entry.blockedUntil || entry.resetTime) - now) / 1000);
          console.warn(`[SECURITY AUDIT] SUSPICIOUS BRUTE FORCE / ABUSE DETECTED from IP ${rawIp} on route ${req.path}. User-Agent: ${req.headers["user-agent"] || "unknown"}. Blocked for ${retryAfterSec}s.`);
          res.setHeader("Retry-After", retryAfterSec);
          return res.status(429).json({
            error: options.message || `Muitas tentativas consecutivas detectadas. Bloqueio de segurança temporário de ${retryAfterSec}s.`,
            retryAfter: retryAfterSec
          });
        }
      }
    } else {
      rateLimitMap.set(key, { count: 1, resetTime: now + options.windowMs });
    }

    next();
  };
}

// Zod Validation Schemas for Form Endpoints
const loginZodSchema = z.object({
  email: z.string().email("E-mail inválido").max(255),
  password: z.string().min(1, "Senha obrigatória").max(100)
});

const registerZodSchema = z.object({
  firstName: z.string().min(1, "Nome obrigatório").max(50),
  lastName: z.string().max(50).optional(),
  email: z.string().email("E-mail inválido").max(255),
  phone: z.string().min(10, "Telefone inválido").max(30),
  cpf: z.string().optional(),
  password: z.string().min(6, "Senha com mínimo de 6 caracteres").max(100)
});

const forgotPasswordZodSchema = z.object({
  email: z.string().email("E-mail inválido").max(255)
});

const verifyResetCodeZodSchema = z.object({
  email: z.string().email("E-mail inválido").max(255),
  code: z.string().min(4).max(10)
});

const resetPasswordZodSchema = z.object({
  email: z.string().email("E-mail inválido").max(255),
  code: z.string().min(4).max(10),
  password: z.string().min(6, "Mínimo 6 caracteres").max(100)
});

// Escapes user supplied values before they are interpolated into HTML e-mails.
function escapeHtml(value: any): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Input sanitizer helper for server
function sanitizeInput(str: any): string {
  if (typeof str !== "string") return "";
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

// Password hashing: scrypt (memory-hard) with a random per-user salt and a
// server side pepper. SHA-256 is only kept to recognise and upgrade hashes
// created by earlier versions.
const SERVER_PEPPER = process.env.PASSWORD_PEPPER || "petzora_sec_pepper_v2_2026";
const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };

function hashPassword(password: string, salt?: string): string {
  const saltHex = salt || crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(`${password || ""}::${SERVER_PEPPER}`, saltHex, SCRYPT_KEYLEN, {
    N: SCRYPT_PARAMS.N,
    r: SCRYPT_PARAMS.r,
    p: SCRYPT_PARAMS.p,
    maxmem: 64 * 1024 * 1024
  });
  return `scrypt$${SCRYPT_PARAMS.N}$${SCRYPT_PARAMS.r}$${SCRYPT_PARAMS.p}$${saltHex}$${derived.toString("hex")}`;
}

// Legacy formats: sha256 of "password::salt::pepper" (v2) and bare sha256 (v1).
function legacySaltedHash(password: string, salt: string): string {
  return crypto.createHash("sha256").update(`${password || ""}::${salt}::${SERVER_PEPPER}`).digest("hex");
}

function legacyHashPassword(password: string): string {
  return crypto.createHash("sha256").update(password || "").digest("hex");
}

// Verifies a password against any supported hash format.
// Returns whether it matched and whether the stored hash should be upgraded.
function verifyPassword(password: string, stored: string, userId: string): { valid: boolean; needsUpgrade: boolean } {
  if (!stored) return { valid: false, needsUpgrade: false };

  if (stored.startsWith("scrypt$")) {
    const [, nStr, rStr, pStr, saltHex, hashHex] = stored.split("$");
    try {
      const derived = crypto.scryptSync(`${password || ""}::${SERVER_PEPPER}`, saltHex, SCRYPT_KEYLEN, {
        N: Number(nStr),
        r: Number(rStr),
        p: Number(pStr),
        maxmem: 64 * 1024 * 1024
      });
      return { valid: safeCompare(hashHex, derived.toString("hex")), needsUpgrade: false };
    } catch {
      return { valid: false, needsUpgrade: false };
    }
  }

  if (safeCompare(stored, legacySaltedHash(password, userId)) || safeCompare(stored, legacyHashPassword(password))) {
    return { valid: true, needsUpgrade: true };
  }

  return { valid: false, needsUpgrade: false };
}

function safeCompare(a: string, b: string): boolean {
  if (!a || !b) return false;
  try {
    const bufA = Buffer.from(a, "utf-8");
    const bufB = Buffer.from(b, "utf-8");
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Session handling: signed, httpOnly cookie.
// The previous "user_email" cookie was written by the browser and therefore
// forgeable by anyone. Identity is now carried by an HMAC signed token that the
// client cannot mint or tamper with.
// ---------------------------------------------------------------------------
const SESSION_COOKIE = "petzora_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ADMIN_EMAIL = "lucasbergaminipedrovalinhos@gmail.com";

const SESSION_SECRET = (() => {
  const configured = process.env.SESSION_SECRET;
  if (configured && configured.length >= 32) return configured;
  if (IS_PRODUCTION) {
    // Refuse to run in production with an ephemeral secret: sessions would be
    // silently invalidated on every restart and across instances.
    throw new Error(
      "SESSION_SECRET ausente ou muito curta. Defina SESSION_SECRET (>= 32 caracteres) nas variáveis de ambiente."
    );
  }
  console.warn("⚠️ SESSION_SECRET não configurada. Gerando uma chave temporária para desenvolvimento (sessões caem a cada restart).");
  return crypto.randomBytes(48).toString("hex");
})();

interface SessionPayload {
  sub: string;
  email: string;
  role: "admin" | "customer";
  exp: number;
}

interface AuthedRequest extends express.Request {
  authUser?: SessionPayload;
}

function signSessionToken(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const signature = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  return `${body}.${signature}`;
}

function verifySessionToken(token: string | null): SessionPayload | null {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
  if (!safeCompare(signature, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf-8")) as SessionPayload;
    if (!payload?.sub || !payload?.email || typeof payload.exp !== "number") return null;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function resolveRole(user: any): "admin" | "customer" {
  return user?.role === "admin" ? "admin" : "customer";
}

function issueSession(res: express.Response, user: any) {
  const payload: SessionPayload = {
    sub: user.id,
    email: String(user.email).toLowerCase().trim(),
    role: resolveRole(user),
    exp: Date.now() + SESSION_TTL_MS
  };
  res.cookie(SESSION_COOKIE, signSessionToken(payload), {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PRODUCTION,
    maxAge: SESSION_TTL_MS,
    path: "/"
  });
}

function clearSession(res: express.Response) {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: "lax", secure: IS_PRODUCTION, path: "/" });
}

// Reads the session cookie and re-checks it against the current user record.
function readSession(req: express.Request): SessionPayload | null {
  const payload = verifySessionToken(getCookie(req.headers.cookie, SESSION_COOKIE));
  if (!payload) return null;

  const user = loadUsersFromServer().find((u) => u.id === payload.sub);
  if (!user) return null;

  // The role always comes from the stored user record, never from the token.
  return { ...payload, email: String(user.email).toLowerCase().trim(), role: resolveRole(user) };
}

function requireAuth(req: AuthedRequest, res: express.Response, next: express.NextFunction) {
  const session = readSession(req);
  if (!session) {
    clearSession(res);
    return res.status(401).json({ error: "Sessão inválida ou expirada. Faça login novamente." });
  }
  req.authUser = session;
  next();
}

function requireAdmin(req: AuthedRequest, res: express.Response, next: express.NextFunction) {
  if (req.authUser?.role !== "admin") {
    console.warn(`[SECURITY AUDIT] Tentativa de acesso administrativo negada para ${req.authUser?.email || "anônimo"} em ${req.path}.`);
    return res.status(403).json({ error: "Acesso restrito ao administrador." });
  }
  next();
}

// Mercado Pago Credentials
const getMPPublicKey = () => {
  const key = process.env.MERCADOPAGO_PUBLIC_KEY;
  return key ? key.replace(/^["']|["']$/g, "") : undefined;
};
const getMPAccessToken = () => {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  return token ? token.replace(/^["']|["']$/g, "") : undefined;
};

// Log credentials safely on load
console.log("----------------------------------------");
console.log("Mercado Pago Credentials Loaded:");
const pubKey = getMPPublicKey();
const tokenVal = getMPAccessToken();
console.log(`- Public Key: ${pubKey ? `${pubKey.substring(0, 12)}...` : "NOT FOUND"}`);
console.log(`- Access Token: ${tokenVal ? `APP_USR-...${tokenVal.substring(tokenVal.length - 12)}` : "NOT FOUND"}`);
console.log("----------------------------------------");

// Bounded in-memory payment bookkeeping. Unbounded sets would grow with every
// payment until the process runs out of memory.
const PAYMENT_MEMORY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const PAYMENT_MEMORY_MAX_ENTRIES = 20000;

function rememberPayment(store: Map<string, number>, id: string) {
  store.set(String(id), Date.now());
  if (store.size > PAYMENT_MEMORY_MAX_ENTRIES) {
    const oldest = [...store.entries()].sort((a, b) => a[1] - b[1]).slice(0, Math.floor(store.size / 4));
    for (const [key] of oldest) store.delete(key);
  }
}

const notifiedPayments = new Map<string, number>();
const approvedPayments = new Map<string, number>();
const sandboxPayments = new Map<string, number>();

setInterval(() => {
  const cutoff = Date.now() - PAYMENT_MEMORY_TTL_MS;
  for (const store of [notifiedPayments, approvedPayments, sandboxPayments]) {
    for (const [key, timestamp] of store.entries()) {
      if (timestamp < cutoff) store.delete(key);
    }
  }
}, 60 * 60 * 1000);

// Password reset codes are also capped so the map cannot be inflated by spam.
const PASSWORD_RESET_MAX_ENTRIES = 5000;
function rememberResetCode(email: string, entry: { code: string; expires: number; attempts: number }) {
  if (passwordResetCodes.size > PASSWORD_RESET_MAX_ENTRIES) {
    const now = Date.now();
    for (const [key, value] of passwordResetCodes.entries()) {
      if (value.expires < now) passwordResetCodes.delete(key);
    }
  }
  passwordResetCodes.set(email, entry);
}

// Data files live in a dedicated directory: they hold password hashes and
// customer PII and must never sit next to the files the dev server exposes.
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), ".data");
try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
} catch (error) {
  console.error("Não foi possível criar o diretório de dados:", error);
}

// One-time migration of stores written by earlier versions in the project root.
for (const legacyName of ["users.json", "orders.json", "products.json"]) {
  const legacyPath = path.join(process.cwd(), legacyName);
  const targetPath = path.join(DATA_DIR, legacyName);
  try {
    if (fs.existsSync(legacyPath) && !fs.existsSync(targetPath)) {
      fs.renameSync(legacyPath, targetPath);
      console.log(`[DADOS] ${legacyName} movido para ${DATA_DIR}`);
    }
  } catch (error) {
    console.error(`Falha ao migrar ${legacyName}:`, error);
  }
}

const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

// Helper to load orders from orders.json
function loadOrdersFromServer(): any[] {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      const data = fs.readFileSync(ORDERS_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Error reading orders.json:", error);
  }
  return [];
}

// Helper to save orders to orders.json
function saveOrdersToServer(orders: any[]) {
  try {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing orders.json:", error);
  }
}

const USERS_FILE = path.join(DATA_DIR, "users.json");

// Helper to load users from users.json
function loadUsersFromServer(): any[] {
  try {
    if (fs.existsSync(USERS_FILE)) {
      const data = fs.readFileSync(USERS_FILE, "utf-8");
      const users = JSON.parse(data);
      let updated = false;
      // An account without a stored hash cannot be logged into: it is flagged so
      // the owner has to go through the password recovery flow. Never fall back
      // to a shared default password.
      users.forEach((u: any) => {
        if (!u.passwordHash && !u.requiresPasswordReset) {
          u.requiresPasswordReset = true;
          updated = true;
        }
      });
      if (updated) {
        saveUsersToServer(users);
      }
      return users;
    }
  } catch (error) {
    console.error("Error reading users.json:", error);
  }
  // First run: seed only the administrator account. The password comes from
  // ADMIN_PASSWORD; when it is absent a random one is generated and printed a
  // single time, so no account is ever created with a guessable password.
  const seededAdminPassword = process.env.ADMIN_PASSWORD || crypto.randomBytes(12).toString("base64url");
  if (!process.env.ADMIN_PASSWORD) {
    console.warn("=======================================================");
    console.warn("[SECURITY] Conta de administrador criada com senha aleatória.");
    console.warn(`[SECURITY] E-mail: ${ADMIN_EMAIL}`);
    console.warn(`[SECURITY] Senha inicial: ${seededAdminPassword}`);
    console.warn("[SECURITY] Anote e troque esta senha no primeiro acesso. Ela não será exibida novamente.");
    console.warn("=======================================================");
  }

  const defaultUsers = [
    {
      id: "user-admin",
      firstName: "Lucas",
      lastName: "Bergamini",
      email: ADMIN_EMAIL,
      phone: "(11) 98888-7777",
      role: "admin",
      passwordHash: hashPassword(seededAdminPassword),
      addresses: [],
      wishlist: [],
      orders: []
    }
  ];
  saveUsersToServer(defaultUsers);
  return defaultUsers;
}

// Helper to save users to users.json
function saveUsersToServer(users: any[]) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing users.json:", error);
  }
}

// ---------------------------------------------------------------------------
// Product catalog: the server is the single source of truth for prices.
// Amounts sent by the browser are never trusted; every charge and every stored
// order is recomputed from this catalog.
// ---------------------------------------------------------------------------
const PRODUCTS_FILE = path.join(DATA_DIR, "products.json");

function loadProducts(): any[] {
  try {
    if (fs.existsSync(PRODUCTS_FILE)) {
      return JSON.parse(fs.readFileSync(PRODUCTS_FILE, "utf-8"));
    }
  } catch (error) {
    console.error("Error reading products.json:", error);
  }
  saveProducts(INITIAL_PRODUCTS as any[]);
  return INITIAL_PRODUCTS as any[];
}

function saveProducts(products: any[]) {
  try {
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), "utf-8");
  } catch (error) {
    console.error("Error writing products.json:", error);
  }
}

const FREE_SHIPPING_FEE = 0;
const AUTO_DISCOUNT_MIN_SUBTOTAL = 99;
const AUTO_DISCOUNT_RATE = 0.1;

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

interface PricedOrder {
  items: Array<{ productId: string; name: string; unitPrice: number; quantity: number; imageUrl: string }>;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
}

// Recomputes an order from the catalog. Throws when the cart is unusable.
function priceOrder(rawItems: any): PricedOrder {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error("Carrinho vazio ou inválido.");
  }
  if (rawItems.length > 50) {
    throw new Error("Carrinho excede o número máximo de itens.");
  }

  const catalog = loadProducts();
  const items = rawItems.map((raw: any) => {
    const productId = String(raw?.productId ?? raw?.id ?? "");
    const product = catalog.find((p) => p.id === productId);
    if (!product) {
      throw new Error(`Produto não encontrado no catálogo: ${productId || "sem id"}.`);
    }

    const quantity = Math.floor(Number(raw?.quantity));
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 99) {
      throw new Error(`Quantidade inválida para o produto ${product.name}.`);
    }

    return {
      productId: product.id,
      name: product.name,
      unitPrice: Number(product.price),
      quantity,
      imageUrl: product.images?.[0] || ""
    };
  });

  const subtotal = roundCurrency(items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0));
  const discount = subtotal >= AUTO_DISCOUNT_MIN_SUBTOTAL ? roundCurrency(subtotal * AUTO_DISCOUNT_RATE) : 0;
  const shipping = FREE_SHIPPING_FEE;
  const total = roundCurrency(subtotal - discount + shipping);

  if (total <= 0) {
    throw new Error("Valor total inválido para cobrança.");
  }

  return { items, subtotal, discount, shipping, total };
}

// API: Public catalog
app.get("/api/products", (req, res) => {
  res.json(loadProducts());
});

const productZodSchema = z.object({
  id: z.string().min(1).max(80).optional(),
  name: z.string().min(1).max(300),
  price: z.number().positive().max(1000000),
  originalPrice: z.number().positive().max(1000000).optional(),
  rating: z.number().min(0).max(5).optional(),
  reviewCount: z.number().int().min(0).optional(),
  images: z.array(z.string().url().max(2000)).min(1).max(12),
  category: z.enum(["dog", "cat"]),
  tag: z.string().max(60).optional(),
  description: z.string().max(6000).optional(),
  benefits: z.array(z.string().max(400)).max(30).optional(),
  specifications: z.record(z.string(), z.string().max(400)).optional(),
  stock: z.number().int().min(0).max(1000000),
  questions: z.array(z.object({ question: z.string().max(400), answer: z.string().max(2000) })).max(30).optional()
});

// API: Create catalog entry (administrator only)
app.post("/api/products", requireAuth, requireAdmin, (req, res) => {
  const parseResult = productZodSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: parseResult.error.issues[0]?.message || "Dados de produto inválidos." });
  }

  const products = loadProducts();
  const product = {
    rating: 5,
    reviewCount: 0,
    description: "",
    benefits: [],
    specifications: {},
    questions: [],
    ...parseResult.data,
    id: parseResult.data.id || `prod-${Date.now()}`
  };

  if (products.some((p) => p.id === product.id)) {
    return res.status(409).json({ error: "Já existe um produto com este identificador." });
  }

  products.unshift(product);
  saveProducts(products);
  res.json({ success: true, product });
});

// API: Update catalog entry (administrator only)
app.put("/api/products/:id", requireAuth, requireAdmin, (req, res) => {
  const parseResult = productZodSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: parseResult.error.issues[0]?.message || "Dados de produto inválidos." });
  }

  const products = loadProducts();
  const index = products.findIndex((p) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: "Produto não encontrado." });
  }

  products[index] = { ...products[index], ...parseResult.data, id: products[index].id };
  saveProducts(products);
  res.json({ success: true, product: products[index] });
});

// API: Remove catalog entry (administrator only)
app.delete("/api/products/:id", requireAuth, requireAdmin, (req, res) => {
  const products = loadProducts();
  const remaining = products.filter((p) => p.id !== req.params.id);
  if (remaining.length === products.length) {
    return res.status(404).json({ error: "Produto não encontrado." });
  }
  saveProducts(remaining);
  res.json({ success: true });
});

// Helper to update order status by payment ID
function updateOrderStatusByPaymentId(paymentId: string, status: string) {
  try {
    const allOrders = loadOrdersFromServer();
    let updated = false;
    const newOrders = allOrders.map(o => {
      if (o.paymentDetails?.paymentId === String(paymentId) && o.status === "pending") {
        o.status = status;
        updated = true;
      }
      return o;
    });
    if (updated) {
      saveOrdersToServer(newOrders);
      console.log(`Server-side: updated order status to ${status} for payment ID ${paymentId}`);
    }
  } catch (error) {
    console.error("Error updating order status by payment ID:", error);
  }
}

// Function to send email and SMS notifications to the administrator
async function sendAdminNotification(orderData: {
  orderId: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  total: number;
  paymentMethod: string;
  buyer: { name: string; email: string; phone: string; cpf?: string };
  shippingAddress?: {
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
    zipCode: string;
  };
}) {
  const itemsHtml = orderData.items
    .map(item => `<li><strong>${escapeHtml(item.name)}</strong> - Quantidade: ${escapeHtml(item.quantity)}</li>`)
    .join("");

  const addressString = orderData.shippingAddress
    ? `${orderData.shippingAddress.street}, ${orderData.shippingAddress.number}${orderData.shippingAddress.complement ? `, ${orderData.shippingAddress.complement}` : ""}, Bairro: ${orderData.shippingAddress.neighborhood}, Cidade: ${orderData.shippingAddress.city}, Estado: ${orderData.shippingAddress.state} - CEP: ${orderData.shippingAddress.zipCode}`
    : "Não fornecido";

  const emailBody = `
    <h2>Notificação de Venda Confirmada - Petzora</h2>
    <p><strong>Nome do Cliente:</strong> ${escapeHtml(orderData.buyer.name)}</p>
    <p><strong>Endereço de Entrega:</strong> ${escapeHtml(addressString)}</p>
    <h3>Produto(s) Comprado(s):</h3>
    <ul>${itemsHtml}</ul>
    <p><strong>Valor Total:</strong> R$ ${escapeHtml(orderData.total.toFixed(2).replace('.', ','))}</p>
    <p><strong>Número de Telefone:</strong> ${escapeHtml(orderData.buyer.phone)}</p>
  `;

  const smsText = `Petzora: Nova venda #${orderData.orderId}! Prod: ${orderData.items.map(i => `${i.name} (x${i.quantity})`).join(", ")}. Valor: R$ ${orderData.total.toFixed(2)}. Cliente: ${orderData.buyer.name}. Endereco: ${addressString}`;

  console.log("\n=================== ALERTA DE NOVA VENDA (ADMINISTRADOR) ===================");
  console.log("NOTIFICACAO DE EMAIL SENDING...");
  console.log(`Destinatário Admin: lucasbergaminipedrovalinhos@gmail.com`);
  console.log("NOTIFICACAO DE SMS SENDING...");
  console.log(`Telefone Admin: ${process.env.ADMIN_PHONE || "Não configurado (Usará fallback/console)"}`);
  console.log("============================================================================\n");

  // Send Email
  try {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const adminEmail = "lucasbergaminipedrovalinhos@gmail.com";

    if (smtpHost && smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });

      await transporter.sendMail({
        from: `"Petzora Notificações" <${smtpUser}>`,
        to: adminEmail,
        subject: `[Nova Venda] Pedido #${orderData.orderId} - R$ ${orderData.total.toFixed(2)}`,
        html: emailBody
      });
      console.log("Notificação de E-mail enviada com sucesso para o administrador!");
    } else {
      console.log("⚠️ Credenciais SMTP não preenchidas no .env. Mostrando corpo do e-mail no console:");
      console.log(emailBody);
    }
  } catch (emailErr) {
    console.error("Falha ao enviar notificação de e-mail:", emailErr);
  }

  // Send SMS
  try {
    const twilioSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioFrom = process.env.TWILIO_FROM_PHONE;
    const adminPhone = process.env.ADMIN_PHONE;

    if (twilioSid && twilioToken && twilioFrom && adminPhone) {
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
      const authHeader = "Basic " + Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
      const response = await fetch(twilioUrl, {
        method: "POST",
        headers: {
          "Authorization": authHeader,
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          To: adminPhone,
          From: twilioFrom,
          Body: smsText.slice(0, 1600)
        })
      });

      if (response.ok) {
        console.log("Notificação de SMS enviada com sucesso via Twilio!");
      } else {
        const errText = await response.text();
        console.warn("Falha no disparo do SMS Twilio:", errText);
      }
    } else {
      console.log("⚠️ Credenciais Twilio ou ADMIN_PHONE não configurados no .env. Mostrando texto do SMS no console:");
      console.log(smsText);
    }
  } catch (smsErr) {
    console.error("Falha ao disparar notificação SMS:", smsErr);
  }
}

// API: Check health
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "Petzora Payment Hub" });
});

// Rate limiters for security against brute-force attacks
const loginRateLimiter = createRateLimiter({
  windowMs: 3 * 60 * 1000,
  maxAttempts: 8,
  blockDurationMs: 5 * 60 * 1000,
  message: "Muitas tentativas de login consecutivas. Por motivos de segurança, aguarde alguns minutos."
});

const registerRateLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxAttempts: 6,
  blockDurationMs: 15 * 60 * 1000,
  message: "Limite de cadastros excedido para este endereço IP. Tente mais tarde."
});

const forgotPasswordLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxAttempts: 4,
  blockDurationMs: 10 * 60 * 1000,
  message: "Muitas solicitações de recuperação de senha. Aguarde alguns minutos."
});

const resetCodeLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxAttempts: 5,
  blockDurationMs: 10 * 60 * 1000,
  message: "Muitas tentativas incorretas de código de verificação."
});

const paymentRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxAttempts: 15,
  blockDurationMs: 2 * 60 * 1000,
  message: "Muitas requisições de pagamento ou pedidos consecutivos. Aguarde um instante."
});

// API: User login with rate limiter, Zod schema validation, and constant-time password verification
app.post("/api/login", loginRateLimiter, (req, res) => {
  const parseResult = loginZodSchema.safeParse(req.body);
  if (!parseResult.success) {
    const errMessage = parseResult.error.issues[0]?.message || "Dados de login inválidos.";
    return res.status(400).json({ error: errMessage });
  }

  const { email, password } = parseResult.data;

  const users = loadUsersFromServer();
  const normalizedEmail = email.toLowerCase().trim();
  const user = users.find((u) => u.email.toLowerCase().trim() === normalizedEmail);
  // Same status and message for unknown e-mail and wrong password, so the
  // endpoint cannot be used to enumerate registered accounts.
  if (!user) {
    return res.status(401).json({ error: "E-mail ou senha incorretos." });
  }

  if (!user.passwordHash) {
    return res.status(401).json({
      error: "Esta conta não possui senha definida. Use a opção \"Esqueci minha senha\" para criar uma."
    });
  }

  // Timing-safe verification with transparent upgrade of legacy SHA-256 hashes
  const { valid, needsUpgrade } = verifyPassword(password, user.passwordHash, user.id);

  if (!valid) {
    return res.status(401).json({ error: "E-mail ou senha incorretos." });
  }

  if (needsUpgrade) {
    user.passwordHash = hashPassword(password);
    saveUsersToServer(users);
    console.log(`[SECURITY] Hash de senha migrado para scrypt: ${user.id}`);
  }

  issueSession(res, user);

  // Exclude passwordHash from response payload
  const { passwordHash, ...userWithoutPassword } = user;
  return res.json({ success: true, user: { ...userWithoutPassword, role: resolveRole(user) } });
});

// API: Terminate the current session
app.post("/api/logout", (req, res) => {
  clearSession(res);
  return res.json({ success: true });
});

// API: Return the user bound to the current session cookie
app.get("/api/me", requireAuth, (req: AuthedRequest, res) => {
  const user = loadUsersFromServer().find((u) => u.id === req.authUser!.sub);
  if (!user) {
    clearSession(res);
    return res.status(401).json({ error: "Sessão inválida." });
  }
  const { passwordHash, ...userWithoutPassword } = user;
  return res.json({ success: true, user: { ...userWithoutPassword, role: resolveRole(user) } });
});

// API: User registration with Zod schema validation
app.post("/api/register", registerRateLimiter, (req, res) => {
  const parseResult = registerZodSchema.safeParse(req.body);
  if (!parseResult.success) {
    const errMessage = parseResult.error.issues[0]?.message || "Dados de cadastro inválidos.";
    return res.status(400).json({ error: errMessage });
  }

  const { firstName, lastName, email, phone, cpf, password } = parseResult.data;

  const users = loadUsersFromServer();
  const normalizedEmail = email.toLowerCase().trim();
  if (users.some((u) => u.email.toLowerCase().trim() === normalizedEmail)) {
    return res.status(400).json({ error: "Este e-mail já se encontra cadastrado." });
  }

  const newUserId = `user-${Date.now()}`;
  const newUser = {
    id: newUserId,
    firstName: sanitizeInput(firstName) || "Cliente",
    lastName: lastName ? sanitizeInput(lastName) : "",
    email: normalizedEmail,
    phone: sanitizeInput(phone) || "(11) 99999-0000",
    cpf: cpf ? sanitizeInput(cpf) : undefined,
    // Self-registration never grants elevated privileges; the administrator
    // account is provisioned by the server seed only.
    role: "customer",
    passwordHash: hashPassword(password),
    addresses: [],
    wishlist: [],
    orders: []
  };
  users.push(newUser);
  saveUsersToServer(users);

  issueSession(res, newUser);

  const { passwordHash, ...userWithoutPassword } = newUser;
  return res.json({ success: true, user: userWithoutPassword });
});

// Password recovery map to store email -> { code, expires, attempts }
const passwordResetCodes = new Map<string, { code: string; expires: number; attempts: number }>();

// API: Request password recovery with Zod schema validation
app.post("/api/forgot-password", forgotPasswordLimiter, async (req, res) => {
  const parseResult = forgotPasswordZodSchema.safeParse(req.body);
  if (!parseResult.success) {
    const errMessage = parseResult.error.issues[0]?.message || "E-mail inválido.";
    return res.status(400).json({ error: errMessage });
  }

  const { email } = parseResult.data;
  const normalizedEmail = email.toLowerCase().trim();
  const users = loadUsersFromServer();
  const user = users.find((u) => u.email.toLowerCase().trim() === normalizedEmail);

  // Always answer the same way: telling the caller whether an address exists
  // would turn this endpoint into an account enumeration oracle.
  const genericResponse = {
    success: true,
    message: "Se este e-mail estiver cadastrado, enviaremos um código de verificação em instantes."
  };

  if (!user) {
    return res.json(genericResponse);
  }

  // Cryptographically secure 6-digit verification code
  const code = String(crypto.randomInt(100000, 1000000));
  // Set expiry to 10 minutes
  const expires = Date.now() + 10 * 60 * 1000;

  rememberResetCode(normalizedEmail, { code, expires, attempts: 0 });

  if (!IS_PRODUCTION) {
    // Recovery codes must never reach production logs.
    console.log(`[DEV] Código de recuperação para ${normalizedEmail}: ${code}`);
  }

  // Send recovery email
  try {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    const emailBody = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f0f0f0; border-radius: 12px;">
        <h2 style="color: #f97316; text-align: center;">Recuperação de Senha - Petzora</h2>
        <p>Olá, <strong>${escapeHtml(user.firstName)}</strong>!</p>
        <p>Recebemos uma solicitação para redefinir a senha da sua conta na Petzora.</p>
        <p>Use o código de verificação abaixo para continuar com o processo de redefinição de senha:</p>
        <div style="background-color: #f3f4f6; padding: 15px; text-align: center; border-radius: 8px; margin: 20px 0;">
          <span style="font-size: 24px; font-weight: bold; letter-spacing: 5px; color: #1e3a8a;">${code}</span>
        </div>
        <p style="font-size: 12px; color: #6b7280; text-align: center;">Este código expira em 10 minutos. Se você não solicitou esta alteração, ignore este e-mail.</p>
        <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
        <p style="font-size: 12px; color: #9ca3af; text-align: center;">Petzora - Tudo para quem faz parte da família</p>
      </div>
    `;

    if (smtpHost && smtpUser && smtpPass) {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass
        }
      });

      await transporter.sendMail({
        from: `"Petzora" <${smtpUser}>`,
        to: normalizedEmail,
        subject: "[Petzora] Seu Código de Recuperação de Senha",
        html: emailBody
      });
      console.log(`E-mail de recuperação enviado para ${normalizedEmail}`);
    } else {
      console.log("⚠️ Credenciais SMTP não preenchidas no .env. Mostrando e-mail de recuperação no console.");
    }
  } catch (err) {
    console.error("Erro ao enviar e-mail de recuperação:", err);
  }

  return res.json(genericResponse);
});

// API: Verify verification code with Zod schema validation
app.post("/api/verify-reset-code", resetCodeLimiter, (req, res) => {
  const parseResult = verifyResetCodeZodSchema.safeParse(req.body);
  if (!parseResult.success) {
    const errMessage = parseResult.error.issues[0]?.message || "Dados inválidos.";
    return res.status(400).json({ error: errMessage });
  }

  const { email, code } = parseResult.data;
  const normalizedEmail = email.toLowerCase().trim();
  const resetData = passwordResetCodes.get(normalizedEmail);

  if (!resetData) {
    return res.status(400).json({ error: "Nenhum código de redefinição ativo para este e-mail." });
  }

  if (Date.now() > resetData.expires) {
    passwordResetCodes.delete(normalizedEmail);
    return res.status(400).json({ error: "O código de verificação expirou. Solicite um novo." });
  }

  resetData.attempts += 1;
  if (resetData.attempts > 4) {
    passwordResetCodes.delete(normalizedEmail);
    return res.status(400).json({ error: "Muitas tentativas incorretas. Código invalidado por segurança." });
  }

  if (!safeCompare(resetData.code, String(code).trim())) {
    return res.status(400).json({ error: "Código de verificação incorreto." });
  }

  return res.json({ success: true, message: "Código verificado com sucesso." });
});

// API: Reset password with verified credentials and Zod schema validation
app.post("/api/reset-password", resetCodeLimiter, (req, res) => {
  const parseResult = resetPasswordZodSchema.safeParse(req.body);
  if (!parseResult.success) {
    const errMessage = parseResult.error.issues[0]?.message || "Dados inválidos.";
    return res.status(400).json({ error: errMessage });
  }

  const { email, code, password } = parseResult.data;
  const normalizedEmail = email.toLowerCase().trim();
  const resetData = passwordResetCodes.get(normalizedEmail);

  if (!resetData) {
    return res.status(400).json({ error: "Código de redefinição inválido ou expirado." });
  }

  if (Date.now() > resetData.expires) {
    passwordResetCodes.delete(normalizedEmail);
    return res.status(400).json({ error: "O código de verificação expirou." });
  }

  // The attempt budget is enforced here too, otherwise the 6-digit code could be
  // brute-forced straight through this endpoint.
  resetData.attempts += 1;
  if (resetData.attempts > 4) {
    passwordResetCodes.delete(normalizedEmail);
    return res.status(400).json({ error: "Muitas tentativas incorretas. Código invalidado por segurança." });
  }

  if (!safeCompare(resetData.code, String(code).trim())) {
    return res.status(400).json({ error: "Código de verificação incorreto." });
  }

  const users = loadUsersFromServer();
  const userIndex = users.findIndex((u) => u.email.toLowerCase().trim() === normalizedEmail);

  if (userIndex === -1) {
    return res.status(404).json({ error: "Usuário não encontrado." });
  }

  // Update password with salted hash
  users[userIndex].passwordHash = hashPassword(password);
  delete users[userIndex].requiresPasswordReset;
  saveUsersToServer(users);

  // Clear reset code
  passwordResetCodes.delete(normalizedEmail);

  console.log(`[SECURITY] Senha redefinida com sucesso para o usuário ${normalizedEmail}`);
  return res.json({ success: true, message: "Sua senha foi redefinida com sucesso." });
});



// API: Get orders (scoped to the authenticated session, never to a query param)
app.get("/api/orders", requireAuth, (req: AuthedRequest, res) => {
  const email = req.authUser!.email;
  const allOrders = loadOrdersFromServer();

  // Each comprador must only have access to their own automated tracking and orders
  const userOrders = allOrders.filter(
    (o) => o.userEmail && o.userEmail.toLowerCase().trim() === email
  );
  return res.json(userOrders);
});

// API: Get all orders for Admin Panel (restricted to the administrator session)
app.get("/api/admin/orders", requireAuth, requireAdmin, (req, res) => {
  const allOrders = loadOrdersFromServer();
  const filteredOrders = allOrders.filter(o => o.status !== "pending");
  return res.json(filteredOrders);
});

// API: Create new order
app.post("/api/orders", paymentRateLimiter, requireAuth, (req: AuthedRequest, res) => {
  const newOrder = req.body;
  if (!newOrder || !newOrder.id) {
    return res.status(400).json({ error: "Invalid order data" });
  }

  // The owner of the order is taken from the session, not from the payload.
  newOrder.userEmail = req.authUser!.email;

  // Totals are recomputed from the catalog: whatever the browser sent is only a
  // suggestion, so a tampered cart cannot store a discounted order.
  let priced: PricedOrder;
  try {
    priced = priceOrder(newOrder.items);
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || "Itens do pedido inválidos." });
  }

  newOrder.items = priced.items.map(item => ({
    productId: item.productId,
    name: item.name,
    price: item.unitPrice,
    quantity: item.quantity,
    image: item.imageUrl
  }));
  newOrder.subtotal = priced.subtotal;
  newOrder.discount = priced.discount;
  newOrder.shipping = priced.shipping;
  newOrder.total = priced.total;

  // Never store card data, even if the client sends it by mistake.
  if (newOrder.paymentDetails) {
    delete newOrder.paymentDetails.cardNumber;
    delete newOrder.paymentDetails.cvv;
    delete newOrder.paymentDetails.expiry;
  }

  // An order is only "paid" when the gateway confirmed the payment.
  const paymentId = newOrder.paymentDetails?.paymentId;
  newOrder.status = paymentId && approvedPayments.has(String(paymentId)) ? "processing" : "pending";

  const allOrders = loadOrdersFromServer();

  // An existing order may only be re-sent by its own owner, so a crafted id
  // cannot be used to overwrite another customer's order.
  const existing = allOrders.find(o => o.id === newOrder.id);
  if (existing && existing.userEmail && existing.userEmail.toLowerCase().trim() !== req.authUser!.email) {
    console.warn(`[SECURITY AUDIT] ${req.authUser!.email} tentou sobrescrever o pedido ${newOrder.id} de outro cliente.`);
    return res.status(403).json({ error: "Pedido pertence a outro cliente." });
  }

  // Prevent duplicate IDs by filtering any existing order with the same ID
  const filtered = allOrders.filter(o => o.id !== newOrder.id);
  filtered.unshift(newOrder); // Add to the top of the list

  saveOrdersToServer(filtered);
  res.json({ success: true, order: newOrder });
});

// Pure simulated tracking progression inside the app
function runTrackingSimulation(orderId: string, trackingCode: string) {
  try {
    const allOrders = loadOrdersFromServer();
    const orderIndex = allOrders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) {
      console.warn(`[Logística Simulada] Pedido ${orderId} não encontrado.`);
      return;
    }

    const order = allOrders[orderIndex];
    const dateStr = order.date || new Date().toLocaleDateString("pt-BR");

    console.log(`[Logística Simulada] Iniciando simulação de entrega para o pedido #${orderId} com código ${trackingCode}`);

    // STEP 1: Immediately "shipped" with initial post milestone
    order.status = "shipped";
    order.trackingCode = trackingCode;
    order.trackingHistory = [
      {
        date: dateStr,
        time: "10:00",
        location: "Agência dos Correios - São Paulo / SP",
        status: "Objeto postado e etiquetado 📦",
        description: `Sua encomenda foi postada na transportadora oficial com o código de rastreamento: ${trackingCode}.`
      }
    ];

    allOrders[orderIndex] = order;
    saveOrdersToServer(allOrders);

    // STEP 2: After 4 seconds -> Em Trânsito
    setTimeout(() => {
      try {
        const currentOrders = loadOrdersFromServer();
        const idx = currentOrders.findIndex(o => o.id === orderId);
        if (idx !== -1 && currentOrders[idx].trackingCode === trackingCode) {
          const ord = currentOrders[idx];
          if (!ord.trackingHistory) ord.trackingHistory = [];
          
          // Prepend new event
          ord.trackingHistory.unshift({
            date: dateStr,
            time: "14:15",
            location: "Unidade de Tratamento - Cajamar / SP",
            status: "Objeto em trânsito para a Unidade de Distribuição 🚚",
            description: `A encomenda está se deslocando entre as centrais de tratamento em direção a ${ord.address.city}/${ord.address.state}.`
          });
          currentOrders[idx] = ord;
          saveOrdersToServer(currentOrders);
          console.log(`[Logística Simulada] Pedido #${orderId} - Passo 2: Em trânsito.`);
        }
      } catch (err) {
        console.error("Erro no passo 2 da simulação:", err);
      }
    }, 4000);

    // STEP 3: After 8 seconds -> Saiu para entrega
    setTimeout(() => {
      try {
        const currentOrders = loadOrdersFromServer();
        const idx = currentOrders.findIndex(o => o.id === orderId);
        if (idx !== -1 && currentOrders[idx].trackingCode === trackingCode) {
          const ord = currentOrders[idx];
          if (!ord.trackingHistory) ord.trackingHistory = [];
          
          ord.trackingHistory.unshift({
            date: dateStr,
            time: "09:30",
            location: `Unidade de Distribuição Local - Correios em ${ord.address.city} / ${ord.address.state}`,
            status: "Objeto saiu para entrega ao destinatário 🚲",
            description: "O entregador já está a caminho do seu endereço com o pacote de petshop!"
          });
          currentOrders[idx] = ord;
          saveOrdersToServer(currentOrders);
          console.log(`[Logística Simulada] Pedido #${orderId} - Passo 3: Saiu para entrega.`);
        }
      } catch (err) {
        console.error("Erro no passo 3 da simulação:", err);
      }
    }, 8000);

    // STEP 4: After 12 seconds -> Entregue
    setTimeout(() => {
      try {
        const currentOrders = loadOrdersFromServer();
        const idx = currentOrders.findIndex(o => o.id === orderId);
        if (idx !== -1 && currentOrders[idx].trackingCode === trackingCode) {
          const ord = currentOrders[idx];
          if (!ord.trackingHistory) ord.trackingHistory = [];
          
          ord.status = "delivered";
          ord.trackingHistory.unshift({
            date: dateStr,
            time: "15:45",
            location: `${ord.address.city} / ${ord.address.state}`,
            status: "Objeto entregue ao destinatário ✓ 🎉",
            description: "A entrega foi concluída com sucesso no endereço cadastrado. Obrigado por comprar na Petzora!"
          });
          currentOrders[idx] = ord;
          saveOrdersToServer(currentOrders);
          console.log(`[Logística Simulada] Pedido #${orderId} - Passo 4: Entregue.`);
        }
      } catch (err) {
        console.error("Erro no passo 4 da simulação:", err);
      }
    }, 12000);

  } catch (error) {
    console.error("Erro ao rodar simulação de rastreamento:", error);
  }
}

// API: Update order status or tracking code (administrator only)
const orderUpdateZodSchema = z.object({
  status: z.enum(["pending", "processing", "shipped", "delivered", "cancelled"]).optional(),
  trackingCode: z.string().max(60).optional()
});

app.put("/api/orders/:id", requireAuth, requireAdmin, (req, res) => {
  const orderId = req.params.id;

  // Only these two fields may be changed; everything else in the payload is
  // ignored so totals, addresses or payment data cannot be rewritten.
  const parseResult = orderUpdateZodSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: parseResult.error.issues[0]?.message || "Dados de atualização inválidos." });
  }
  const updates = parseResult.data;

  const allOrders = loadOrdersFromServer();
  let updatedOrder = null;

  const newOrders = allOrders.map(o => {
    if (o.id === orderId) {
      // If saving trackingCode, force status to "shipped" ("Despachado")
      const updatedStatus = updates.trackingCode ? "shipped" : (updates.status || o.status);
      const updated = {
        ...o,
        ...updates,
        status: updatedStatus
      };
      updatedOrder = updated;
      return updated;
    }
    return o;
  });

  if (!updatedOrder) {
    return res.status(404).json({ error: "Order not found" });
  }

  saveOrdersToServer(newOrders);

  // If trackingCode is supplied or updated, start pure simulation automatically in the background
  if (updates.trackingCode) {
    console.log(`[Logística] Disparando simulação logística assíncrona para o pedido ${orderId}`);
    runTrackingSimulation(orderId, updates.trackingCode);
  }

  res.json({ success: true, order: updatedOrder });
});

// Helper to parse cookies on the server side
function getCookie(cookieString: string | undefined, name: string): string | null {
  if (!cookieString) return null;
  const match = cookieString.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

// Security gate for direct URL access to /admin-petzora
app.get("/admin-petzora", (req, res, next) => {
  const session = readSession(req);

  if (session?.role === "admin") {
    if (IS_PRODUCTION) {
      return res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    }
    return next();
  } else {
    res.status(403).send(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Acesso Negado - Petzora</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
        <style>
          body {
            font-family: 'Inter', sans-serif;
            background-color: #f8fafc;
            color: #1e293b;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            padding: 20px;
            box-sizing: border-box;
          }
          .card {
            background: white;
            padding: 40px;
            border-radius: 24px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.05);
            max-width: 480px;
            width: 100%;
            text-align: center;
            border: 1px solid #e2e8f0;
          }
          .icon {
            font-size: 48px;
            margin-bottom: 20px;
          }
          h1 {
            font-size: 20px;
            font-weight: 800;
            margin: 0 0 12px 0;
            color: #0f172a;
          }
          p {
            font-size: 13px;
            color: #64748b;
            line-height: 1.6;
            margin: 0 0 24px 0;
          }
          .btn {
            display: inline-block;
            background-color: #2563eb;
            color: white;
            text-decoration: none;
            font-weight: 600;
            font-size: 13px;
            padding: 12px 24px;
            border-radius: 12px;
            transition: background-color 0.2s;
          }
          .btn:hover {
            background-color: #1d4ed8;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="icon">🛡️</div>
          <h1>Área Restrita do Administrador</h1>
          <p>Acesso negado. Esta rota é restrita e invisível. Certifique-se de que está logado como administrador autorizado antes de acessar esta URL.</p>
          <a href="/" class="btn">Voltar para a Loja</a>
        </div>
      </body>
      </html>
    `);
  }
});

// API: Get Mercado Pago Config (Public Key)
app.get("/api/mercadopago/config", (req, res) => {
  const publicKey = getMPPublicKey();
  if (!publicKey) {
    return res.status(500).json({ 
      error: "MERCADOPAGO_PUBLIC_KEY não configurada", 
      details: "Por favor, adicione MERCADOPAGO_PUBLIC_KEY no painel de configurações (Settings) do seu ambiente." 
    });
  }
  res.json({ publicKey });
});

// ---------------------------------------------------------------------------
// Payments.
// Rules that apply to every route below:
//  - the charged amount is always recomputed from the server catalog;
//  - a payment is only "approved" when Mercado Pago says so;
//  - simulated payments require ALLOW_MOCK_PAYMENTS and never run in production.
// ---------------------------------------------------------------------------
const ALLOW_MOCK_PAYMENTS = process.env.ALLOW_MOCK_PAYMENTS === "true" && !IS_PRODUCTION;

if (process.env.ALLOW_MOCK_PAYMENTS === "true" && IS_PRODUCTION) {
  console.warn("⚠️ ALLOW_MOCK_PAYMENTS foi ignorado: pagamentos simulados são proibidos em produção.");
}

function missingGatewayResponse(res: express.Response) {
  return res.status(503).json({
    error: "Pagamentos indisponíveis no momento.",
    details: "MERCADOPAGO_ACCESS_TOKEN não configurado. Configure as credenciais do Mercado Pago para processar cobranças reais."
  });
}

// Builds the priced order or answers with a 400 describing the problem.
function priceOrderOrFail(req: express.Request, res: express.Response): PricedOrder | null {
  try {
    return priceOrder(req.body?.items);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || "Não foi possível calcular o valor do pedido." });
    return null;
  }
}

function buildPayerPayload(payer: any, authEmail: string) {
  return {
    email: authEmail || payer?.email || "cliente@petzora.com.br",
    first_name: sanitizeInput(payer?.first_name).slice(0, 60) || "Cliente",
    last_name: sanitizeInput(payer?.last_name).slice(0, 60) || "Petzora",
    identification: {
      type: "CPF",
      number: String(payer?.identification?.number || "").replace(/\D/g, "").slice(0, 11)
    }
  };
}

// API: Create checkout preference (Checkout Pro)
app.post("/api/mercadopago/preference", paymentRateLimiter, requireAuth, async (req: AuthedRequest, res) => {
  const accessToken = getMPAccessToken();
  const priced = priceOrderOrFail(req, res);
  if (!priced) return;

  if (!accessToken) {
    return missingGatewayResponse(res);
  }

  try {
    const { payer, external_reference } = req.body;
    const protocol = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers["host"] || "localhost:3000";
    const baseUrl = `${protocol}://${host}`;

    const body = {
      items: priced.items.map((item) => ({
        id: item.productId,
        title: item.name,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        currency_id: "BRL",
        picture_url: item.imageUrl
      })),
      payer: {
        name: sanitizeInput(payer?.name).slice(0, 60) || "Cliente Petzora",
        surname: sanitizeInput(payer?.surname).slice(0, 60) || "",
        email: req.authUser!.email,
        phone: {
          area_code: "11",
          number: String(payer?.phone || "999999999").replace(/\D/g, "").slice(-9)
        }
      },
      back_urls: {
        success: `${baseUrl}?payment_status=success`,
        failure: `${baseUrl}?payment_status=failure`,
        pending: `${baseUrl}?payment_status=pending`
      },
      auto_return: "approved",
      external_reference: String(external_reference || `ref-${Date.now()}`).slice(0, 120)
    };

    const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Mercado Pago Preference Error Response:", errorText);
      return res.status(502).json({ error: "Falha ao criar a preferência de pagamento no Mercado Pago." });
    }

    const data = await response.json();
    console.log("Preference created successfully:", data.id);
    res.json(data);
  } catch (err: any) {
    console.error("Mercado Pago Preference server exception:", err);
    res.status(502).json({ error: "Falha na comunicação com o Mercado Pago." });
  }
});

// API: Create real-time Pix Payment
app.post("/api/mercadopago/pix", paymentRateLimiter, requireAuth, async (req: AuthedRequest, res) => {
  const accessToken = getMPAccessToken();
  const priced = priceOrderOrFail(req, res);
  if (!priced) return;

  if (!accessToken) {
    if (!ALLOW_MOCK_PAYMENTS) return missingGatewayResponse(res);

    console.warn("⚠️ Pix simulado (ALLOW_MOCK_PAYMENTS). Permanece pendente até aprovação manual.");
    const sandboxPixId = `pix-sandbox-${crypto.randomUUID()}`;
    rememberPayment(sandboxPayments, sandboxPixId);
    return res.json({
      sandbox: true,
      status: "pending",
      id: sandboxPixId,
      transaction_amount: priced.total,
      point_of_interaction: {
        transaction_data: {
          qr_code: `SANDBOX-PIX-${sandboxPixId}`,
          qr_code_base64: ""
        }
      }
    });
  }

  try {
    const body = {
      transaction_amount: priced.total,
      description: `Pedido Petzora (${priced.items.length} item(ns))`,
      payment_method_id: "pix",
      payer: buildPayerPayload(req.body?.payer, req.authUser!.email)
    };

    const response = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": crypto.randomUUID()
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Mercado Pago Pix Payment Error Response:", errorText);
      return res.status(502).json({ error: "Falha ao gerar o Pix no Mercado Pago.", details: safeGatewayDetail(errorText) });
    }

    const data = await response.json();
    console.log("Pix payment created successfully:", data.id);
    res.json({ ...data, transaction_amount: priced.total });
  } catch (err: any) {
    console.error("Mercado Pago Pix server exception:", err);
    res.status(502).json({ error: "Falha na comunicação com o Mercado Pago." });
  }
});

// API: Process real-time Card Payment (Credit/Debit)
// The browser tokenizes the card with the Mercado Pago SDK and only the
// resulting token reaches this server: no PAN, no CVV, no expiry.
const cardPaymentZodSchema = z.object({
  token: z.string().min(10).max(200),
  payment_method_id: z.string().min(2).max(40),
  issuer_id: z.union([z.string().max(40), z.number()]).optional(),
  installments: z.number().int().min(1).max(12).default(1),
  payment_type: z.enum(["credit_card", "debit_card"]).default("credit_card")
});

app.post("/api/mercadopago/card", paymentRateLimiter, requireAuth, async (req: AuthedRequest, res) => {
  const accessToken = getMPAccessToken();

  const parseResult = cardPaymentZodSchema.safeParse(req.body?.card);
  if (!parseResult.success) {
    return res.status(400).json({
      error: "Dados do cartão inválidos. O cartão deve ser tokenizado pelo SDK do Mercado Pago antes do envio."
    });
  }

  const priced = priceOrderOrFail(req, res);
  if (!priced) return;

  const card = parseResult.data;

  if (!accessToken) {
    return missingGatewayResponse(res);
  }

  try {
    const body = {
      transaction_amount: priced.total,
      token: card.token,
      description: `Pedido Petzora (${priced.items.length} item(ns))`,
      installments: card.payment_type === "debit_card" ? 1 : card.installments,
      payment_method_id: card.payment_method_id,
      issuer_id: card.issuer_id !== undefined ? String(card.issuer_id) : undefined,
      payer: buildPayerPayload(req.body?.payer, req.authUser!.email)
    };

    const response = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": crypto.randomUUID()
      },
      body: JSON.stringify(body)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("Mercado Pago Card Payment Error:", JSON.stringify(data));
      return res.status(502).json({
        error: "Não foi possível processar o pagamento com cartão.",
        details: safeGatewayDetail(JSON.stringify(data))
      });
    }

    // The status is whatever the gateway decided; it is never assumed here.
    console.log(`Card payment ${data.id} status: ${data.status}`);

    if (data.status === "approved") {
      rememberPayment(approvedPayments, data.id);
      notifyApprovedPayment(String(data.id), data, priced);
    }

    res.json({
      status: data.status,
      status_detail: data.status_detail,
      id: data.id,
      payment_method_id: data.payment_method_id,
      payment_type_id: data.payment_type_id,
      installments: data.installments,
      transaction_amount: priced.total,
      card: {
        last_four_digits: data.card?.last_four_digits,
        cardholder: { name: data.card?.cardholder?.name }
      }
    });
  } catch (err: any) {
    console.error("Mercado Pago Card server exception:", err);
    res.status(502).json({ error: "Falha na comunicação com o Mercado Pago." });
  }
});

// API: Create real-time Boleto Payment
app.post("/api/mercadopago/boleto", paymentRateLimiter, requireAuth, async (req: AuthedRequest, res) => {
  const accessToken = getMPAccessToken();
  const priced = priceOrderOrFail(req, res);
  if (!priced) return;

  if (!accessToken) {
    if (!ALLOW_MOCK_PAYMENTS) return missingGatewayResponse(res);

    console.warn("⚠️ Boleto simulado (ALLOW_MOCK_PAYMENTS). Permanece pendente até aprovação manual.");
    const sandboxBoletoId = `boleto-sandbox-${crypto.randomUUID()}`;
    rememberPayment(sandboxPayments, sandboxBoletoId);
    return res.json({
      sandbox: true,
      status: "pending",
      id: sandboxBoletoId,
      transaction_amount: priced.total,
      barcode: `SANDBOX-${sandboxBoletoId}`,
      ticket_url: ""
    });
  }

  try {
    const { payer, address } = req.body;
    const body = {
      transaction_amount: priced.total,
      description: `Pedido Petzora (${priced.items.length} item(ns))`,
      payment_method_id: "bolbradesco",
      payer: {
        ...buildPayerPayload(payer, req.authUser!.email),
        address: {
          zip_code: String(address?.zipCode || "").replace(/\D/g, "") || "01311200",
          street_name: sanitizeInput(address?.street).slice(0, 120) || "Av. Paulista",
          street_number: Number(String(address?.number || "1000").replace(/\D/g, "")) || 1000,
          neighborhood: sanitizeInput(address?.neighborhood).slice(0, 120) || "Bela Vista",
          city: sanitizeInput(address?.city).slice(0, 120) || "São Paulo",
          federated_state: sanitizeInput(address?.state).slice(0, 40) || "SP"
        }
      }
    };

    const response = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": crypto.randomUUID()
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Mercado Pago Boleto Payment Error Response:", errorText);
      return res.status(502).json({ error: "Falha ao gerar o boleto no Mercado Pago.", details: safeGatewayDetail(errorText) });
    }

    const data = await response.json();
    console.log("Boleto payment created successfully:", data.id);
    res.json({ ...data, transaction_amount: priced.total });
  } catch (err: any) {
    console.error("Mercado Pago Boleto server exception:", err);
    res.status(502).json({ error: "Falha na comunicação com o Mercado Pago." });
  }
});

// Keeps gateway error text out of the browser while preserving a short hint in
// the server logs. Only the field names reported by Mercado Pago are forwarded.
function safeGatewayDetail(errorText: string): string | undefined {
  try {
    const parsed = JSON.parse(errorText);
    const cause = Array.isArray(parsed?.cause) ? parsed.cause[0] : undefined;
    const description = cause?.description || parsed?.message;
    if (typeof description === "string") return description.slice(0, 200);
  } catch {
    /* not JSON */
  }
  return undefined;
}

// Sends the admin notification for an approved payment exactly once.
function notifyApprovedPayment(paymentId: string, gatewayData: any, priced?: PricedOrder) {
  if (notifiedPayments.has(paymentId)) return;
  rememberPayment(notifiedPayments, paymentId);

  const orders = loadOrdersFromServer();
  const order = orders.find(o => o.paymentDetails?.paymentId === paymentId);

  const items = priced
    ? priced.items.map(item => ({ name: item.name, quantity: item.quantity, price: item.unitPrice }))
    : (order?.items || [{ name: gatewayData?.description || "Produto Petzora", quantity: 1, price: Number(gatewayData?.transaction_amount) || 0 }])
        .map((it: any) => ({
          name: it.title || it.name || "Produto Petzora",
          quantity: Number(it.quantity) || 1,
          price: Number(it.unit_price) || Number(it.price) || Number(gatewayData?.transaction_amount) || 0
        }));

  sendAdminNotification({
    orderId: order ? order.id : paymentId,
    items,
    total: priced?.total ?? Number(gatewayData?.transaction_amount) ?? 0,
    paymentMethod: gatewayData?.payment_method_id || "payment",
    buyer: {
      name: order?.buyerName || `${gatewayData?.payer?.first_name || ""} ${gatewayData?.payer?.last_name || ""}`.trim() || "Cliente Petzora",
      email: order?.userEmail || gatewayData?.payer?.email || "cliente@petzora.com.br",
      phone: order?.buyerPhone || gatewayData?.payer?.phone?.number || "Não informado",
      cpf: order?.buyerCpf || gatewayData?.payer?.identification?.number
    },
    shippingAddress: order?.address
  }).catch(err => console.error("Error sending admin notification:", err));
}

// API: Get Payment Status from Mercado Pago
app.get("/api/mercadopago/payment-status/:id", paymentRateLimiter, requireAuth, async (req: AuthedRequest, res) => {
  const paymentId = String(req.params.id);

  // A payment already tied to an order may only be polled by its owner.
  const relatedOrder = loadOrdersFromServer().find(o => o.paymentDetails?.paymentId === paymentId);
  if (relatedOrder?.userEmail && relatedOrder.userEmail.toLowerCase().trim() !== req.authUser!.email && req.authUser!.role !== "admin") {
    return res.status(403).json({ error: "Pagamento pertence a outro cliente." });
  }

  if (approvedPayments.has(paymentId)) {
    updateOrderStatusByPaymentId(paymentId, "processing");
    return res.json({ status: "approved", id: paymentId });
  }

  // Simulated payments stay pending: nothing here may approve a charge.
  if (sandboxPayments.has(paymentId)) {
    return res.json({ status: "pending", id: paymentId, sandbox: true });
  }

  const accessToken = getMPAccessToken();
  if (!accessToken) {
    return res.json({ status: "pending", id: paymentId });
  }

  try {
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      headers: { "Authorization": `Bearer ${accessToken}` }
    });

    if (!response.ok) {
      console.warn(`Mercado Pago API returned ${response.status} for payment ${paymentId}. Keeping status pending.`);
      return res.json({ status: "pending", id: paymentId });
    }

    const data = await response.json();

    if (data.status === "approved") {
      rememberPayment(approvedPayments, paymentId);
      updateOrderStatusByPaymentId(paymentId, "processing");
      notifyApprovedPayment(paymentId, data);
    }

    res.json({ status: data.status, id: data.id });
  } catch (err: any) {
    console.error("Error fetching payment status:", err);
    res.json({ status: "pending", id: paymentId });
  }
});

// Validates the x-signature header Mercado Pago sends with every webhook.
// Without it anyone could POST fabricated payment notifications to this route.
function verifyWebhookSignature(req: express.Request, dataId: string): boolean {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret) {
    if (IS_PRODUCTION) {
      console.error("[SECURITY] MERCADOPAGO_WEBHOOK_SECRET não configurado: webhook recusado em produção.");
      return false;
    }
    console.warn("⚠️ MERCADOPAGO_WEBHOOK_SECRET não configurado. Assinatura não verificada (apenas desenvolvimento).");
    return true;
  }

  const signatureHeader = String(req.headers["x-signature"] || "");
  const requestId = String(req.headers["x-request-id"] || "");
  const parts = Object.fromEntries(
    signatureHeader.split(",").map(part => {
      const [key, ...rest] = part.split("=");
      return [key?.trim(), rest.join("=").trim()];
    })
  );

  const ts = parts["ts"];
  const v1 = parts["v1"];
  if (!ts || !v1) return false;

  // Reject stale signatures to blunt replay attempts (5 minute window).
  const tsMillis = Number(ts) * (String(ts).length > 10 ? 1 : 1000);
  if (Number.isFinite(tsMillis) && Math.abs(Date.now() - tsMillis) > 5 * 60 * 1000) {
    console.warn("[SECURITY] Webhook recusado: timestamp fora da janela permitida.");
    return false;
  }

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
  return safeCompare(v1, expected);
}

// API: Mercado Pago Webhook integration for automated status updates
app.post("/api/mercadopago/webhook", async (req, res) => {
  const topic = req.query.topic || req.body?.type || (req.body?.action ? "payment" : "");
  const paymentId = String(req.query.id || req.body?.data?.id || req.body?.id || "");

  if (!paymentId) {
    return res.status(200).send("OK - No paymentId");
  }

  if (!verifyWebhookSignature(req, paymentId)) {
    console.warn(`[SECURITY AUDIT] Webhook com assinatura inválida recusado para o pagamento ${paymentId}.`);
    return res.status(401).send("Invalid signature");
  }

  const accessToken = getMPAccessToken();
  if (!accessToken) {
    console.warn("Webhook: MERCADOPAGO_ACCESS_TOKEN is not configured. Webhook query ignored.");
    return res.status(200).send("OK - No Token");
  }

  if (topic === "payment" || (req.body?.action && String(req.body.action).startsWith("payment."))) {
    try {
      const response = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`, {
        headers: { "Authorization": `Bearer ${accessToken}` }
      });

      if (response.ok) {
        const data = await response.json();
        console.log(`Webhook: Payment ${paymentId} status is ${data.status}`);

        if (data.status === "approved") {
          rememberPayment(approvedPayments, paymentId);
          updateOrderStatusByPaymentId(paymentId, "processing");
          notifyApprovedPayment(paymentId, data);
        }
      } else {
        console.error(`Webhook error fetching payment ${paymentId}:`, await response.text());
      }
    } catch (err) {
      console.error("Webhook processing exception:", err);
    }
  }

  res.sendStatus(200);
});


// Start application
async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        // Defence in depth: the dev server must never hand out the data stores
        // or the environment file, even through /@fs/ paths.
        fs: { deny: [".data/**", ".env", ".env.*", "users.json", "orders.json", "products.json"] }
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
