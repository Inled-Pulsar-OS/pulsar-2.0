import type { FeedMedia, MediaKind } from './FeedDocument';

export interface DiscordAttachmentLike {
  id: string;
  url: string;
  proxy_url?: string | null;
  content_type?: string | null;
  width?: number | null;
  height?: number | null;
  filename?: string | null;
}

const VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v|mkv)$/i;
const IMAGE_EXTENSIONS = /\.(png|jpe?g|gif|webp|avif)$/i;

export function classify(attachment: DiscordAttachmentLike): MediaKind | null {
  const type = attachment.content_type ?? '';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('image/')) return 'image';

  const name = attachment.filename ?? '';
  if (VIDEO_EXTENSIONS.test(name)) return 'video';
  if (IMAGE_EXTENSIONS.test(name)) return 'image';

  return null;
}

/** Returns null for attachments the site cannot render (audio, files, archives). */
export function toFeedMedia(attachment: DiscordAttachmentLike): FeedMedia | null {
  const kind = classify(attachment);
  if (!kind) return null;

  return {
    id: attachment.id,
    kind,
    url: attachment.url,
    contentType: attachment.content_type ?? (kind === 'video' ? 'video/mp4' : 'image/png'),
    width: attachment.width ?? null,
    height: attachment.height ?? null,
    poster: null,
    filename: attachment.filename ?? `${attachment.id}`,
  };
}
