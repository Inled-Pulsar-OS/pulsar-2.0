/**
 * Feed contract shared by the bot (writer) and the site (reader).
 * Keep in sync with /2.0/bot/src/domain/FeedDocument.ts.
 */

export type MediaKind = 'image' | 'video';

export interface FeedMedia {
  /** Discord attachment id. */
  id: string;
  kind: MediaKind;
  /** Original cdn.discordapp.com URL. Signed, may expire. */
  url: string;
  contentType: string;
  width: number | null;
  height: number | null;
  /** Thumbnail URL for videos, when Discord provides one. */
  poster: string | null;
  filename: string;
}

export interface FeedEntry {
  /** Discord message id. */
  id: string;
  guildId: string;
  channelId: string;
  messageId: string;
  caption: string;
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

export const DEFAULT_STATUS_TEXT = 'Pulsar OS 2.0 is under active development.';

export const EMPTY_FEED: FeedDocument = {
  version: 1,
  updatedAt: new Date(0).toISOString(),
  status: { text: DEFAULT_STATUS_TEXT, updatedAt: null },
  entries: [],
};

export function isFeedDocument(value: unknown): value is FeedDocument {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<FeedDocument>;
  return candidate.version === 1 && Array.isArray(candidate.entries);
}

/** Stable, cacheable media URL served by this site (never the raw CDN URL). */
export function mediaSrc(entry: Pick<FeedEntry, 'channelId' | 'messageId'>, media: Pick<FeedMedia, 'id'>): string {
  return `/api/media/${entry.channelId}/${entry.messageId}/${media.id}`;
}

export function discordMessageUrl(entry: Pick<FeedEntry, 'guildId' | 'channelId' | 'messageId'>): string {
  return `https://discord.com/channels/${entry.guildId}/${entry.channelId}/${entry.messageId}`;
}

export function aspectRatio(media: Pick<FeedMedia, 'width' | 'height'>): string {
  if (!media.width || !media.height) return '16 / 9';
  const ratio = media.width / media.height;
  if (ratio > 2.4) return '2.4 / 1';
  if (ratio < 0.5) return '1 / 2.4';
  return `${media.width} / ${media.height}`;
}
