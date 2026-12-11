import { useEffect, useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BUCKET, OTHER, type PartnerId } from "@/lib/couple";
import { sendPush } from "@/lib/push.functions";
import { isRetryableWriteError, orderedOperations } from "@/lib/offline-rules";

export type OfflineAction = "insert" | "update" | "upsert" | "delete";

export interface OfflineNotice {
  me: PartnerId;
  title: string;
  body: string;
  tag?: string;
}

export interface OfflineOperationInput {
  table: string;
  action: OfflineAction;
  row?: Record<string, unknown>;
  match?: Record<string, unknown>;
  matchIn?: { column: string; values: string[] };
  upload?: { path: string; blob: Blob; contentType: string };
  removeStorage?: string;
  notice?: OfflineNotice;
}

export interface OfflineOperation extends OfflineOperationInput {
  id: string;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

export interface OfflineQueueState {
  pending: number;
  syncing: boolean;
  lastError: string | null;
}

const DB_NAME = "protebe-offline";
const STORE = "writes";
let state: OfflineQueueState = { pending: 0, syncing: false, lastError: null };
let activeFlush: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(patch: Partial<OfflineQueueState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function allOperations(): Promise<OfflineOperation[]> {
  if (typeof indexedDB === "undefined") return [];
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
    request.onsuccess = () => { db.close(); resolve(orderedOperations((request.result ?? []) as OfflineOperation[])); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

async function putOperation(operation: OfflineOperation) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).put(operation);
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
  });
}

async function deleteOperation(id: string) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).delete(id);
    transaction.oncomplete = () => { db.close(); resolve(); };
    transaction.onerror = () => { db.close(); reject(transaction.error); };
  });
}

async function refreshCount() {
  try { emit({ pending: (await allOperations()).length }); }
  catch { emit({ lastError: "Nedokončené změny se nepodařilo přečíst." }); }
}

function newOperation(input: OfflineOperationInput): OfflineOperation {
  return { ...input, id: crypto.randomUUID(), createdAt: Date.now(), attempts: 0 };
}

export async function enqueueOfflineOperation(input: OfflineOperationInput): Promise<OfflineOperation> {
  const operation = newOperation(input);
  await putOperation(operation);
  await refreshCount();
  return operation;
}

async function executeOperation(operation: OfflineOperation) {
  if (operation.upload) {
    const { error } = await supabase.storage.from(BUCKET).upload(operation.upload.path, operation.upload.blob, {
      contentType: operation.upload.contentType,
      cacheControl: "3600",
      upsert: true,
    });
    if (error) throw error;
  }
  const table = supabase.from(operation.table as never);
  if (operation.action === "insert") {
    const { error } = await table.upsert((operation.row ?? {}) as never);
    if (error) throw error;
  } else if (operation.action === "upsert") {
    const { error } = await table.upsert((operation.row ?? {}) as never);
    if (error) throw error;
  } else if (operation.action === "update") {
    let query = table.update((operation.row ?? {}) as never).match((operation.match ?? {}) as never);
    if (operation.matchIn) query = query.in(operation.matchIn.column as never, operation.matchIn.values as never);
    const { error } = await query;
    if (error) throw error;
  } else {
    const { data, error } = await table.delete().match((operation.match ?? {}) as never).select();
    if (error) throw error;
    // Row-level security can silently delete nothing; never wipe a file whose row still exists.
    if (operation.removeStorage && (!data || data.length === 0)) {
      throw Object.assign(new Error("Nothing deleted (not the author)"), { code: "42501" });
    }
  }
  if (operation.removeStorage) {
    const { error } = await supabase.storage.from(BUCKET).remove([operation.removeStorage]);
    if (error && !/not found/i.test(error.message)) throw error;
  }
}

function deliverNotice(notice: OfflineNotice | undefined, notificationId: string) {
  if (!notice) return;
  void sendPush({ data: { to: OTHER[notice.me], title: notice.title, body: notice.body, tag: notice.tag, url: "/", notificationId } })
    .catch(() => undefined);
}

/** Saves immediately, or persists the complete write (including photo data) for later replay. */
export async function saveOrQueue(input: OfflineOperationInput): Promise<{ queued: boolean }> {
  const operation = newOperation(input);
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    await putOperation(operation);
    await refreshCount();
    return { queued: true };
  }
  try {
    await executeOperation(operation);
    deliverNotice(operation.notice, operation.id);
    return { queued: false };
  } catch (error) {
    if (!isRetryableWriteError(error)) throw error;
    await putOperation(operation);
    await refreshCount();
    return { queued: true };
  }
}

export async function flushOfflineQueue(): Promise<void> {
  if (activeFlush) return activeFlush;
  activeFlush = (async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    emit({ syncing: true, lastError: null });
    const operations = await allOperations();
    emit({ pending: operations.length });
    let sent = 0;
    for (const operation of operations) {
      try {
        await executeOperation(operation);
        await deleteOperation(operation.id);
        deliverNotice(operation.notice, operation.id);
        sent += 1;
        emit({ pending: Math.max(0, state.pending - 1) });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Změnu se zatím nepodařilo odeslat.";
        await putOperation({ ...operation, attempts: operation.attempts + 1, lastError: message }).catch(() => undefined);
        emit({ lastError: isRetryableWriteError(error) ? "Čekám na obnovení připojení." : "Jednu změnu se nepodařilo uložit. Zkus to prosím znovu." });
        break;
      }
    }
    if (sent > 0 && typeof window !== "undefined") window.dispatchEvent(new Event("protebe-offline-flushed"));
    emit({ syncing: false });
  })().finally(() => { activeFlush = null; });
  return activeFlush;
}

/** Object URLs let queued photos remain visible before their remote upload exists. */
export async function queuedPhotoUrls(paths: string[]): Promise<Record<string, string>> {
  const wanted = new Set(paths);
  const operations = await allOperations();
  const urls: Record<string, string> = {};
  for (const operation of operations) {
    const upload = operation.upload;
    if (upload && wanted.has(upload.path)) urls[upload.path] = URL.createObjectURL(upload.blob);
  }
  return urls;
}

export function useOfflineQueue(enabled: boolean) {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => state);
  useEffect(() => {
    if (!enabled) return;
    void refreshCount();
    const sync = () => { if (navigator.onLine) void flushOfflineQueue(); };
    const visible = () => { if (document.visibilityState === "visible") sync(); };
    window.addEventListener("online", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", visible);
    sync();
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [enabled]);
  return { ...snapshot, flush: flushOfflineQueue };
}
