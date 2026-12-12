import type { FeedRepository } from './ports/FeedRepository';

export const MAX_STATUS_LENGTH = 140;

export class InvalidStatusError extends Error {}

export class SetProjectStatus {
  constructor(private readonly feed: FeedRepository) {}

  async execute(text: string): Promise<string> {
    const value = text.trim();

    if (value.length === 0) {
      throw new InvalidStatusError('The status cannot be empty.');
    }

    if (value.length > MAX_STATUS_LENGTH) {
      throw new InvalidStatusError(`The status must be ${MAX_STATUS_LENGTH} characters or fewer.`);
    }

    await this.feed.setStatus(value);
    return value;
  }
}
