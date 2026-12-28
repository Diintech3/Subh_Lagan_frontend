import { categoryApi } from '../../../../services/api.js';

let cachedCategories = null;
let cachedAt = 0;
let inflightPromise = null;
const CACHE_TTL_MS = 20 * 1000; // 20 seconds so newly added sub-categories appear quickly

export const invalidateT2CategoriesCache = () => {
  cachedCategories = null;
  cachedAt = 0;
};

/**
 * Shared in-memory cache + in-flight de-duplication for active categories.
 * Prevents T2Header, T2Footer, T2Home, and T2Shop from firing 3-4 duplicate
 * GET /api/categories requests on the same page load.
 */
export const getCachedT2Categories = async ({ force = false } = {}) => {
  const now = Date.now();
  if (!force && cachedCategories && now - cachedAt < CACHE_TTL_MS) {
    return cachedCategories;
  }

  if (inflightPromise && !force) {
    return inflightPromise;
  }

  inflightPromise = categoryApi
    .getCategories()
    .then((res) => {
      if (res?.success && Array.isArray(res.categories)) {
        cachedCategories = res.categories.filter((c) => c.status !== 'inactive');
        cachedAt = Date.now();
        return cachedCategories;
      }
      return cachedCategories || [];
    })
    .catch(() => cachedCategories || [])
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
};
