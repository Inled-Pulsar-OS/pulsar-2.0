import { env } from 'cloudflare:workers';

/** Cloudflare bindings for the current Worker. */
export function getEnv(): Env {
  return env as unknown as Env;
}

/** Cache API handle, when the runtime provides one. */
export function edgeCache(): Cache | undefined {
  if (typeof caches === 'undefined') return undefined;
  return (caches as CacheStorage & { default?: Cache }).default;
}
