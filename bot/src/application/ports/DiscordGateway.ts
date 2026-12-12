import type { DiscordMessageLike } from '../../domain/FeedEntryFactory';

export interface DiscordGateway {
  getMessage(channelId: string, messageId: string): Promise<DiscordMessageLike>;
}
