import crypto from "crypto";

// Small signed and sealed values for cookies and redirects, keyed by
// AUTH_SECRET. `purpose` keeps a value made for one use from passing in another.

function key(purpose: string): Buffer {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return crypto.createHmac("sha256", secret).update(`meet:${purpose}`).digest();
}

const now = () => Math.floor(Date.now() / 1000);

/** Readable by the holder, but not changeable. Expires after `seconds`. */
export function sign(purpose: string, data: object, seconds: number): string {
  const body = Buffer.from(JSON.stringify({ d: data, e: now() + seconds })).toString("base64url");
  const mac = crypto.createHmac("sha256", key(purpose)).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export function verify<T>(purpose: string, value: string | null | undefined): T | null {
  const [body, mac, extra] = (value ?? "").split(".");
  if (!body || !mac || extra !== undefined) return null;
  const expected = crypto.createHmac("sha256", key(purpose)).update(body).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  return open<T>(Buffer.from(body, "base64url").toString("utf8"));
}

/** Neither readable nor changeable by the holder. Expires after `seconds`. */
export function seal(purpose: string, data: object, seconds: number): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(purpose), iv);
  const text = Buffer.concat([c.update(JSON.stringify({ d: data, e: now() + seconds })), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), text]).toString("base64url");
}

export function unseal<T>(purpose: string, value: string | null | undefined): T | null {
  try {
    const raw = Buffer.from(value ?? "", "base64url");
    if (raw.length < 29) return null;
    const c = crypto.createDecipheriv("aes-256-gcm", key(purpose), raw.subarray(0, 12), {
      authTagLength: 16,
    });
    c.setAuthTag(raw.subarray(12, 28));
    return open<T>(Buffer.concat([c.update(raw.subarray(28)), c.final()]).toString("utf8"));
  } catch {
    return null;
  }
}

function open<T>(json: string): T | null {
  try {
    const { d, e } = JSON.parse(json) as { d: T; e: number };
    return e > now() ? d : null;
  } catch {
    return null;
  }
}
