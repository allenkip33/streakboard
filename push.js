// Web Push with Node's built-in crypto only (RFC 8291 encryption, RFC 8292 VAPID).
import crypto from 'node:crypto';

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const unb64 = (s) => Buffer.from(s, 'base64url');
const hkdf = (salt, ikm, info, len) => Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, len));

export function createVapidKeys() {
  const ec = crypto.createECDH('prime256v1');
  ec.generateKeys();
  // Pad to 32 bytes: getPrivateKey() can drop leading zeros.
  const priv = Buffer.concat([Buffer.alloc(32), ec.getPrivateKey()]).subarray(-32);
  return { publicKey: b64(ec.getPublicKey()), privateKey: b64(priv) };
}

export function vapidHeader(endpoint, keys, subject, now = Date.now()) {
  const pub = unb64(keys.publicKey);
  const key = crypto.createPrivateKey({
    format: 'jwk',
    key: { kty: 'EC', crv: 'P-256', d: keys.privateKey, x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33, 65)) },
  });
  const head = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const body = b64(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 3600,
    sub: subject,
  }));
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${head}.${body}.${b64(sig)}, k=${keys.publicKey}`;
}

// `fixed` lets the test supply the RFC's salt and key; never pass it in production.
export function encrypt(plaintext, sub, fixed = {}) {
  const uaPublic = unb64(sub.keys.p256dh);
  const auth = unb64(sub.keys.auth);
  const ec = crypto.createECDH('prime256v1');
  if (fixed.privateKey) ec.setPrivateKey(unb64(fixed.privateKey)); else ec.generateKeys();
  const asPublic = ec.getPublicKey();
  const salt = fixed.salt ? unb64(fixed.salt) : crypto.randomBytes(16);
  const info = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = hkdf(auth, ec.computeSecret(uaPublic), info, 32);
  const cek = hkdf(salt, ikm, 'Content-Encoding: aes128gcm\0', 16);
  const nonce = hkdf(salt, ikm, 'Content-Encoding: nonce\0', 12);
  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const sealed = Buffer.concat([cipher.update(plaintext), cipher.update(Buffer.from([2])), cipher.final(), cipher.getAuthTag()]);
  const header = Buffer.alloc(21);
  salt.copy(header);
  header.writeUInt32BE(4096, 16);
  header[20] = asPublic.length;
  return Buffer.concat([header, asPublic, sealed]);
}

export async function sendPush(sub, payload, keys, subject) {
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: vapidHeader(sub.endpoint, keys, subject),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '7200',
      Urgency: 'high',
    },
    body: encrypt(JSON.stringify(payload), sub),
  });
  await res.arrayBuffer().catch(() => {});
  return res.status;
}
