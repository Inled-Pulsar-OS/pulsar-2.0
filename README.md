# Pulsar OS 2.0

Landing page for Pulsar OS 2.0 and the Discord bot that feeds it.

- Site: https://2.inled.es (Astro on Cloudflare Workers)
- Bot: https://pulsar-20-bot.xestiona-inledgroup.workers.dev (Discord HTTP interactions)

## How it works

The feed is a single JSON document stored in one KV key (`feed:v1`). The bot
rewrites that key when someone publishes, removes, or changes the status. The
site serves it through `/api/feed.json` with a 10 minute edge cache, so KV reads
stay near zero even with a lot of traffic. There is no database and no Durable
Object.

Media is never copied. The bot stores the Discord attachment ids, and
`/api/media/:channelId/:messageId/:attachmentId` redirects to a freshly signed
`cdn.discordapp.com` URL. Those redirects are cached 12 hours, so one Discord API
call per attachment per day.

## Discord bot setup

1. Ask the project owner for the invite link. The bot is private, and it only
   answers in one channel.

2. In the Discord Developer Portal, open Bot and enable **Message Content
   Intent**. The bot needs it to read the text of the message it publishes.

3. Configuration in `bot/wrangler.toml`:
   - `ALLOWED_ROLE_ID`: the role that can publish.
   - `ALLOWED_CHANNEL_ID`: the only channel where the bot answers.

## Using the bot

- Right click a message with images or video, then Apps, then **Publish to 2.0**.
  A small window asks for an optional title.
- `/publish message_link:<link> title:<optional>` publishes a message by link.
- `/unpublish message:<id or link>` removes an entry.
- `/status text:<text>` changes the status line under the big 2.0.

On the site, right click any media item to copy its message id.

## Deploy

Site:

```sh
cd site
npm install
npm run build
wrangler deploy -c dist/server/wrangler.json
```

Bot:

```sh
cd bot
npm install
wrangler deploy
wrangler secret put DISCORD_BOT_TOKEN
```

Register the commands:

```sh
cd bot
DISCORD_APPLICATION_ID=1581364860736770271 \
DISCORD_BOT_TOKEN=... \
node scripts/register-commands.mjs
```

Configuration:

| Name | Where | Value |
| --- | --- | --- |
| `DISCORD_BOT_TOKEN` | secret (site and bot) | Discord bot token |
| `DISCORD_APPLICATION_ID` | `bot/wrangler.toml` | 1581364860736770271 |
| `DISCORD_PUBLIC_KEY` | `bot/wrangler.toml` | application verify key |
| `ALLOWED_ROLE_ID` | `bot/wrangler.toml` | role allowed to publish |
| `ALLOWED_CHANNEL_ID` | `bot/wrangler.toml` | channel where the bot answers |
| `FEED` | KV binding (both) | namespace `pulsar-20-feed` |

## Layout

```
2.0/
  site/    Astro site, feed API, media proxy
  bot/     Discord bot: domain, application, infrastructure
```
