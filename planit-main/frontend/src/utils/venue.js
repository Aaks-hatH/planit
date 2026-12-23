import { useCallback, useEffect, useState } from 'react';
import { eventAPI } from '../services/api';
import { readEventMeta, saveEventMeta } from './offlineEvent';

// A table service venue is marked by isTableServiceMode on the server, not by eventType.
// true / false once known, undefined if this Mac has never been told.
export const venueFromMeta = (m) => m?.venue ?? (m?.eventType === 'table-service' ? true : undefined);

export async function fetchVenue(kind, key) {
  const res = await (kind === 'e' ? eventAPI.getBySubdomain(key) : eventAPI.getPublicInfo(key));
  const ev = res.data.event;
  const venue = !!ev.isTableServiceMode;
  saveEventMeta(key, { id: ev.id || ev._id || key, venue, title: ev.title, subdomain: kind === 'e' ? key : ev.subdomain });
  return venue;
}

// base is /e/:subdomain or /event/:id
export function useVenue(base) {
  const [, kind, key] = base.match(/^\/(e|event)\/([^/]+)/) || [];
  const [result, setResult] = useState({ venue: venueFromMeta(readEventMeta(key)), failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    if (!key) return undefined;
    fetchVenue(kind, key)
      .then((venue) => live && setResult({ venue, failed: false }))
      .catch(() => live && setResult((r) => ({ ...r, failed: true })));
    return () => { live = false; };
  }, [kind, key, attempt]);
  const retry = useCallback(() => { setResult((r) => ({ ...r, failed: false })); setAttempt((n) => n + 1); }, []);
  return { ...result, retry };
}
