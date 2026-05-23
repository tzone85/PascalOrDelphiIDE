import { LRUCache } from 'lru-cache';

export const compileCache = new LRUCache({
  max: 200,
  ttl: 30 * 60 * 1000,
});

export const fpcCheckCache = new LRUCache({
  max: 1,
  ttl: 5 * 60 * 1000,
});

export const rateBuckets = new LRUCache({
  max: 10_000,
  ttl: 60 * 1000,
});

export function resetAllCaches() {
  compileCache.clear();
  fpcCheckCache.clear();
  rateBuckets.clear();
}
