import { CommandDispatcher } from './application/CommandDispatcher';
import { PublishMessage } from './application/PublishMessage';
import { SetProjectStatus } from './application/SetProjectStatus';
import { UnpublishMessage } from './application/UnpublishMessage';
import { DiscordResponder } from './infrastructure/DiscordResponder';
import { DiscordRestGateway } from './infrastructure/DiscordRestGateway';
import {
  isMessageCommand,
  parseInteraction,
  type BotCommand,
  type DiscordInteraction,
} from './infrastructure/InteractionParser';
import { KvFeedRepository } from './infrastructure/KvFeedRepository';
import { buildPublishModal } from './infrastructure/PublishModal';
import { readConfig, type BotEnv } from './shared/config';
import { UserFacingError } from './shared/errors';
import { verifyDiscordSignature } from './shared/verify';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

export function createApplication(env: BotEnv) {
  const config = readConfig(env);

  const repository = new KvFeedRepository(env.FEED, config.feedKey);
  const gateway = new DiscordRestGateway(config.botToken);
  const responder = new DiscordResponder(config.applicationId);

  const dispatcher = new CommandDispatcher(
    new PublishMessage(gateway, repository),
    new UnpublishMessage(repository),
    new SetProjectStatus(repository),
    config.allowedRoleId,
    config.webUrl,
  );

  async function execute(command: BotCommand, token: string): Promise<void> {
    try {
      const outcome = await dispatcher.execute(command);
      await responder.followUp(token, outcome.message);
    } catch (error) {
      if (error instanceof UserFacingError) {
        await responder.followUp(token, error.message);
        return;
      }

      console.error('[bot] command failed', error);
      await responder.followUp(token, 'Something went wrong. Try again in a moment.');
    }
  }

  async function handle(request: Request, ctx: ExecutionContext): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const body = await request.text();
    const signature = request.headers.get('x-signature-ed25519');
    const timestamp = request.headers.get('x-signature-timestamp');

    const valid = await verifyDiscordSignature(config.publicKey, signature, timestamp, body);
    if (!valid) return new Response('invalid request signature', { status: 401 });

    let interaction: DiscordInteraction;
    try {
      interaction = JSON.parse(body) as DiscordInteraction;
    } catch {
      return new Response('invalid payload', { status: 400 });
    }

    if (interaction.type === 1) return json({ type: 1 });

    let command: BotCommand | null;
    try {
      command = parseInteraction(interaction);
    } catch (error) {
      const message = error instanceof UserFacingError ? error.message : 'I could not read that message.';
      return json({ type: 4, data: { content: message } });
    }

    if (!command) {
      return json({ type: 4, data: { content: 'I do not handle that command.' } });
    }

    // The bot works in one server, in any of its channels.
    if (!interaction.guild_id || interaction.guild_id !== config.allowedGuildId) {
      return json({
        type: 4,
        data: { content: 'This bot only works in the Pulsar OS server.' },
      });
    }

    if (!dispatcher.isAuthorized(command)) {
      return json({
        type: 4,
        data: { content: `You need the <@&${config.allowedRoleId}> role to do that.` },
      });
    }

    // Right-click on a message: ask for an optional title first.
    if (isMessageCommand(interaction) && command.kind === 'publish') {
      return json({ type: 9, data: buildPublishModal(command.channelId, command.messageId) });
    }

    // Discord wants an answer within 3 seconds. Acknowledge, then work.
    ctx.waitUntil(execute(command, interaction.token));

    // A public reply: everyone in the channel sees the result.
    return json({ type: 5 });
  }

  return { handle };
}
