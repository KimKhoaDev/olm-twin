import { contextBridge, ipcRenderer } from 'electron';

export interface LoginWindowOptions {
  username?: string;
  password?: string;
  url?: string;
}

contextBridge.exposeInMainWorld('olmDesktop', {
  openLoginWindow: (opts?: LoginWindowOptions) => ipcRenderer.invoke('olm:open-login', opts || {}),
});
