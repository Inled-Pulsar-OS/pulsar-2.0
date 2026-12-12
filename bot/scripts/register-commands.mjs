#!/usr/bin/env node
/**
 * Registers the bot commands with Discord.
 *
 * Required env:
 *   DISCORD_APPLICATION_ID
 *   DISCORD_BOT_TOKEN
 * Optional env:
 *   DISCORD_GUILD_ID  register in one server (instant) instead of globally
 */
const applicationId = process.env.DISCORD_APPLICATION_ID;
const botToken = process.env.DISCORD_BOT_TOKEN;
const guildId = process.env.DISCORD_GUILD_ID;

if (!applicationId || !botToken) {
  console.error('Set DISCORD_APPLICATION_ID and DISCORD_BOT_TOKEN first.');
  process.exit(1);
}

const commands = [
  {
    name: 'Publish to 2.0',
    type: 3,
  },
  {
    name: 'publish',
    type: 1,
    description: 'Publish a Discord message to 2.inled.es',
    options: [
      {
        type: 3,
        name: 'message_link',
        description: 'Link to the Discord message',
        required: true,
      },
      {
        type: 3,
        name: 'title',
        description: 'Short description shown on the site',
        required: false,
        max_length: 120,
      },
    ],
  },
  {
    name: 'unpublish',
    type: 1,
    description: 'Remove a message from 2.inled.es',
    options: [
      {
        type: 3,
        name: 'message',
        description: 'Message link or message id',
        required: true,
      },
    ],
  },
  {
    name: 'status',
    type: 1,
    description: 'Change the project status shown on 2.inled.es',
    options: [
      {
        type: 3,
        name: 'text',
        description: 'Short status line (140 characters max)',
        required: true,
        max_length: 140,
      },
    ],
  },
];

const base = `https://discord.com/api/v10/applications/${applicationId}`;
const url = guildId ? `${base}/guilds/${guildId}/commands` : `${base}/commands`;

const response = await fetch(url, {
  method: 'PUT',
  headers: {
    authorization: `Bot ${botToken}`,
    'content-type': 'application/json',
  },
  body: JSON.stringify(commands),
});

if (!response.ok) {
  console.error(`Discord returned ${response.status}:`, await response.text());
  process.exit(1);
}

const result = await response.json();
console.log(`Registered ${Array.isArray(result) ? result.length : 0} commands.`);
