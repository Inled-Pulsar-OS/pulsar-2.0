export type MediaKind = 'image' | 'video';

export interface FeedMedia {
  id: string;
  kind: MediaKind;
  url: string;
  contentType: string;
  width: number | null;
  height: number | null;
  poster: string | null;
  filename: string;
}

export interface FeedEntry {
  id: string;
  guildId: string;
  channelId: string;
  messageId: string;
  caption: string;
  /** Optional title typed by the publisher. */
  title?: string;
  author: { id: string; name: string; avatar: string | null };
  createdAt: string;
  publishedAt: string;
  media: FeedMedia[];
}

export interface FeedStatus {
  text: string;
  updatedAt: string | null;
}

export interface FeedDocument {
  version: 1;
  updatedAt: string;
  status: FeedStatus;
  entries: FeedEntry[];
}

export const FEED_VERSION = 1;
export const MAX_ENTRIES = 200;
export const MAX_CAPTION_LENGTH = 200;
export const DEFAULT_STATUS_TEXT = 'Pulsar OS 2.0 is under active development.';

export function emptyFeed(now: Date = new Date()): FeedDocument {
  return {
    version: FEED_VERSION,
    updatedAt: now.toISOString(),
    status: { text: DEFAULT_STATUS_TEXT, updatedAt: null },
    entries: [],
  };
}

export function isFeedDocument(value: unknown): value is FeedDocument {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<FeedDocument>;
  return (
    candidate.version === FEED_VERSION &&
    Array.isArray(candidate.entries) &&
    typeof candidate.status === 'object' &&
    candidate.status !== null
  );
}

/** Accepts any stored JSON and returns a document the site can render. */
export function normalizeFeed(value: unknown, now: Date = new Date()): FeedDocument {
  if (!isFeedDocument(value)) return emptyFeed(now);

  return {
    version: FEED_VERSION,
    updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : now.toISOString(),
    status: {
      text: typeof value.status.text === 'string' && value.status.text.trim() ? value.status.text : DEFAULT_STATUS_TEXT,
      updatedAt: typeof value.status.updatedAt === 'string' ? value.status.updatedAt : null,
    },
    entries: value.entries.filter((entry): entry is FeedEntry => typeof entry?.id === 'string' && Array.isArray(entry.media)),
  };
}
