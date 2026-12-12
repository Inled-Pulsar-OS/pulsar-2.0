/// <reference types="astro/client" />

declare module 'cloudflare:workers' {
  export const env: never;
}

interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}

interface Env {
  FEED: KVNamespaceLike;
  DISCORD_BOT_TOKEN?: string;
  FEED_CACHE_TTL?: string;
  MEDIA_CACHE_TTL?: string;
}
