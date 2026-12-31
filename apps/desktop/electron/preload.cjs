// Exposes a small, fixed API (GitHub, sign-in, image download, update notice) to the renderer. No token or Node access crosses this bridge.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("studio", {
  github: {
    status: () => ipcRenderer.invoke("github:status"),
    startSignIn: (clientId) => ipcRenderer.invoke("github:start-sign-in", clientId),
    finishSignIn: () => ipcRenderer.invoke("github:finish-sign-in"),
    cancelSignIn: () => ipcRenderer.invoke("github:cancel-sign-in"),
    disconnect: () => ipcRenderer.invoke("github:disconnect"),
    setToken: (token) => ipcRenderer.invoke("github:set-token", token),
    get: (apiPath) => ipcRenderer.invoke("github:get", apiPath),
  },
  auth: {
    callbackUrl: () => ipcRenderer.invoke("auth:callback-url"),
    oauth: (authorizeUrl) => ipcRenderer.invoke("auth:oauth", authorizeUrl),
    cancelOAuth: () => ipcRenderer.invoke("auth:oauth-cancel"),
  },
  images: {
    // Download an https image (for "Copy to Supabase"); returns { type, data }.
    fetch: (url) => ipcRenderer.invoke("images:fetch", url),
  },
  updates: {
    // Result of the startup check for a newer release (read-only; null if unknown).
    get: () => ipcRenderer.invoke("updates:get"),
  },
});
