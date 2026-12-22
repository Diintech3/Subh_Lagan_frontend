export const getT2Link = (store, isBoutiqueStore, path = '/') => {
  if (!isBoutiqueStore || !store?.slug) return path;
  if (path === '/') return `/store/${store.slug}`;
  if (path.startsWith('/shop')) {
    return path.includes('?')
      ? `/store/${store.slug}/shop${path.substring(5)}`
      : `/store/${store.slug}/shop`;
  }
  if (path.startsWith('/product/')) {
    return `/store/${store.slug}${path}`;
  }
  if (path === '/about' || path === '/contact') {
    return `/store/${store.slug}${path}`;
  }
  return path;
};
