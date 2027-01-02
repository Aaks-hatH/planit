// Which of the four kinds an event is, from the flags the create request carries.
export const eventKind = (d = {}) => {
  if (d.isTableServiceMode) return { mode: 'table-service', label: 'Table service venue' };
  if (d.eventType === 'rsvpOnly') return { mode: 'rsvp', label: 'RSVP' };
  if (d.isEnterpriseMode) return { mode: 'enterprise', label: 'Enterprise event' };
  return { mode: 'standard', label: 'Standard event' };
};
