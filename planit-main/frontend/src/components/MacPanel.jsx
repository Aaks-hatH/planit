import { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { ChevronDown, Laptop } from 'lucide-react';

// Mac-only instructions built into the top of each event page. Renders nothing in a browser.
const DOOR = ['Door mode', '⌘⇧D locks this window full screen with a staff PIN. Use it again to leave.', 'door', 'Start door mode'];
const UPDATE = ['Updates and zoom', 'PlanIt menu → Check for Updates. ⌘+ and ⌘− zoom, ⌘R reloads.'];
const GUIDE = ['Setup guide', 'Front Desk menu → Show Setup Guide walks you through check-in.'];

const PAGES = {
  checkin: ['Check-in', [
    ['Guest welcome screen', '⌘⇧W shows each checked-in guest’s name and table, on a second display if connected.', 'welcome', 'Welcome screen on or off'],
    ['Name badges', 'Front Desk menu → pick Printer and Badge Size, then tick Print Badge at Check-in.', 'badge', 'Print test badge'],
    DOOR, GUIDE]],
  floor: ['Floor', [
    ['Kitchen tickets', 'Front Desk menu → tick Print Kitchen Tickets and pick a Ticket Printer. Keep the kitchen screen open.'],
    ['Kitchen screen and wait board', 'Open them from the app’s Events screen. They fill a second display if connected.'],
    DOOR]],
  server: ['Server', [
    ['Kitchen tickets', 'Orders print when this Mac has the kitchen screen open and Print Kitchen Tickets is ticked.'],
    DOOR]],
  kitchen: ['Kitchen', [
    ['Kitchen tickets', 'Front Desk menu → tick Print Kitchen Tickets. New pending orders print while this screen is open. Orders already waiting do not.']]],
  waitlist: ['Waitlist', [
    ['Wait board', 'Open Wait board from the app’s Events screen to show it on a second display.'],
    DOOR]],
  '': ['Event', [
    ['Door check-in', 'Badges and the guest welcome screen work with check-ins made on the check-in page.', 'checkin', 'Open check-in'],
    DOOR]],
  'rsvp-dashboard': ['RSVP', [DOOR]],
};

export default function MacPanel() {
  const { pathname } = useLocation();
  const match = pathname.match(/^(\/(?:event|e)\/[^/]+)(?:\/([\w-]+))?\/?$/);
  const page = match && PAGES[match[2] || ''];
  const [open, setOpen] = useState(() => { try { return localStorage.getItem('planit_mac_panel') !== 'closed'; } catch { return true; } });

  if (!window.planitMac || !page) return null;
  const [name, items] = page;
  const toggle = () => {
    setOpen(!open);
    try { localStorage.setItem('planit_mac_panel', open ? 'closed' : 'open'); } catch { /* private mode */ }
  };
  const button = 'mt-2 inline-block rounded-md border border-neutral-600 px-3 py-1.5 text-xs font-semibold hover:border-blue-400';

  return (
    <section aria-label="Mac app commands" className="bg-neutral-950 font-sans text-neutral-100">
      <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm font-semibold">
        <Laptop size={15} className="text-blue-400" /> On this Mac: {name} commands
        <ChevronDown size={15} className={`ml-auto ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="grid gap-4 px-4 pb-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...items, UPDATE].map(([title, body, action, label]) => (
            <div key={title}>
              <h3 className="font-display text-sm font-bold">{title}</h3>
              <p className="mt-1 text-xs text-neutral-400">{body}</p>
              {action === 'checkin' && <Link className={button} to={`${match[1]}/checkin`}>{label}</Link>}
              {/* Menu actions only work from the main window, not the pop-out screens. */}
              {action && action !== 'checkin' && !window.opener && window.planitMac.guide && (
                <button type="button" className={button} onClick={() => window.planitMac.tour(action)}>{label}</button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
