/**
 * Modal that asks for an optional title before publishing.
 * The title travels inside the modal custom id, so no state is stored.
 */

const PREFIX = 'publish';
const MAX_TITLE = 120;

export interface ModalSubmitData {
  custom_id?: string;
  components?: {
    components?: { custom_id?: string; value?: string }[];
  }[];
}

export interface PublishTarget {
  channelId: string;
  messageId: string;
}

export function buildPublishModal(channelId: string, messageId: string): unknown {
  return {
    custom_id: `${PREFIX}:${channelId}:${messageId}`,
    title: 'Publish to 2.0',
    components: [
      {
        type: 1,
        components: [
          {
            type: 4,
            custom_id: 'title',
            style: 1,
            label: 'Title (optional)',
            placeholder: 'Short description shown on the site',
            required: false,
            max_length: MAX_TITLE,
          },
        ],
      },
    ],
  };
}

export function isPublishModal(customId: string | undefined): boolean {
  return typeof customId === 'string' && customId.startsWith(`${PREFIX}:`);
}

export function parsePublishModalId(customId: string): PublishTarget | null {
  const [, channelId, messageId] = customId.split(':');
  if (!channelId || !messageId) return null;
  return { channelId, messageId };
}

export function readModalTitle(data: ModalSubmitData | undefined): string | undefined {
  for (const row of data?.components ?? []) {
    for (const component of row.components ?? []) {
      if (component.custom_id !== 'title') continue;
      const value = component.value?.trim();
      return value ? value.slice(0, MAX_TITLE) : undefined;
    }
  }
  return undefined;
}
