// Bridge to electron/updates.cjs (exposed by electron/preload.cjs).

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  /** GitHub release page; opened in the browser by the main process's window-open handler. */
  url: string;
}

export interface UpdatesBridge {
  get(): Promise<UpdateInfo | null>;
}

export function getUpdatesBridge(): UpdatesBridge | undefined {
  return window.studio?.updates;
}
