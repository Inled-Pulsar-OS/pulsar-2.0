import { createApplication } from './app';
import { ConfigurationError, type BotEnv } from './shared/config';

export default {
  async fetch(request: Request, env: BotEnv, ctx: ExecutionContext): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    try {
      return await createApplication(env).handle(request, ctx);
    } catch (error) {
      if (error instanceof ConfigurationError) {
        console.error('[bot] configuration error', error.message);
        return new Response('Bot is not configured yet.', { status: 500 });
      }

      console.error('[bot] unexpected error', error);
      return new Response('Internal error', { status: 500 });
    }
  },
} satisfies ExportedHandler<BotEnv>;
