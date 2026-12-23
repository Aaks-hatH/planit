/* The buoys on the waterline: PlanIt's modes instead of Sprout2STEM's events. */
dispatchEvent(new CustomEvent('sea:events', { detail: [{"id": "events", "title": "Events", "date": "Events", "location": "Plan it as a team"}, {"id": "enterprise", "title": "Enterprise", "date": "Enterprise", "location": "Big ticketed nights"}, {"id": "rsvp", "title": "RSVP", "date": "RSVP", "location": "Just the guest list"}, {"id": "venue", "title": "Venue", "date": "Venue", "location": "Run the floor"}] }));
document.addEventListener('click', (e) => {
  const a = e.target.closest('.buoy-card a[href="#events"]');
  if (a) a.setAttribute('href', '#modes');
}, true);
