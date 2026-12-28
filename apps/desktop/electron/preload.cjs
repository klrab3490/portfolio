// Exposes a small, fixed GitHub API to the renderer. No token or Node access crosses this bridge.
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
    keychainAvailable: () => ipcRenderer.invoke("auth:keychain-available"),
    getSavedLogin: () => ipcRenderer.invoke("auth:saved-login-get"),
    setSavedLogin: (login) => ipcRenderer.invoke("auth:saved-login-set", login),
    clearSavedLogin: () => ipcRenderer.invoke("auth:saved-login-clear"),
  },
});
