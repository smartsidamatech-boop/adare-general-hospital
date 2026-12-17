export function assertAdminResetTarget(existing, resetOnly) {
  if (existing && existing.role_code !== 'super_admin') {
    throw new Error('That username belongs to a non-super-admin account; choose a different username.');
  }
  if (!existing && resetOnly) {
    throw new Error('No existing super-admin account matches this username; refusing to create one.');
  }
}
