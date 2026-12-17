import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const DEMO_COOKIE = "ts_demo_session";
const MAX_AGE = 60 * 60 * 24 * 7;

function secret() {
  return process.env.DEMO_SESSION_SECRET || "local-demo-secret-change-me";
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createDemoToken(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `${userId}.${exp}`;
  return { token: `${payload}.${sign(payload)}`, maxAge: MAX_AGE };
}

export function verifyDemoToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, exp, sig] = parts;
  const expected = Buffer.from(sign(`${userId}.${exp}`));
  const actual = Buffer.from(sig);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return userId;
}

export function signValue(value: string) {
  return sign(value);
}
