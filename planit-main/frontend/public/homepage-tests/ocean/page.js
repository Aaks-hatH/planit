/* The buoys on the waterline: PlanIt's modes instead of Sprout2STEM's events. */
dispatchEvent(new CustomEvent('sea:events', { detail: [{"id": "events", "title": "Events", "date": "Events", "location": "Plan it as a team"}, {"id": "enterprise", "title": "Enterprise", "date": "Enterprise", "location": "Big ticketed nights"}, {"id": "rsvp", "title": "RSVP", "date": "RSVP", "location": "Just the guest list"}, {"id": "venue", "title": "Venue", "date": "Venue", "location": "Run the floor"}] }));
document.addEventListener('click', (e) => {
  const a = e.target.closest('.buoy-card a[href="#events"]');
  if (a) a.setAttribute('href', '#modes');
}, true);

/* Cards, facts and headings rise in as they reach the screen, one after another within a row. */
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('pi-seen');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.pi-fact, .g-mission, .g-nums li, .cp-heading, .cp-lead, .cp-card, .pl-faq details').forEach((el) => {
    el.classList.add('pi-in');
    el.style.transitionDelay = `${([...el.parentNode.children].indexOf(el) % 4) * 90}ms`;
    el.addEventListener('transitionend', () => { if (el.classList.contains('pi-seen')) el.style.transitionDelay = ''; }, { once: true });
    io.observe(el);
  });
}
