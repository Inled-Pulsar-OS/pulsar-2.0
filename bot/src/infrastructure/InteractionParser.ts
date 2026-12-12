import { UserFacingError } from '../shared/errors';
import { isPublishModal, parsePublishModalId, readModalTitle, type ModalSubmitData } from './PublishModal';

export interface DiscordInteraction {
  type: number;
  token: string;
  channel_id?: string;
  guild_id?: string;
  member?: { roles?: string[] };
  data?: {
    /** 1 = slash command, 2 = user context menu, 3 = message context menu. */
    type?: number;
    name?: string;
    target_id?: string;
    options?: { name: string; value?: unknown }[];
    custom_id?: string;
    components?: ModalSubmitData['components'];
  };
}

export type BotCommand =
  | { kind: 'publish'; roles: string[]; channelId: string; messageId: string; title?: string }
  | { kind: 'unpublish'; roles: string[]; messageId: string }
  | { kind: 'status'; roles: string[]; text: string };

export const COMMAND_PUBLISH = 'publish';
export const COMMAND_UNPUBLISH = 'unpublish';
export const COMMAND_STATUS = 'status';
export const CONTEXT_MENU_PUBLISH = 'Publish to 2.0';

const MESSAGE_LINK = /discord(?:app)?\.com\/channels\/(\d+)\/(\d+)\/(\d+)/i;
const SNOWFLAKE = /^\d{5,25}$/;

export interface ParsedLink {
  guildId: string;
  channelId: string;
  messageId: string;
}

export function parseMessageLink(value: string): ParsedLink {
  const match = MESSAGE_LINK.exec(value.trim());
  if (!match) {
    throw new UserFacingError('Paste a Discord message link, for example https://discord.com/channels/123/456/789.');
  }

  return { guildId: match[1]!, channelId: match[2]!, messageId: match[3]! };
}

function optionValue(interaction: DiscordInteraction, name: string): string | undefined {
  const option = interaction.data?.options?.find((item) => item.name === name);
  return typeof option?.value === 'string' ? option.value : undefined;
}

function rolesOf(interaction: DiscordInteraction): string[] {
  return interaction.member?.roles ?? [];
}

/** Message context menus arrive as interaction type 2 with data.type 3. */
export function isMessageCommand(interaction: DiscordInteraction): boolean {
  return interaction.data?.type === 3 || typeof interaction.data?.target_id === 'string';
}

/**
 * Turns a raw interaction into an intent. Returns null for anything the bot
 * does not handle (other commands, components, modals).
 */
export function parseInteraction(interaction: DiscordInteraction): BotCommand | null {
  const name = interaction.data?.name ?? '';
  const roles = rolesOf(interaction);

  // Message context menu (right click, Apps). Any command from this app means publish.
  if (isMessageCommand(interaction)) {
    const targetId = interaction.data?.target_id;
    const channelId = interaction.channel_id;
    if (!targetId || !channelId) return null;
    return { kind: 'publish', roles, channelId, messageId: targetId };
  }

  // Modal submit: the user typed a title for a message chosen earlier.
  if (interaction.type === 5) {
    const customId = interaction.data?.custom_id;
    if (!isPublishModal(customId)) return null;

    const target = parsePublishModalId(customId!);
    if (!target) return null;

    return {
      kind: 'publish',
      roles,
      channelId: target.channelId,
      messageId: target.messageId,
      title: readModalTitle(interaction.data),
    };
  }

  if (name === COMMAND_PUBLISH || name === CONTEXT_MENU_PUBLISH) {
    const link = optionValue(interaction, 'message_link');
    if (!link) return null;
    const parsed = parseMessageLink(link);
    return {
      kind: 'publish',
      roles,
      channelId: parsed.channelId,
      messageId: parsed.messageId,
      title: optionValue(interaction, 'title'),
    };
  }

  if (name === COMMAND_UNPUBLISH) {
    const raw = optionValue(interaction, 'message');
    if (!raw) return null;

    if (SNOWFLAKE.test(raw.trim())) {
      return { kind: 'unpublish', roles, messageId: raw.trim() };
    }

    return { kind: 'unpublish', roles, messageId: parseMessageLink(raw).messageId };
  }

  if (name === COMMAND_STATUS) {
    const text = optionValue(interaction, 'text');
    if (!text) return null;
    return { kind: 'status', roles, text };
  }

  return null;
}
