import type { FeedDocument, FeedEntry } from '../../domain/FeedDocument';

export interface UpsertResult {
  created: boolean;
  entry: FeedEntry;
}

export interface FeedRepository {
  read(): Promise<FeedDocument>;
  save(document: FeedDocument): Promise<void>;
  upsert(entry: FeedEntry): Promise<UpsertResult>;
  remove(messageId: string): Promise<boolean>;
  setStatus(text: string): Promise<void>;
}
