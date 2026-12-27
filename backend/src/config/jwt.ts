/**
 * JWT Configuration
 *
 * Centralizes JWT secret management to ensure consistent handling
 * across all authentication code paths.
 *
 * Security Model:
 * - Access tokens: Short-lived (15 minutes), stored in memory on frontend
 * - Refresh tokens: Long-lived (7 days), stored in httpOnly cookies
 * - This protects against XSS attacks as JavaScript cannot access httpOnly cookies
 */

// JWT_SECRET is REQUIRED - application should fail fast if not set
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is required');
  console.error('Generate one with: openssl rand -base64 32');
  process.exit(1);
}

if (JWT_SECRET.length < 32) {
  console.error('FATAL: JWT_SECRET must be at least 32 characters');
  process.exit(1);
}

// Use separate refresh token secret if provided, otherwise use main secret
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || JWT_SECRET;

export const jwtConfig = {
  secret: JWT_SECRET as string,
  refreshSecret: REFRESH_TOKEN_SECRET as string,
  accessTokenExpiresIn: '15m',      // Short-lived access token
  refreshTokenExpiresIn: '7d',       // Long-lived refresh token
  // Legacy support - will be removed after migration
  expiresIn: '24h',
} as const;

// Get cookie domain from FRONTEND_URL or default to undefined (current domain only)
const getCookieDomain = (): string | undefined => {
  const frontendUrl = process.env.FRONTEND_URL;
  console.log('[JWT Config] FRONTEND_URL:', frontendUrl);

  if (!frontendUrl) {
    console.log('[JWT Config] No FRONTEND_URL, cookie domain will be undefined');
    return undefined;
  }

  try {
    const url = new URL(frontendUrl);
    const hostname = url.hostname;

    // IP addresses cannot have a domain cookie attribute — let the browser use the default
    if (/^[\d.]+$/.test(hostname) || hostname === 'localhost') {
      console.log('[JWT Config] IP/localhost detected, cookie domain will be undefined');
      return undefined;
    }

    // For named domains (e.g. api.essi.studio) set domain to .essi.studio so the
    // cookie is shared across subdomains
    const parts = hostname.split('.');
    if (parts.length >= 2) {
      const domain = '.' + parts.slice(-2).join('.');
      console.log('[JWT Config] Cookie domain set to:', domain);
      return domain;
    }

    console.log('[JWT Config] Could not parse domain from hostname:', hostname);
    return undefined;
  } catch (e) {
    console.log('[JWT Config] Error parsing FRONTEND_URL:', e);
    return undefined;
  }
};

// Cookie configuration for refresh tokens
// COOKIE_SECURE can be set to "false" to allow HTTP (e.g. local network access without TLS)
const cookieSecure = process.env.COOKIE_SECURE !== undefined
  ? process.env.COOKIE_SECURE !== 'false'
  : process.env.NODE_ENV === 'production';

const cookieDomain = getCookieDomain();
export const cookieConfig = {
  httpOnly: true,
  secure: cookieSecure,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 days
  domain: cookieDomain,
} as const;

console.log('[JWT Config] Full cookie config:', JSON.stringify(cookieConfig, null, 2));
