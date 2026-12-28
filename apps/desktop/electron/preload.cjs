// Exposes a small, fixed GitHub API to the renderer. No token or Node access crosses this bridge.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("studio", {
  github: {
    status: () => ipcRenderer.invoke("github:status"),
    startSignIn: (clientId) => ipcRenderer.invoke("github:start-sign-in", clientId),
    finishSignIn: () => ipcRenderer.invoke("github:finish-sign-in"),
    cancelSignIn: () => ipcRenderer.invoke("github:cancel-sign-in"),
    disconnect: () => ipcRenderer.invoke("github:disconnect"),
    get: (apiPath) => ipcRenderer.invoke("github:get", apiPath),
  },
});
