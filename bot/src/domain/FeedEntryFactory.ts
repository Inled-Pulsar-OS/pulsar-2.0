import { MAX_CAPTION_LENGTH, type FeedEntry, type FeedMedia } from './FeedDocument';
import { toFeedMedia, type DiscordAttachmentLike } from './MediaAttachment';

export interface DiscordEmbedImageLike {
  url?: string | null;
  proxy_url?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface DiscordEmbedLike {
  image?: DiscordEmbedImageLike | null;
  thumbnail?: DiscordEmbedImageLike | null;
  video?: DiscordEmbedImageLike | null;
}

export interface DiscordAuthorLike {
  id: string;
  username: string;
  global_name?: string | null;
  avatar?: string | null;
}

export interface DiscordMessageLike {
  id: string;
  channel_id: string;
  guild_id?: string | null;
  content: string;
  timestamp: string;
  author: DiscordAuthorLike;
  attachments?: DiscordAttachmentLike[];
  embeds?: DiscordEmbedLike[];
}

const MENTION = /<@[!&]?\d+>/g;
const WHITESPACE = /\s+/g;

export function avatarUrl(author: DiscordAuthorLike): string | null {
  if (!author.avatar) return null;
  const extension = author.avatar.startsWith('a_') ? 'gif' : 'png';
  return `https://cdn.discordapp.com/avatars/${author.id}/${author.avatar}.${extension}?size=64`;
}

export function cleanCaption(content: string): string {
  return content
    .replace(MENTION, ' ')
    .replace(WHITESPACE, ' ')
    .trim()
    .slice(0, MAX_CAPTION_LENGTH);
}

function fromEmbeds(embeds: DiscordEmbedLike[] | undefined): FeedMedia[] {
  const media: FeedMedia[] = [];

  for (const [index, embed] of (embeds ?? []).entries()) {
    const source = embed.video ?? embed.image;
    if (!source?.url) continue;

    media.push({
      id: `embed-${index}-${hash(source.url)}`,
      kind: embed.video ? 'video' : 'image',
      url: source.url,
      contentType: embed.video ? 'video/mp4' : 'image/png',
      width: source.width ?? null,
      height: source.height ?? null,
      poster: embed.image?.proxy_url ?? null,
      filename: embed.video ? 'embed-video' : 'embed-image',
    });
  }

  return media;
}

function hash(value: string): string {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) | 0;
  }
  return Math.abs(result).toString(36);
}

/** Returns null when the message has no renderable media. */
export function buildFeedEntry(
  message: DiscordMessageLike,
  now: Date = new Date(),
  title?: string,
): FeedEntry | null {
  const media = [
    ...(message.attachments ?? []).map(toFeedMedia).filter((item): item is FeedMedia => item !== null),
    ...fromEmbeds(message.embeds),
  ];

  if (media.length === 0) return null;

  return {
    id: message.id,
    guildId: message.guild_id ?? '',
    channelId: message.channel_id,
    messageId: message.id,
    caption: cleanCaption(message.content),
    ...(title && title.trim() ? { title: title.trim() } : {}),
    author: {
      id: message.author.id,
      name: message.author.global_name || message.author.username,
      avatar: avatarUrl(message.author),
    },
    createdAt: message.timestamp,
    publishedAt: now.toISOString(),
    media,
  };
}
