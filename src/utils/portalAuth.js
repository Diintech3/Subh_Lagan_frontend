/**
 * Per-portal token storage helper so SuperAdmin, Admin Portal,
 * Client Store Admin, and Customer sessions stay completely isolated across tabs.
 */
export const getPortalFromPath = (pathname = '') => {
  const path = (
    pathname || (typeof window !== 'undefined' ? window.location.pathname : '/')
  ).toLowerCase();

  if (path.startsWith('/superadmin')) return 'superadmin';
  if (path === '/admin/login' || path.startsWith('/admin-portal')) return 'admin';
  if (path.startsWith('/admin') || path.startsWith('/client')) return 'client';
  return 'customer';
};

export const getTokenKeyForPortal = (portal) => {
  switch (portal) {
    case 'superadmin':
      return 'sls_token_superadmin';
    case 'admin':
      return 'sls_token_admin';
    case 'client':
      return 'sls_token_client';
    default:
      return 'sls_token';
  }
};

export const getActiveToken = (portal) => {
  if (typeof window === 'undefined') return null;
  const resolved = portal || getPortalFromPath();
  return localStorage.getItem(getTokenKeyForPortal(resolved));
};

export const setActiveToken = (token, portal) => {
  if (typeof window === 'undefined') return;
  const resolved = portal || getPortalFromPath();
  localStorage.setItem(getTokenKeyForPortal(resolved), token);
};

export const removeActiveToken = (portal) => {
  if (typeof window === 'undefined') return;
  const resolved = portal || getPortalFromPath();
  localStorage.removeItem(getTokenKeyForPortal(resolved));
};
