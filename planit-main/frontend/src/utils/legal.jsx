// The consent asked for when an event is created (signup wizard and "Allow" link page).
// Bump when the Terms / Privacy Policy change in a way that needs fresh consent.
export const LEGAL_VERSION = '2027-01-01';
export const LEGAL_CHECKS = [
  { key: 'agreeTerms', error: 'You need to agree to the Terms of Service and Privacy Policy.',
    label: <>I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer">Terms of Service</a> and the <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</> },
  { key: 'agreeResponsible', error: 'Please confirm you are responsible for your event.',
    label: 'I am responsible for my event and everything posted to it. I will not use PlanIt for anything illegal, harassing, deceptive, or spammy, and I understand PlanIt can remove events that break the rules.' },
  { key: 'agreeGuestData', error: 'Please confirm you will handle guest data responsibly.',
    label: 'I have the right to collect my guests\u2019 information (names, emails, RSVPs, check-ins) and will only use it to run this event.' },
  { key: 'agreeAge', error: 'You must be at least 13 to create an event.', label: 'I am at least 13 years old.' },
];
