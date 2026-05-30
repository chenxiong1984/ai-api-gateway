const REQUIRED_VARIABLES = ['DATABASE_URL', 'REDIS_URL', 'JWT_SECRET', 'API_KEY_HASH_SECRET'] as const;
const PROVIDER_SECRET_VARIABLES = ['PROVIDER_SECRET_KEY', 'PROVIDER_KEY_ENCRYPTION_SECRET'] as const;

export function validateEnvironment(env: Record<string, unknown>): Record<string, unknown> {
  const configured = (name: string) => typeof env[name] === 'string' && Boolean((env[name] as string).trim());
  const missing: string[] = REQUIRED_VARIABLES.filter((name) => !configured(name));
  if (!PROVIDER_SECRET_VARIABLES.some(configured)) {
    missing.push('PROVIDER_SECRET_KEY or PROVIDER_KEY_ENCRYPTION_SECRET');
  }
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. Configure them before starting the API.`);
  }
  return env;
}
