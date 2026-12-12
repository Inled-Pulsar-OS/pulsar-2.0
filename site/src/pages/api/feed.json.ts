import type { APIRoute } from 'astro';
import { readFeed } from '../../lib/feed-store';
import { edgeCache, getEnv } from '../../lib/runtime';
import type { FeedDocument } from '../../lib/feed';

const DEFAULT_TTL = 600;

function cacheSeconds(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TTL;
}

export const GET: APIRoute = async ({ request }) => {
  const env = getEnv();
  const ttl = cacheSeconds(env?.FEED_CACHE_TTL);

  const cache = edgeCache();
  if (cache) {
    const hit = await cache.match(request);
    if (hit) return hit;
  }

  const feed: FeedDocument = await readFeed(env?.FEED);

  const response = new Response(JSON.stringify(feed), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=60, s-maxage=${ttl}, stale-while-revalidate=86400`,
    },
  });

  if (cache) {
    await cache.put(request, response.clone()).catch(() => undefined);
  }

  return response;
};
