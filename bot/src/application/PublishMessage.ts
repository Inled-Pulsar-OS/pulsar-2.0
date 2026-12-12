import { buildFeedEntry } from '../domain/FeedEntryFactory';
import type { DiscordGateway } from './ports/DiscordGateway';
import type { FeedRepository } from './ports/FeedRepository';

export type PublishOutcome =
  | { kind: 'published'; count: number }
  | { kind: 'updated'; count: number }
  | { kind: 'no-media' };

export class PublishMessage {
  constructor(
    private readonly discord: DiscordGateway,
    private readonly feed: FeedRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async execute(channelId: string, messageId: string, title?: string): Promise<PublishOutcome> {
    const message = await this.discord.getMessage(channelId, messageId);
    const entry = buildFeedEntry(message, this.clock(), title);

    if (!entry) return { kind: 'no-media' };

    const { created } = await this.feed.upsert(entry);
    return { kind: created ? 'published' : 'updated', count: entry.media.length };
  }
}
