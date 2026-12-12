import type { BotCommand } from '../infrastructure/InteractionParser';
import { InvalidStatusError, SetProjectStatus } from './SetProjectStatus';
import { PublishMessage } from './PublishMessage';
import { UnpublishMessage } from './UnpublishMessage';

export interface CommandOutcome {
  ok: boolean;
  message: string;
}

export class CommandDispatcher {
  constructor(
    private readonly publish: PublishMessage,
    private readonly unpublish: UnpublishMessage,
    private readonly setStatus: SetProjectStatus,
    private readonly allowedRoleId: string,
    private readonly webUrl: string,
  ) {}

  isAuthorized(command: BotCommand): boolean {
    return command.roles.includes(this.allowedRoleId);
  }

  async execute(command: BotCommand): Promise<CommandOutcome> {
    switch (command.kind) {
      case 'publish':
        return this.runPublish(command.channelId, command.messageId, command.title);
      case 'unpublish':
        return this.runUnpublish(command.messageId);
      case 'status':
        return this.runStatus(command.text);
    }
  }

  private async runPublish(channelId: string, messageId: string, title?: string): Promise<CommandOutcome> {
    const outcome = await this.publish.execute(channelId, messageId, title);

    switch (outcome.kind) {
      case 'published':
        return {
          ok: true,
          message: `Published ${outcome.count} item${outcome.count === 1 ? '' : 's'} to ${this.webUrl}.`,
        };
      case 'updated':
        return { ok: true, message: `Updated the existing entry on ${this.webUrl}.` };
      case 'no-media':
        return { ok: false, message: 'That message has no image or video.' };
    }
  }

  private async runUnpublish(messageId: string): Promise<CommandOutcome> {
    const removed = await this.unpublish.execute(messageId);

    return removed
      ? { ok: true, message: `Removed ${messageId} from ${this.webUrl}.` }
      : { ok: false, message: `No entry with id ${messageId} in the feed.` };
  }

  private async runStatus(text: string): Promise<CommandOutcome> {
    try {
      const applied = await this.setStatus.execute(text);
      return { ok: true, message: `Status updated: ${applied}` };
    } catch (error) {
      if (error instanceof InvalidStatusError) return { ok: false, message: error.message };
      throw error;
    }
  }
}
