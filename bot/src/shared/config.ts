export interface BotEnv {
  FEED: KVNamespace;
  DISCORD_APPLICATION_ID?: string;
  DISCORD_PUBLIC_KEY?: string;
  DISCORD_BOT_TOKEN?: string;
  ALLOWED_ROLE_ID?: string;
  ALLOWED_CHANNEL_ID?: string;
  FEED_KEY?: string;
  FEED_WEB_URL?: string;
}

export interface BotConfig {
  applicationId: string;
  publicKey: string;
  botToken: string;
  allowedRoleId: string;
  allowedChannelId: string;
  feedKey: string;
  webUrl: string;
}

export class ConfigurationError extends Error {}

function required(value: string | undefined, name: string): string {
  if (!value || value.trim() === '') {
    throw new ConfigurationError(`Missing configuration: ${name}`);
  }
  return value;
}

export function readConfig(env: BotEnv): BotConfig {
  return {
    applicationId: required(env.DISCORD_APPLICATION_ID, 'DISCORD_APPLICATION_ID'),
    publicKey: required(env.DISCORD_PUBLIC_KEY, 'DISCORD_PUBLIC_KEY'),
    botToken: required(env.DISCORD_BOT_TOKEN, 'DISCORD_BOT_TOKEN'),
    allowedRoleId: required(env.ALLOWED_ROLE_ID, 'ALLOWED_ROLE_ID'),
    allowedChannelId: required(env.ALLOWED_CHANNEL_ID, 'ALLOWED_CHANNEL_ID'),
    feedKey: env.FEED_KEY ?? 'feed:v1',
    webUrl: env.FEED_WEB_URL ?? 'https://2.inled.es',
  };
}
