const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('planitMac', {
  checkedIn: (g) => ipcRenderer.send('checked-in', { name: g?.guestName, table: g?.tableLabel, size: g?.actualAttendees || g?.groupSize }),
  tour: (action) => ipcRenderer.send('tour', action),
  pin: (value) => ipcRenderer.send('pin', value),
});
