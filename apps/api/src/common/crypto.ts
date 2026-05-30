import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'crypto';

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function apiKeyHash(value: string): string {
  return createHmac('sha256', process.env.API_KEY_HASH_SECRET || 'development-only-api-key-hash-secret').update(value).digest('hex');
}

export function createLiveApiKey(): string {
  return `sk-live-${randomBytes(12).toString('hex')}`;
}

function providerSecretKey(): Buffer {
  return createHash('sha256').update(process.env.PROVIDER_KEY_ENCRYPTION_SECRET || process.env.PROVIDER_SECRET_KEY || process.env.JWT_SECRET || 'development-only-provider-secret').digest();
}

export function encryptProviderSecret(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', providerSecretKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return `enc:v1:${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptProviderSecret(value: string): string {
  if (!value.startsWith('enc:v1:')) return value;
  const [, , iv, authTag, encrypted] = value.split(':');
  const decipher = createDecipheriv('aes-256-gcm', providerSecretKey(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(authTag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(encrypted, 'base64')), decipher.final()]).toString('utf8');
}

export function maskProviderSecret(value: string | null): string | null {
  if (!value) return null;
  const plain = decryptProviderSecret(value);
  return plain.length <= 4 ? '****' : `${plain.slice(0, Math.min(3, plain.length - 4))}****${plain.slice(-4)}`;
}
