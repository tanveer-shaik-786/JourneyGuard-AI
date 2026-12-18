import type { AnalysisResult } from "@/types/analysis";
import type { DatasetMetadata } from "@/types/dataset";

const DB_NAME = "journeyguard_ai_history";
const DB_VERSION = 1;
const STORE_NAME = "analyses";

export interface AnalysisHistoryEntry {
  id: string;
  createdAt: string;
  datasetName: string;
  datasetSource: DatasetMetadata["source"];
  isDemonstrationData: boolean;
  sessionCount: number;
  uniqueCustomers: number;
  averageRisk: number;
  highRiskCustomers: number;
  mlModelVersion: string;
  mlStatus: "completed" | "failed";
  geminiStatus: "completed" | "partial" | "unavailable";
  analysis: AnalysisResult;
}

function openHistoryDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is not available in this browser."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: "id",
        });
        store.createIndex("createdAt", "createdAt", {
          unique: false,
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        request.error ?? new Error("Failed to open IndexedDB history.")
      );
  });
}

export async function saveAnalysisSnapshot(
  entry: AnalysisHistoryEntry
): Promise<void> {
  const db = await openHistoryDB();

  // Strip raw customer_feedback from stored snapshot to avoid persisting unnecessary text
  const sanitizedCustomers = entry.analysis.customers.map(
    (customer) => ({
      ...customer,
      customerFeedback: null,
    })
  );

  const sanitizedEntry: AnalysisHistoryEntry = {
    ...entry,
    analysis: {
      ...entry.analysis,
      customers: sanitizedCustomers,
    },
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put(sanitizedEntry);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to save analysis snapshot."));
    };
  });
}

export async function listAnalysisHistory(): Promise<
  AnalysisHistoryEntry[]
> {
  const db = await openHistoryDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => {
      const entries = (request.result as AnalysisHistoryEntry[]) ?? [];
      entries.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime()
      );
      db.close();
      resolve(entries);
    };

    request.onerror = () => {
      db.close();
      reject(
        request.error ?? new Error("Failed to load analysis history.")
      );
    };
  });
}

export async function deleteAnalysisSnapshot(
  id: string
): Promise<void> {
  const db = await openHistoryDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(
        tx.error ?? new Error("Failed to delete analysis snapshot.")
      );
    };
  });
}

export async function clearAnalysisHistory(): Promise<void> {
  const db = await openHistoryDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(
        tx.error ?? new Error("Failed to clear analysis history.")
      );
    };
  });
}
