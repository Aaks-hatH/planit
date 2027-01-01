import { useCallback, useRef, useState } from 'react';
import { eventAPI } from './services/api';

// Returns withKey(url, tableId): appends the table's QR key once it has loaded.
export default function useTableKey(eventId) {
  const [keys, setKeys] = useState({});
  const asked = useRef(new Set());
  return useCallback((url, id) => {
    if (url && eventId && id && !asked.current.has(id)) {
      asked.current.add(id);
      eventAPI.getTableKey(eventId, id).then(r => setKeys(k => ({ ...k, [id]: r.data.key }))).catch(() => asked.current.delete(id));
    }
    return url && keys[id] ? `${url}?k=${keys[id]}` : url;
  }, [eventId, keys]);
}
