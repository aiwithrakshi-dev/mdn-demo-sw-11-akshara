// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import Dexie, { type Table } from "dexie";
import { apiFetch } from "../lib/api";

export interface OfflineAttemptRecord {
  id?: number;
  clientUuid: string;
  childId: string;
  skillId: string;
  itemId?: string | null;
  result: "correct" | "not_yet" | "skipped";
  tries: number;
  ms: number;
  createdOffline: boolean;
  createdAt: string;
  synced: number; // 0 = pending, 1 = synced
}

export interface OfflineBundleRecord {
  language: string;
  version: string;
  data: unknown;
  cachedAt: string;
}

class AksharaOfflineDb extends Dexie {
  attempts!: Table<OfflineAttemptRecord, number>;
  bundles!: Table<OfflineBundleRecord, string>;

  constructor() {
    super("akshara_offline_v1");
    this.version(1).stores({
      attempts: "++id, &clientUuid, childId, synced",
      bundles: "&language",
    });
  }
}

export const offlineDb = new AksharaOfflineDb();

export async function recordAttemptOfflineFirst(input: {
  childId: string;
  skillId: string;
  itemId?: string | null;
  result: "correct" | "not_yet" | "skipped";
  tries?: number;
  ms?: number;
}): Promise<{ clientUuid: string; syncedNow: boolean }> {
  const clientUuid =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `att-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const createdOffline = typeof navigator !== "undefined" ? !navigator.onLine : false;

  await offlineDb.attempts.add({
    clientUuid,
    childId: input.childId,
    skillId: input.skillId,
    itemId: input.itemId ?? null,
    result: input.result,
    tries: input.tries ?? 1,
    ms: input.ms ?? 2000,
    createdOffline,
    createdAt: new Date().toISOString(),
    synced: 0,
  });

  if (!createdOffline) {
    const res = await syncOfflineQueue();
    return { clientUuid, syncedNow: res.synced > 0 };
  }
  return { clientUuid, syncedNow: false };
}

export async function getPendingSyncCount(): Promise<number> {
  return offlineDb.attempts.where("synced").equals(0).count();
}

export async function syncOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const remaining = await getPendingSyncCount();
    return { synced: 0, remaining };
  }
  const pending = await offlineDb.attempts.where("synced").equals(0).limit(50).toArray();
  if (pending.length === 0) return { synced: 0, remaining: 0 };

  try {
    await apiFetch("/api/v1/sync", {
      method: "POST",
      body: JSON.stringify({
        attempts: pending.map((p) => ({
          clientUuid: p.clientUuid,
          childId: p.childId,
          skillId: p.skillId,
          itemId: p.itemId,
          result: p.result,
          tries: p.tries,
          ms: p.ms,
          createdOffline: p.createdOffline,
        })),
      }),
    });

    const ids = pending.map((p) => p.id).filter((id): id is number => typeof id === "number");
    await offlineDb.attempts.where("id").anyOf(ids).modify({ synced: 1 });
    const remaining = await getPendingSyncCount();
    return { synced: ids.length, remaining };
  } catch {
    const remaining = await getPendingSyncCount();
    return { synced: 0, remaining };
  }
}

export async function cacheLanguageBundle(language: string, version: string, data: unknown) {
  await offlineDb.bundles.put({
    language,
    version,
    data,
    cachedAt: new Date().toISOString(),
  });
}

export async function getCachedLanguageBundle(language: string): Promise<OfflineBundleRecord | undefined> {
  return offlineDb.bundles.get(language);
}
