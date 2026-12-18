import type { ChatConversation } from "@/types/chat";

const DB_NAME = "journeyguard_ai_max_chats";
const DB_VERSION = 1;
const STORE_NAME = "conversations";

function openChatDB(): Promise<IDBDatabase> {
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
        store.createIndex("updatedAt", "updatedAt", { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open Max chat database."));
  });
}

export async function listChatConversations(): Promise<ChatConversation[]> {
  const db = await openChatDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const request = tx.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => {
      const list = (request.result as ChatConversation[]) ?? [];
      list.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      db.close();
      resolve(list);
    };

    request.onerror = () => {
      db.close();
      reject(request.error ?? new Error("Failed to list Max conversations."));
    };
  });
}

export async function saveChatConversation(
  conversation: ChatConversation
): Promise<void> {
  const db = await openChatDB();

  // Persist clean finalized messages (never storing streaming flags or credentials)
  const sanitized: ChatConversation = {
    ...conversation,
    messages: conversation.messages.map((msg) => ({
      ...msg,
      isStreaming: false,
    })),
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(sanitized);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to save Max conversation."));
    };
  });
}

export async function deleteChatConversation(id: string): Promise<void> {
  const db = await openChatDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(id);

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Failed to delete Max conversation."));
    };
  });
}
