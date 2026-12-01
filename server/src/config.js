// Adare Platform — server configuration (env-driven; see .env.example)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const i = t.indexOf('=');
    if (i > 0 && !process.env[t.slice(0, i)]) process.env[t.slice(0, i)] = t.slice(i + 1);
  }
}

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || '',
  databaseSchema: process.env.DATABASE_SCHEMA || '',
  jwtSecret: process.env.JWT_SECRET || '',
  refreshSecret: process.env.REFRESH_TOKEN_SECRET || '',
  accessTtl: process.env.ACCESS_TTL || '15m',
  refreshTtlDays: Number(process.env.REFRESH_TTL_DAYS || 14),
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, '..', 'storage', 'uploads'),
  privateDir: process.env.PRIVATE_DIR || path.join(__dirname, '..', 'storage', 'private'),
  passportEncryptionKey: process.env.PASSPORT_ENCRYPTION_KEY || '',
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024),
  loginMaxFails: Number(process.env.LOGIN_MAX_FAILS || 5),
  loginLockMinutes: Number(process.env.LOGIN_LOCK_MINUTES || 15),
  secureCookies: process.env.SECURE_COOKIES === '1',
  // One-click demo role logins are opt-in for local testing only.
  // Set DEMO_MODE=1 to explicitly enable them.
  demoMode: process.env.DEMO_MODE !== undefined
    ? process.env.DEMO_MODE === '1'
    : false,
  // Provider integrations — empty means NOT CONFIGURED (never simulated)
  smsProvider: process.env.SMS_PROVIDER || '',
  smsApiKey: process.env.SMS_API_KEY || '',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpSecure: ['1', 'true'].includes((process.env.SMTP_SECURE || '').toLowerCase()),
  smtpUser: process.env.SMTP_USER || 'appointments@adaregeneralhospital.com',
  smtpPassword: process.env.SMTP_PASSWORD || '',
  smtpFrom: process.env.SMTP_FROM || 'appointments@adaregeneralhospital.com',
  adminPasswordResetEmail: process.env.ADMIN_PASSWORD_RESET_EMAIL || 'smartsidama.tech@gmail.com',
  adminPasswordResetUsername: process.env.ADMIN_PASSWORD_RESET_USERNAME || 'Admin',
  publicBaseUrl: process.env.PUBLIC_BASE_URL || 'https://adaregeneralhospital.com',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  paymentProvider: process.env.PAYMENT_PROVIDER || '',
  paymentApiKey: process.env.PAYMENT_API_KEY || '',
  dhis2BaseUrl: process.env.DHIS2_BASE_URL || 'https://tbh.ephi.gov.et/api',
  dhis2DataSetUid: process.env.DHIS2_DATASET_UID || '',
  dhis2OrgUnitUid: process.env.DHIS2_ORG_UNIT_UID || '',
  dhis2DataElements: {
    vaccinationActivity: process.env.DHIS2_DE_VACCINATION_ACTIVITY || '',
    dosesAdministered: process.env.DHIS2_DE_DOSES_ADMINISTERED || '',
    dosesWasted: process.env.DHIS2_DE_DOSES_WASTED || '',
    adverseEvents: process.env.DHIS2_DE_ADVERSE_EVENTS || '',
  },
  dhis2Username: process.env.DHIS2_USERNAME || '',
  dhis2Password: process.env.DHIS2_PASSWORD || '',
  dhis2AccessToken: process.env.DHIS2_ACCESS_TOKEN || '',
};

export function validateConfig() {
  if (config.databaseSchema && !/^[a-z_][a-z0-9_]*$/.test(config.databaseSchema)) {
    throw new Error('DATABASE_SCHEMA must be a lowercase PostgreSQL identifier.');
  }

  const required = [
    ['DATABASE_URL', config.databaseUrl],
    ['JWT_SECRET', config.jwtSecret],
    ['REFRESH_TOKEN_SECRET', config.refreshSecret],
  ];
  const missing = required
    .filter(([, value]) => !value || value.includes('CHANGE-ME'))
    .map(([name]) => name);
  const weakSecrets = required.slice(1)
    .filter(([, value]) => value.length < 32)
    .map(([name]) => name);
  const invalid = [...missing, ...weakSecrets.filter(name => !missing.includes(name))];
  if (invalid.length) {
    throw new Error(`Configure valid server environment values for: ${invalid.join(', ')}. Copy server/.env.example and replace its placeholders.`);
  }
}
