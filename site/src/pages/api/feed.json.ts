import type { APIRoute } from 'astro';
import { readFeed } from '../../lib/feed-store';
import { getEnv } from '../../lib/runtime';
import type { FeedDocument } from '../../lib/feed';

export const GET: APIRoute = async () => {
  const env = getEnv();
  const feed: FeedDocument = await readFeed(env?.FEED);

  return new Response(JSON.stringify(feed), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store, must-revalidate',
    },
  });
};
