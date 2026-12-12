import type { FeedRepository } from './ports/FeedRepository';

export class UnpublishMessage {
  constructor(private readonly feed: FeedRepository) {}

  async execute(messageId: string): Promise<boolean> {
    return this.feed.remove(messageId);
  }
}
