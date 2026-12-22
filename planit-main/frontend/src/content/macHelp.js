import { Laptop, UtensilsCrossed, Printer, DoorOpen, RefreshCw } from 'lucide-react';

const article = (id, title, icon, tags, intro, items) => ({
  id, title, icon, category: 'Mac App', tags: ['mac', 'mac app', 'desktop', ...tags],
  content: [{ type: 'intro', text: intro }, { type: 'steps', items: items.map(([t, body]) => ({ title: t, body })) }],
});

export const MAC_ARTICLES = [
  article('mac-overview', 'What the Mac app does', Laptop, ['home', 'events', 'guide'],
    'The Mac app has its own home screen and adds front desk and venue tools.', [
    ['Events screen', 'Lists events opened on this Mac. Open one, go to Check-in, paste an event link, or create a new event or venue.'],
    ['Setup guide', 'On an event check-in page, choose Front Desk, then Show Setup Guide.'],
    ['On this Mac', 'The section at the top of event pages lists the commands for that page.'],
  ]),
  article('mac-venue', 'Table service on the Mac', UtensilsCrossed, ['venue', 'restaurant', 'floor', 'server', 'kitchen', 'wait board'],
    'Choose New table service venue on the Events screen. If an existing venue is not listed, paste its link ending in /floor.', [
    ['Floor', 'The manager screen: edit the floor plan, change table states, and run the waitlist and QR reservations.'],
    ['Server', 'For staff on shift: pick your name, see your tables, update table status and take orders.'],
    ['Kitchen screen', 'Active orders, oldest first. Move each from pending to acknowledged, preparing, ready and delivered. Orders with dietary restrictions ask you to confirm twice.'],
    ['Wait board', 'A public display of estimated waits by party size. Walk-ins can join the waitlist with a name, phone number and party size. Anyone near the screen can see it.'],
    ['Second display', 'Kitchen screen and Wait board go full screen on a second display if one is connected.'],
  ]),
  article('mac-printing', 'Name badges and kitchen tickets', Printer, ['badge', 'ticket', 'printer', 'dietary'],
    'Both print from this Mac without a print window. Set them up in the Front Desk menu.', [
    ['Name badges', 'Choose Printer and Badge Size, then tick Print Badge at Check-in. A badge shows the guest name and table, and prints for check-ins made on this Mac.'],
    ['Test a badge', 'Choose Print Test Badge.'],
    ['Kitchen tickets', 'Tick Print Kitchen Tickets and choose a Ticket Printer (80 mm width). Keep the Kitchen screen open.'],
    ['What prints', 'New pending orders, with dietary notes and special requests. Orders already waiting when the screen opens do not print.'],
    ['If a ticket fails', 'Read the order from the Kitchen screen. Always confirm allergies with your kitchen; do not rely on the printout alone.'],
  ]),
  article('mac-door', 'Welcome screen and door mode', DoorOpen, ['welcome', 'door', 'pin', 'kiosk', 'shortcut'],
    'Tools for the front door.', [
    ['Guest welcome screen', 'Press Command-Shift-W. It shows a guest name and table when they are checked in on this Mac.'],
    ['Door mode', 'Press Command-Shift-D and set a PIN of 4 to 8 digits. PlanIt locks full screen. Press the same keys and enter the PIN to leave.'],
    ['Forgot the PIN', 'Hold the power button to shut down the Mac.'],
  ]),
  article('mac-updates', 'Updating the Mac app', RefreshCw, ['update', 'version', 'question mark', 'will not open'],
    'The app checks for updates when it opens and every hour.', [
    ['Check now', 'Click PlanIt in the menu bar, then Check for Updates. Choose Restart now when offered.'],
    ['Where the app must be', 'Drag PlanIt into Applications. Updates do not work from the disk image.'],
    ['Question mark in the Dock', 'Remove it from the Dock, download PlanIt again and drag it into Applications. Events stored online are not affected.'],
  ]),
];
