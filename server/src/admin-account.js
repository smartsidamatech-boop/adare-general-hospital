export function assertAdminResetTarget(existing, resetOnly) {
  if (existing && existing.role_code !== 'super_admin') {
    throw new Error('That username belongs to a non-super-admin account.');
  }
  if (!existing && resetOnly) {
    throw new Error('No existing super-admin account matches this username; refusing to create one.');
  }
}

export function getStartupAdminResetConfig(env = process.env) {
  if (env.ADMIN_RESET_ON_START === undefined) return null;
  if (env.ADMIN_RESET_ON_START !== '1') {
    throw new Error('ADMIN_RESET_ON_START must be set to 1 to enable the one-time startup reset.');
  }
  if (env.NODE_ENV !== 'production') {
    throw new Error('The startup administrator reset is only available in production.');
  }
  if (env.ADMIN_RESET_ONLY !== '1') {
    throw new Error('ADMIN_RESET_ONLY=1 is required; this operation never creates accounts.');
  }
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be supplied by the production environment.');
  }

  const { ADMIN_USERNAME: username, ADMIN_PASSWORD: password } = env;
  if (!username || username.length < 2 || username.length > 60) {
    throw new Error('Set ADMIN_USERNAME to a value between 2 and 60 characters.');
  }
  if (!password || password.length < 10 || password.length > 200) {
    throw new Error('Set ADMIN_PASSWORD to a value between 10 and 200 characters.');
  }

  return { username, password };
}
