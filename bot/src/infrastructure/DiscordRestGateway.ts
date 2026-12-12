import type { DiscordGateway } from '../application/ports/DiscordGateway';
import type { DiscordMessageLike } from '../domain/FeedEntryFactory';
import { DiscordApiError, UserFacingError } from '../shared/errors';

const API = 'https://discord.com/api/v10';

export class DiscordRestGateway implements DiscordGateway {
  constructor(private readonly token: string) {}

  async getMessage(channelId: string, messageId: string): Promise<DiscordMessageLike> {
    const response = await fetch(`${API}/channels/${channelId}/messages/${messageId}`, {
      headers: { authorization: `Bot ${this.token}` },
    });

    if (response.status === 404) {
      throw new UserFacingError('I cannot read that message. Check that it is in this server and that I can see the channel.');
    }

    if (!response.ok) {
      throw new DiscordApiError(response.status, `Discord returned ${response.status} while reading the message.`);
    }

    return (await response.json()) as DiscordMessageLike;
  }
}
