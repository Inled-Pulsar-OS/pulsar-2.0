import type { APIRoute } from 'astro';
import { edgeCache, getEnv } from '../../../lib/runtime';

const SNOWFLAKE = /^\d{5,25}$/;
const DEFAULT_TTL = 43_200;
const DISCORD_API = 'https://discord.com/api/v10';

interface DiscordAttachment {
  id: string;
  url: string;
  proxy_url: string;
  content_type?: string;
}

interface DiscordMessage {
  attachments?: DiscordAttachment[];
}

function cacheSeconds(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TTL;
}

function bad(message: string, status: number): Response {
  return new Response(message, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}

/**
 * GET /api/media/:channelId/:messageId/:attachmentId
 *
 * Discord CDN links expire (~24h), so we never expose them. Instead this route
 * resolves the attachment again through the Discord API and redirects to a
 * freshly signed URL. The redirect is cached at the edge, so one Discord API
 * call per attachment per cache window. No database reads, no storage.
 */
export const GET: APIRoute = async ({ params, request }) => {
  const [channelId, messageId, attachmentId] = (params.parts ?? '').split('/').filter(Boolean);

  if (!SNOWFLAKE.test(channelId ?? '') || !SNOWFLAKE.test(messageId ?? '') || !SNOWFLAKE.test(attachmentId ?? '')) {
    return bad('Invalid media path.', 400);
  }

  const cache = edgeCache();
  if (cache) {
    const hit = await cache.match(request);
    if (hit) return hit;
  }

  const env = getEnv();
  const token = env?.DISCORD_BOT_TOKEN;

  if (!token) {
    return bad('Media proxy is not configured.', 503);
  }

  let message: DiscordMessage;
  try {
    const upstream = await fetch(`${DISCORD_API}/channels/${channelId}/messages/${messageId}`, {
      headers: { authorization: `Bot ${token}` },
    });

    if (!upstream.ok) {
      return bad(`Discord returned ${upstream.status}.`, upstream.status === 404 ? 404 : 502);
    }

    message = (await upstream.json()) as DiscordMessage;
  } catch {
    return bad('Discord is unreachable.', 502);
  }

  const attachment = message.attachments?.find((item) => item.id === attachmentId);
  if (!attachment) {
    return bad('Attachment not found on that message.', 404);
  }

  const ttl = cacheSeconds(env?.MEDIA_CACHE_TTL);
  const target = attachment.content_type?.startsWith('video/') || attachment.content_type?.startsWith('audio/')
    ? attachment.url
    : attachment.proxy_url || attachment.url;

  const response = new Response(null, {
    status: 302,
    headers: {
      location: target,
      'cache-control': `public, max-age=${ttl}, s-maxage=${ttl}`,
    },
  });

  if (cache) {
    await cache.put(request, response.clone()).catch(() => undefined);
  }

  return response;
};
