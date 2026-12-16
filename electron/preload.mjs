import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('olmDesktop', {
  openLoginWindow: () => ipcRenderer.invoke('olm:open-login'),
});
