import {
  MAX_ENTRIES,
  normalizeFeed,
  type FeedDocument,
  type FeedEntry,
} from '../domain/FeedDocument';
import type { FeedRepository, UpsertResult } from '../application/ports/FeedRepository';

/**
 * Stores the whole feed as one KV document.
 *
 * One read on cache miss, one write per change. There is no database and no
 * Durable Object, so the site only spends a single KV read per cache window.
 */
export class KvFeedRepository implements FeedRepository {
  constructor(
    private readonly kv: KVNamespace,
    private readonly key: string,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async read(): Promise<FeedDocument> {
    const raw = await this.kv.get(this.key);
    if (!raw) return normalizeFeed(null, this.clock());

    try {
      return normalizeFeed(JSON.parse(raw), this.clock());
    } catch {
      return normalizeFeed(null, this.clock());
    }
  }

  async save(document: FeedDocument): Promise<void> {
    const next: FeedDocument = { ...document, updatedAt: this.clock().toISOString() };
    await this.kv.put(this.key, JSON.stringify(next));
  }

  async upsert(entry: FeedEntry): Promise<UpsertResult> {
    const document = await this.read();
    const index = document.entries.findIndex((item) => item.id === entry.id);
    const created = index === -1;

    if (created) {
      document.entries = [entry, ...document.entries].slice(0, MAX_ENTRIES);
    } else {
      const previous = document.entries[index];
      document.entries[index] = { ...entry, publishedAt: previous?.publishedAt ?? entry.publishedAt };
    }

    await this.save(document);
    return { created, entry };
  }

  async remove(messageId: string): Promise<boolean> {
    const document = await this.read();
    const next = document.entries.filter((item) => item.id !== messageId);
    if (next.length === document.entries.length) return false;

    document.entries = next;
    await this.save(document);
    return true;
  }

  async setStatus(text: string): Promise<void> {
    const document = await this.read();
    document.status = { text, updatedAt: this.clock().toISOString() };
    await this.save(document);
  }
}
