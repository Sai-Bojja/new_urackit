const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('terminal', {
    onLog: (callback) => ipcRenderer.on('terminal:log', callback),
    onData: (callback) => ipcRenderer.on('terminal:data', callback),
    onStatus: (callback) => ipcRenderer.on('terminal:status', callback),
    sendInput: (cmd) => ipcRenderer.send('terminal:input', cmd)
});

contextBridge.exposeInMainWorld('auth', {
    login: (email, password) => ipcRenderer.invoke('login-attempt', { email, password }),
    logout: () => ipcRenderer.invoke('auth:logout'),
    getServer: () => ipcRenderer.invoke('settings:get-server'),
    setServer: (url) => ipcRenderer.invoke('settings:set-server', url)
});

contextBridge.exposeInMainWorld('sys', {
    getSpecs: () => ipcRenderer.invoke('get-system-specs')
});
