const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('planitMac', {
  kitchen: (id, tickets) => ipcRenderer.send('kitchen', String(id), tickets),
  guide: true, // tells the website this app can run the in-page setup guide
  checkedIn: (g) => ipcRenderer.send('checked-in', { name: g?.guestName, table: g?.tableLabel, size: g?.actualAttendees || g?.groupSize }),
  tour: (action) => ipcRenderer.send('tour', action),
  pin: (value) => ipcRenderer.send('pin', value),
});

// No autocorrect or red underlines in any field.
addEventListener('focusin', ({ target }) => {
  if (!target?.matches?.('input, textarea, [contenteditable]')) return;
  target.setAttribute('autocorrect', 'off');
  target.setAttribute('spellcheck', 'false');
}, true);
