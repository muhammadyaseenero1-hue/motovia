import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "driveora_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 8;

export function isAdminAuthConfigured() {
  return Boolean(process.env.MOTOVIA_ADMIN_PASSWORD && process.env.MOTOVIA_ADMIN_PASSWORD.length >= 14 && process.env.MOTOVIA_ADMIN_SESSION_SECRET && process.env.MOTOVIA_ADMIN_SESSION_SECRET.length >= 32);
}

function equalSecret(left: string, right: string) {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

function signature(expires: string) {
  const secret = process.env.MOTOVIA_ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("Admin session secret is not configured.");
  return createHmac("sha256", secret).update(expires).digest("base64url");
}

export function verifyAdminPassword(password: string) {
  const expected = process.env.MOTOVIA_ADMIN_PASSWORD;
  if (!isAdminAuthConfigured() || !expected) return false;
  return equalSecret(password, expected);
}

export function createAdminSession() {
  const expires = String(Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS);
  return { value: `${expires}.${signature(expires)}`, maxAge: SESSION_TTL_SECONDS };
}

export function isValidAdminSession(value?: string) {
  if (!value || !isAdminAuthConfigured()) return false;
  const separator = value.indexOf(".");
  if (separator < 1) return false;
  const expires = value.slice(0, separator);
  const suppliedSignature = value.slice(separator + 1);
  if (!/^\d+$/.test(expires) || Number(expires) <= Math.floor(Date.now() / 1000)) return false;
  try {
    return equalSecret(suppliedSignature, signature(expires));
  } catch {
    return false;
  }
}
