import { EMPTY_FEED, isFeedDocument, type FeedDocument } from './feed';

export const FEED_KEY = 'feed:v1';

export interface KvLike {
  get(key: string): Promise<string | null>;
}

/**
 * Reads the single feed snapshot from KV.
 * One key, one read on cache miss. The caller caches the result at the edge.
 */
export async function readFeed(kv: KvLike | undefined): Promise<FeedDocument> {
  if (!kv) return EMPTY_FEED;

  try {
    const raw = await kv.get(FEED_KEY);
    if (!raw) return EMPTY_FEED;

    const parsed: unknown = JSON.parse(raw);
    return isFeedDocument(parsed) ? parsed : EMPTY_FEED;
  } catch (error) {
    console.error('[feed-store] could not read feed', error);
    return EMPTY_FEED;
  }
}
