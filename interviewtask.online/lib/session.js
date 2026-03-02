import { createHmac, timingSafeEqual } from "crypto";

const SESSION_COOKIE_NAME = "it_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12;

function getSessionSecret() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error("Please define NEXTAUTH_SECRET in environment variables.");
  }
  return secret;
}

function base64UrlEncode(value) {
  return Buffer.from(value)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = 4 - (normalized.length % 4 || 4);
  return Buffer.from(normalized + "=".repeat(padding), "base64").toString("utf8");
}

function signRaw(value, secret) {
  return createHmac("sha256", secret)
    .update(value)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export function createSessionToken(userPayload) {
  const secret = getSessionSecret();
  const now = Math.floor(Date.now() / 1000);

  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      ...userPayload,
      iat: now,
      exp: now + SESSION_MAX_AGE_SECONDS
    })
  );

  const unsigned = `${header}.${payload}`;
  const signature = signRaw(unsigned, secret);

  return `${unsigned}.${signature}`;
}

export function readSessionToken(token) {
  if (!token || typeof token !== "string") return null;

  const secret = getSessionSecret();
  const parts = token.split(".");

  if (parts.length !== 3) return null;

  const [header, payload, signature] = parts;
  const unsigned = `${header}.${payload}`;
  const expectedSignature = signRaw(unsigned, secret);

  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (signatureBuffer.length !== expectedBuffer.length) return null;
  if (!timingSafeEqual(signatureBuffer, expectedBuffer)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(payload));
    const now = Math.floor(Date.now() / 1000);

    if (!parsed.exp || parsed.exp <= now) {
      return null;
    }

    return {
      userId: parsed.userId,
      role: parsed.role,
      name: parsed.name,
      email: parsed.email,
      internId: parsed.internId || null
    };
  } catch {
    return null;
  }
}

export function setSessionCookie(response, userPayload) {
  const token = createSessionToken(userPayload);

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS
  });

  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0)
  });

  return response;
}

export function getSessionFromRequest(request) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  return readSessionToken(token);
}

export function getSessionFromCookieStore(cookieStore) {
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return readSessionToken(token);
}
