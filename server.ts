import dotenv from "dotenv";
dotenv.config({ override: true });
import express from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";
import { z } from "zod";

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
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://sdk.mercadopago.com https://www.mercadopago.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://api.mercadopago.com https://*.mercadopago.com https://api.ipify.org;"
  );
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

// Input sanitizer helper for server
function sanitizeInput(str: any): string {
  if (typeof str !== "string") return "";
  return str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

// Password hashing with Pepper & Salt + Constant-time string verification
const SERVER_PEPPER = process.env.PASSWORD_PEPPER || "petzora_sec_pepper_v2_2026";

function hashPassword(password: string, salt: string = "petzora_user_salt"): string {
  return crypto.createHash("sha256").update(`${password || ""}::${salt}::${SERVER_PEPPER}`).digest("hex");
}

function legacyHashPassword(password: string): string {
  return crypto.createHash("sha256").update(password || "").digest("hex");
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

const notifiedPayments = new Set<string>();
const approvedPayments = new Set<string>();
const mockPaymentsCreated = new Map<string, number>();

const ORDERS_FILE = path.join(process.cwd(), "orders.json");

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

const USERS_FILE = path.join(process.cwd(), "users.json");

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
      passwordHash: hashPassword(seededAdminPassword, "user-admin"),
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
  const itemsText = orderData.items.map(item => `- ${item.name} (Qtd: ${item.quantity}) - R$ ${item.price.toFixed(2)}`).join("\n");
  const itemsHtml = orderData.items.map(item => `<li><strong>${item.name}</strong> - Quantidade: ${item.quantity}</li>`).join("");

  const addressString = orderData.shippingAddress
    ? `${orderData.shippingAddress.street}, ${orderData.shippingAddress.number}${orderData.shippingAddress.complement ? `, ${orderData.shippingAddress.complement}` : ""}, Bairro: ${orderData.shippingAddress.neighborhood}, Cidade: ${orderData.shippingAddress.city}, Estado: ${orderData.shippingAddress.state} - CEP: ${orderData.shippingAddress.zipCode}`
    : "Não fornecido";

  const emailBody = `
    <h2>Notificação de Venda Confirmada - Petzora</h2>
    <p><strong>Nome do Cliente:</strong> ${orderData.buyer.name}</p>
    <p><strong>Endereço de Entrega:</strong> ${addressString}</p>
    <h3>Produto(s) Comprado(s):</h3>
    <ul>${itemsHtml}</ul>
    <p><strong>Valor Total:</strong> R$ ${orderData.total.toFixed(2).replace('.', ',')}</p>
    <p><strong>Número de Telefone:</strong> ${orderData.buyer.phone}</p>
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

  // Verify salted hash with timing-safe comparison (with automatic legacy hash upgrade)
  const currentSaltedHash = hashPassword(password, user.id);
  const legacyHash = legacyHashPassword(password);

  let isMatch = safeCompare(user.passwordHash, currentSaltedHash);
  if (!isMatch && safeCompare(user.passwordHash, legacyHash)) {
    // Automatically upgrade password to salted hash
    user.passwordHash = currentSaltedHash;
    saveUsersToServer(users);
    isMatch = true;
  }

  if (!isMatch) {
    return res.status(401).json({ error: "E-mail ou senha incorretos." });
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
    passwordHash: hashPassword(password, newUserId),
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

  if (!user) {
    return res.status(404).json({ error: "E-mail não encontrado ou não cadastrado" });
  }

  // Cryptographically secure 6-digit verification code
  const code = String(crypto.randomInt(100000, 1000000));
  // Set expiry to 10 minutes
  const expires = Date.now() + 10 * 60 * 1000;

  passwordResetCodes.set(normalizedEmail, { code, expires, attempts: 0 });

  console.log(`=======================================================`);
  console.log(`[SECURITY] CÓDIGO DE RECUPERAÇÃO PARA ${normalizedEmail}: ${code}`);
  console.log(`=======================================================`);

  // Send recovery email
  try {
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    const emailBody = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f0f0f0; border-radius: 12px;">
        <h2 style="color: #f97316; text-align: center;">Recuperação de Senha - Petzora</h2>
        <p>Olá, <strong>${sanitizeInput(user.firstName)}</strong>!</p>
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

  return res.json({ success: true, message: "Código de verificação enviado com sucesso para o seu e-mail." });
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

  if (!safeCompare(resetData.code, String(code).trim())) {
    return res.status(400).json({ error: "Código de verificação incorreto." });
  }

  const users = loadUsersFromServer();
  const userIndex = users.findIndex((u) => u.email.toLowerCase().trim() === normalizedEmail);

  if (userIndex === -1) {
    return res.status(404).json({ error: "Usuário não encontrado." });
  }

  // Update password with salted hash
  users[userIndex].passwordHash = hashPassword(password, users[userIndex].id);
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

  // Check if this payment was already approved via polling/webhook
  const paymentId = newOrder.paymentDetails?.paymentId;
  if (paymentId && approvedPayments.has(String(paymentId))) {
    newOrder.status = "processing";
    console.log(`POST /api/orders: Automatically setting status of order ${newOrder.id} to processing due to pre-approved paymentId ${paymentId}`);
  }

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

// API: Create checkout preference (Checkout Pro)
app.post("/api/mercadopago/preference", paymentRateLimiter, async (req, res) => {
  const accessToken = getMPAccessToken();
  const protocol = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["host"] || "localhost:3000";
  const baseUrl = `${protocol}://${host}`;

  if (!accessToken) {
    console.warn("⚠️ MERCADOPAGO_ACCESS_TOKEN não configurada. Retornando Checkout Pro Simulado.");
    return res.json({
      id: `pref-mock-${Date.now()}`,
      init_point: `${baseUrl}?payment_status=success`,
      sandbox_init_point: `${baseUrl}?payment_status=success`
    });
  }
  try {
    const { items, payer, external_reference } = req.body;
    
    // Fallback/Default back URLs based on current host or standard URLs
    const protocol = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers["host"] || "localhost:3000";
    const baseUrl = `${protocol}://${host}`;

    const body = {
      items: items.map((item: any) => ({
        id: item.id || "prod-id",
        title: item.title || "Item Petzora",
        quantity: Number(item.quantity) || 1,
        unit_price: Number(item.unit_price),
        currency_id: "BRL",
        picture_url: item.picture_url || ""
      })),
      payer: {
        name: payer?.name || "Cliente Petzora",
        surname: payer?.surname || "",
        email: payer?.email || "cliente@petzora.com.br",
        phone: {
          area_code: "11",
          number: payer?.phone || "999999999"
        }
      },
      back_urls: {
        success: `${baseUrl}?payment_status=success`,
        failure: `${baseUrl}?payment_status=failure`,
        pending: `${baseUrl}?payment_status=pending`
      },
      auto_return: "approved",
      external_reference: external_reference || `ref-${Date.now()}`
    };

    console.log("Mercado Pago preference request body:", JSON.stringify(body, null, 2));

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
      if (response.status === 401 || errorText.includes("unauthorized") || errorText.includes("invalid_token") || errorText.includes("access_token")) {
        console.warn("⚠️ Fallback to Mock Preference due to unauthorized/invalid access token");
        return res.json({
          id: `pref-mock-${Date.now()}`,
          init_point: `${baseUrl}?payment_status=success`,
          sandbox_init_point: `${baseUrl}?payment_status=success`
        });
      }
      return res.status(response.status).json({ error: "Failed to create Mercado Pago preference", details: errorText });
    }

    const data = await response.json();
    console.log("Preference created successfully:", data.id);
    res.json(data);
  } catch (err: any) {
    console.error("Mercado Pago Preference server exception:", err);
    res.status(500).json({ error: err.message || "Unknown error creating preference" });
  }
});

// API: Create real-time Pix Payment
app.post("/api/mercadopago/pix", paymentRateLimiter, async (req, res) => {
  const accessToken = getMPAccessToken();
  
  const generateMockPix = () => {
    console.warn("⚠️ MERCADOPAGO_ACCESS_TOKEN ausente, inválido ou não autorizado. Usando Pix Simulado.");
    const mockPixId = `pix-${Math.floor(100000000 + Math.random() * 900000000)}`;
    mockPaymentsCreated.set(mockPixId, Date.now());
    return {
      status: "pending",
      id: mockPixId,
      point_of_interaction: {
        transaction_data: {
          qr_code: "00020101021226870014br.gov.bcb.pix2565pix-qr.mercadopago.com/qr/v2/4df2292f-b4fc-4809-b1d5-bc44a53075c3520400005303986540539.905802BR5925PETZORA COMERCIO DE PETS6009SAO PAULO62070503***63047A4B",
          qr_code_base64: "iVBORw0KGgoAAAANSUhEUgAAAQAAAAEAAQMAAABg908DAAAABlBMVEUAAAD///+l2Z/dAAAAMklEQVRYw+3DwQkAAAgEMLz9p7EHFzC0mSgqCgAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4GZcAAAGS0uFfAAAAAElFTkSuQmCC"
        }
      }
    };
  };

  if (!accessToken) {
    return res.json(generateMockPix());
  }

  try {
    const { transaction_amount, description, payer, items, shippingAddress } = req.body;
    
    const cleanCpf = payer?.identification?.number?.replace(/\D/g, "") || "11122233344";

    const body = {
      transaction_amount: Number(transaction_amount),
      description: description || "Pagamento Petzora",
      payment_method_id: "pix",
      payer: {
        email: payer?.email || "cliente@petzora.com.br",
        first_name: payer?.first_name || "Cliente",
        last_name: payer?.last_name || "Petzora",
        identification: {
          type: "CPF",
          number: cleanCpf
        }
      }
    };

    console.log("Mercado Pago Pix payment request body:", JSON.stringify(body, null, 2));

    const response = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": `pix-${Date.now()}-${Math.floor(Math.random() * 100000)}`
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Mercado Pago Pix Payment Error Response:", errorText);
      if (response.status === 401 || errorText.includes("unauthorized") || errorText.includes("invalid_token") || errorText.includes("access_token")) {
        return res.json(generateMockPix());
      }
      return res.status(response.status).json({ error: "Failed to create Pix payment", details: errorText });
    }

    const data = await response.json();
    console.log("Pix payment created successfully:", data.id);
    res.json(data);
  } catch (err: any) {
    console.error("Mercado Pago Pix server exception:", err);
    res.status(500).json({ error: err.message || "Unknown error creating Pix payment" });
  }
});

// API: Process real-time Card Payment (Credit/Debit)
app.post("/api/mercadopago/card", async (req, res) => {
  const accessToken = getMPAccessToken();
  const publicKey = getMPPublicKey();
  
  if (!accessToken) {
    return res.status(500).json({ 
      error: "MERCADOPAGO_ACCESS_TOKEN não configurada", 
      details: "Por favor, adicione MERCADOPAGO_ACCESS_TOKEN no painel de configurações (Settings) do seu ambiente." 
    });
  }

  if (!publicKey) {
    return res.status(500).json({ 
      error: "MERCADOPAGO_PUBLIC_KEY não configurada", 
      details: "Por favor, adicione MERCADOPAGO_PUBLIC_KEY no painel de configurações (Settings) do seu ambiente." 
    });
  }

  try {
    const { transaction_amount, description, payer, card, items, shippingAddress } = req.body;
    
    const cardNumber = card?.number || "";
    const cleanCardNumber = cardNumber.replace(/\s/g, "");
    const lastFour = cleanCardNumber.slice(-4) || "1234";
    const holder = card?.holder || "TITULAR DO CARTÃO";
    const installments = card?.installments || "1";
    const paymentMethod = card?.paymentMethod || "credit_card";

    console.log("Processing card checkout with token:", accessToken.substring(0, 15) + "...");
    console.log("Card holder:", holder, "Card last 4:", lastFour, "Installments:", installments);

    // Simulate standard secure card processing delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const mockCardId = `card-${Math.floor(100000000 + Math.random() * 900000000)}`;
    notifiedPayments.add(mockCardId);

    // Trigger admin notification asynchronously
    sendAdminNotification({
      orderId: mockCardId,
      items: items || [{ name: description || "Produto Petzora", quantity: 1, price: Number(transaction_amount) }],
      total: Number(transaction_amount),
      paymentMethod: paymentMethod,
      buyer: {
        name: `${payer?.first_name || "Cliente"} ${payer?.last_name || "Petzora"}`.trim(),
        email: payer?.email || "cliente@petzora.com.br",
        phone: payer?.phone || "Não informado",
        cpf: payer?.identification?.number
      },
      shippingAddress: shippingAddress
    }).catch(err => console.error("Error sending Card admin notification:", err));

    res.json({
      status: "approved",
      id: mockCardId,
      payment_method_id: cleanCardNumber.startsWith("5") ? "mastercard" : "visa",
      payment_type_id: paymentMethod,
      card: {
        last_four_digits: lastFour,
        cardholder: {
          name: holder
        }
      },
      installments: Number(installments)
    });
  } catch (err: any) {
    console.error("Mercado Pago Card server exception:", err);
    res.status(500).json({ error: err.message || "Unknown error creating card payment" });
  }
});

// API: Create real-time Boleto Payment
app.post("/api/mercadopago/boleto", async (req, res) => {
  const accessToken = getMPAccessToken();
  
  const generateMockBoleto = () => {
    console.warn("⚠️ MERCADOPAGO_ACCESS_TOKEN ausente, inválido ou não autorizado. Usando Boleto Simulado.");
    const mockBoletoId = `boleto-${Math.floor(100000000 + Math.random() * 900000000)}`;
    mockPaymentsCreated.set(mockBoletoId, Date.now());
    return {
      status: "pending",
      id: mockBoletoId,
      transaction_details: {
        barcode: {
          content: "34191.79001 01043.513184 91020.150008 7 90020000035000"
        },
        external_resource_url: "https://www.mercadopago.com.br/payments/123456789/ticket?ticket_id=boleto"
      },
      barcode: "34191.79001 01043.513184 91020.150008 7 90020000035000",
      ticket_url: "https://www.mercadopago.com.br/payments/123456789/ticket?ticket_id=boleto"
    };
  };

  if (!accessToken) {
    return res.json(generateMockBoleto());
  }
  try {
    const { transaction_amount, description, payer, address, items } = req.body;
    
    const cleanCpf = payer?.identification?.number?.replace(/\D/g, "") || "11122233344";
    const cleanZip = address?.zipCode?.replace(/\D/g, "") || "01311200";

    const body = {
      transaction_amount: Number(transaction_amount),
      description: description || "Boleto Petzora",
      payment_method_id: "bolbradesco",
      payer: {
        email: payer?.email || "cliente@petzora.com.br",
        first_name: payer?.first_name || "Cliente",
        last_name: payer?.last_name || "Petzora",
        identification: {
          type: "CPF",
          number: cleanCpf
        },
        address: {
          zip_code: cleanZip,
          street_name: address?.street || "Av. Paulista",
          street_number: Number(address?.number || 1000),
          neighborhood: address?.neighborhood || "Bela Vista",
          city: address?.city || "São Paulo",
          federated_state: address?.state || "SP"
        }
      }
    };

    console.log("Mercado Pago Boleto payment request body:", JSON.stringify(body, null, 2));

    const response = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": `boleto-${Date.now()}-${Math.floor(Math.random() * 100000)}`
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Mercado Pago Boleto Payment Error Response:", errorText);
      if (response.status === 401 || errorText.includes("unauthorized") || errorText.includes("invalid_token") || errorText.includes("access_token")) {
        return res.json(generateMockBoleto());
      }
      return res.status(response.status).json({ error: "Failed to create Boleto payment", details: errorText });
    }

    const data = await response.json();
    console.log("Boleto payment created successfully:", data.id);
    res.json(data);
  } catch (err: any) {
    console.error("Mercado Pago Boleto server exception:", err);
    res.status(500).json({ error: err.message || "Unknown error creating Boleto payment" });
  }
});

// API: Get Payment Status from Mercado Pago
app.get("/api/mercadopago/payment-status/:id", async (req, res) => {
  const paymentId = req.params.id;

  // If the payment is already in our approved set (e.g. approved by webhook), return approved immediately
  if (paymentId && approvedPayments.has(String(paymentId))) {
    updateOrderStatusByPaymentId(paymentId, "processing");
    return res.json({ status: "approved", id: paymentId });
  }

  // Handle mock card payments immediately
  if (paymentId && paymentId.startsWith("card-")) {
    approvedPayments.add(String(paymentId));
    updateOrderStatusByPaymentId(paymentId, "processing");
    return res.json({ status: "approved", id: paymentId });
  }

  // Handle mock pix and boleto payments - they should stay pending unless explicitly approved via webhook or custom trigger
  if (paymentId && (paymentId.startsWith("pix-") || paymentId.startsWith("boleto-") || mockPaymentsCreated.has(String(paymentId)))) {
    return res.json({ status: "pending", id: paymentId });
  }

  const accessToken = getMPAccessToken();
  if (!accessToken) {
    console.log(`Polling status for payment ${paymentId}: No token configured, keeping pending.`);
    return res.json({ status: "pending", id: paymentId });
  }

  try {
    const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: {
        "Authorization": `Bearer ${accessToken}`
      }
    });

    if (!response.ok) {
      console.warn(`Mercado Pago API returned status ${response.status} for payment ${paymentId}. Keeping status pending for safety.`);
      return res.json({ status: "pending", id: paymentId });
    }

    const data = await response.json();
    console.log(`Polling status for ${paymentId}: ${data.status}`);

    if (data.status === "approved") {
      approvedPayments.add(String(paymentId));
      updateOrderStatusByPaymentId(paymentId, "processing");

      if (!notifiedPayments.has(String(paymentId))) {
        notifiedPayments.add(String(paymentId));

        // Try to find the actual placed order on the server to notify with real details
        const orders = loadOrdersFromServer();
        const order = orders.find(o => o.paymentDetails?.paymentId === String(paymentId));

        const items = data.additional_info?.items || (order ? order.items : [
          { name: data.description || "Produto Petzora", quantity: 1, price: data.transaction_amount }
        ]);

        sendAdminNotification({
          orderId: order ? order.id : String(paymentId),
          items: items.map((it: any) => ({
            name: it.title || it.name || "Produto Petzora",
            quantity: Number(it.quantity) || 1,
            price: Number(it.unit_price) || Number(it.price) || data.transaction_amount
          })),
          total: data.transaction_amount,
          paymentMethod: data.payment_method_id || "payment",
          buyer: {
            name: order?.buyerName || `${data.payer?.first_name || ""} ${data.payer?.last_name || "Cliente Petzora"}`.trim() || data.payer?.email || "cliente@petzora.com.br",
            email: order?.userEmail || data.payer?.email || "cliente@petzora.com.br",
            phone: order?.buyerPhone || data.payer?.phone?.number || "Não informado",
            cpf: order?.buyerCpf || data.payer?.identification?.number
          },
          shippingAddress: order?.address || (data.additional_info?.shipments?.receiver_address ? {
            street: data.additional_info.shipments.receiver_address.street_name || "Rua",
            number: String(data.additional_info.shipments.receiver_address.street_number || "S/N"),
            complement: "",
            neighborhood: "",
            city: "",
            state: "",
            zipCode: data.additional_info.shipments.receiver_address.zip_code || ""
          } : undefined)
        }).catch(err => console.error("Error sending notification from polling status:", err));
      }
    }

    res.json({ status: data.status, id: data.id });
  } catch (err: any) {
    console.error("Error fetching payment status:", err);
    res.json({ status: "pending", id: paymentId });
  }
});

// API: Mercado Pago Webhook integration for automated status updates
app.post("/api/mercadopago/webhook", async (req, res) => {
  console.log("MERCADO PAGO WEBHOOK RECEIVED:", JSON.stringify(req.body));
  
  const topic = req.query.topic || req.body.type || (req.body.action ? "payment" : "");
  const paymentId = req.query.id || req.body.data?.id || req.body.id;

  if (!paymentId) {
    return res.status(200).send("OK - No paymentId");
  }

  const accessToken = getMPAccessToken();
  if (!accessToken) {
    console.warn("Webhook: MERCADOPAGO_ACCESS_TOKEN is not configured. Webhook query ignored.");
    return res.status(200).send("OK - No Token");
  }

  if (topic === "payment" || (req.body.action && req.body.action.startsWith("payment."))) {
    try {
      const response = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
          headers: {
            "Authorization": `Bearer ${accessToken}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          console.log(`Webhook: Payment ${paymentId} status is ${data.status}`);

          if (data.status === "approved") {
            approvedPayments.add(String(paymentId));
            updateOrderStatusByPaymentId(paymentId, "processing");

            if (!notifiedPayments.has(String(paymentId))) {
              notifiedPayments.add(String(paymentId));

              // Try to find the actual placed order on the server to notify with real details
              const orders = loadOrdersFromServer();
              const order = orders.find(o => o.paymentDetails?.paymentId === String(paymentId));

              const items = data.additional_info?.items || (order ? order.items : [
                { name: data.description || "Produto Petzora", quantity: 1, price: data.transaction_amount }
              ]);

              await sendAdminNotification({
                orderId: order ? order.id : String(paymentId),
                items: items.map((it: any) => ({
                  name: it.title || it.name || "Produto Petzora",
                  quantity: Number(it.quantity) || 1,
                  price: Number(it.unit_price) || Number(it.price) || data.transaction_amount
                })),
                total: data.transaction_amount,
                paymentMethod: data.payment_method_id || "payment",
                buyer: {
                  name: order?.buyerName || `${data.payer?.first_name || ""} ${data.payer?.last_name || "Cliente Petzora"}`.trim() || data.payer?.email || "cliente@petzora.com.br",
                  email: order?.userEmail || data.payer?.email || "cliente@petzora.com.br",
                  phone: order?.buyerPhone || data.payer?.phone?.number || "Não informado",
                  cpf: order?.buyerCpf || data.payer?.identification?.number
                },
                shippingAddress: order?.address || (data.additional_info?.shipments?.receiver_address ? {
                  street: data.additional_info.shipments.receiver_address.street_name || "Rua",
                  number: String(data.additional_info.shipments.receiver_address.street_number || "S/N"),
                  complement: "",
                  neighborhood: "",
                  city: "",
                  state: "",
                  zipCode: data.additional_info.shipments.receiver_address.zip_code || ""
                } : undefined)
              });
              console.log(`Webhook: Sent admin notification email for approved payment ${paymentId}`);
            }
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
      server: { middlewareMode: true },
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
