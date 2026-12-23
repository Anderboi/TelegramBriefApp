import type { BriefFile } from "./brief-file.ts";

export const BRIEF_STORAGE_KEY = "brief-storage";

type StoragePort = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export class BriefStorageError extends Error {
  readonly recoveryRequired: boolean;

  constructor(message: string, recoveryRequired = false) {
    super(message);
    this.name = "BriefStorageError";
    this.recoveryRequired = recoveryRequired;
  }
}

/** Accept only a file already validated by parseBriefFile. Write before hydration.
 * On a failed hydration, restore the original serialized snapshot and hydrate it.
 */
export async function commitBriefFile(
  file: BriefFile,
  storage: StoragePort,
  hydrate: () => void | Promise<void>,
): Promise<void> {
  let previous: string | null;
  try {
    previous = storage.getItem(BRIEF_STORAGE_KEY);
    storage.setItem(BRIEF_STORAGE_KEY, JSON.stringify({
      state: file.data,
      version: file.storageVersion,
    }));
  } catch {
    throw new BriefStorageError("Не удалось записать файл на устройство. Текущее ТЗ не заменено.");
  }

  try {
    await hydrate();
  } catch {
    try {
      if (previous === null) {
        storage.removeItem(BRIEF_STORAGE_KEY);
        // Zustand merges hydration into memory. An absent entry cannot undo
        // a partial hydration, so require recovery rather than resume editing.
        throw new Error("No previous persisted snapshot");
      }
      storage.setItem(BRIEF_STORAGE_KEY, previous);
      await hydrate();
    } catch {
      throw new BriefStorageError("Не удалось восстановить прежнее состояние. Редактирование остановлено.", true);
    }
    throw new BriefStorageError("Не удалось открыть черновик. Прежнее ТЗ восстановлено.");
  }
}
