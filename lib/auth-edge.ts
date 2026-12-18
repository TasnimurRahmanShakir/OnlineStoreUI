import { jwtVerify, decodeJwt } from "jose";

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET environment variable must be configured (min 32 chars).");
  }
  return new TextEncoder().encode(secret);
}

export async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export function isTokenExpiring(token: string): boolean {
  try {
    const decoded = decodeJwt(token);
    if (!decoded.exp) return true;
    const now = Math.floor(Date.now() / 1000);
    return decoded.exp - now < 300;
  } catch {
    return true;
  }
}
