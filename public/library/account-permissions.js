export function hasPermission(user, permission) {
  if (user?.role !== 'admin') return false;
  // Older account services returned a role without an explicit grant list.
  return Array.isArray(user.permissions) ? user.permissions.includes(permission) : user.permissions === undefined;
}
