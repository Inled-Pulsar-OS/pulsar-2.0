const API = 'https://discord.com/api/v10';
const MAX_CONTENT = 1900;

export class DiscordResponder {
  constructor(private readonly applicationId: string) {}

  /** Edits the deferred ephemeral reply of an interaction. */
  async followUp(interactionToken: string, content: string): Promise<void> {
    const response = await fetch(
      `${API}/webhooks/${this.applicationId}/${interactionToken}/messages/@original`,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content: content.slice(0, MAX_CONTENT) }),
      },
    );

    if (!response.ok) {
      console.error('[responder] follow-up failed', response.status, await response.text());
    }
  }
}
