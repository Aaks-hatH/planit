import { Laptop, UtensilsCrossed, Printer, DoorOpen, RefreshCw, ChefHat, LayoutGrid, Clock, QrCode, Settings, Camera } from 'lucide-react';

// Plain-language guides. Every one says what it is, when to use it, the steps, how to test it and what to do when it fails.
// Ids are used by the links in the Mac app's "Get ready" steps, so do not rename them.
const make = (category) => (id, title, icon, tags, { what, when, steps, test, fail }) => ({
  id, title, icon, category, tags,
  content: [
    { type: 'intro', text: `What it is: ${what}` },
    { type: 'intro', text: `When to use it: ${when}` },
    { type: 'steps', items: steps.map(([t, body]) => ({ title: t, body })) },
    { type: 'callout', variant: 'info', text: `How to test it: ${test}` },
    { type: 'faq', items: fail.map(([q, a]) => ({ q, a })) },
  ],
});
const ts = make('Table Service');

// Mac articles: short words, exact button names, one action per step.
const mac = (id, title, icon, tags, { intro, before, steps, done, fail }) => ({
  id, title, icon, category: 'Mac App', tags,
  content: [
    { type: 'intro', text: intro },
    ...(before ? [{ type: 'callout', variant: 'info', text: `Before you start: ${before}` }] : []),
    { type: 'steps', items: steps.map(([t, body]) => ({ title: t, body })) },
    { type: 'callout', variant: 'info', text: `You are done when: ${done}` },
    { type: 'faq', items: fail.map(([q, a]) => ({ q, a })) },
  ],
});

export const MAC_ARTICLES = [
  mac('mac-overview', 'Start here: set up your Mac', Laptop, ['mac', 'desktop', 'get ready', 'setup'], {
    intro: 'The Mac app can print name badges and kitchen tickets, greet guests on a second screen, and lock a check-in station. The Get ready list walks you through setting up and testing each one.',
    before: 'Create your event, or have opened it on this Mac once.',
    steps: [['Open Get ready', 'On the home page, find your event under Events on this device and click Get ready. If you are already on the event page, click Get ready there.'], ['Pick what this Mac is for', 'For an event: Front door or Manager. For a restaurant or venue: Host stand, Kitchen or Manager.'], ['Do each step', 'Click the blue button, then answer the question about what happened. You can skip a step and come back.'], ['Check the list', 'A green tick means it is checked. Ticks from your tests last 2 days, so test again close to your event.']],
    done: 'The title says your station is ready. The door lock is optional.',
    fail: [['I cannot find Get ready', 'Open your event first. The Get Ready item in the menu bar only works while an event page is open.'], ['I picked the wrong job for this Mac', 'At the top of Get ready, click Change what this Mac does.']],
  }),
  mac('mac-printing', 'Print name badges', Printer, ['mac', 'badge', 'printer'], {
    intro: 'When you check a guest in on this Mac, it can print a badge with their name and table.',
    before: 'Turn the printer on, load labels, and add it on your Mac under System Settings, then Printers & Scanners.',
    steps: [['Open Get ready', 'Choose Front door, then the badge step.'], ['Choose your printer and badge size', 'Sizes are 4 × 3 in and 4 × 2.25 in. Pick the one that matches your labels.'], ['Click Use this printer and turn printing on', 'This button shows when something needs saving.'], ['Click Print test badge', 'Look at the paper, then answer Did it print correctly?']],
    done: 'The test badge looks right and the step has a green tick.',
    fail: [['Nothing came out', 'Check power, labels and cable. Open the printer’s queue on your Mac, delete stuck jobs and print the test again.'], ['The badge is cut off or blank', 'Change the badge size, and check the labels are loaded the right way up.'], ['A guest’s badge did not print', 'Click Print it again in the warning, or write the badge by hand.'], ['Guests checked in on a phone get no badge', 'Badges only print for check-ins made on this Mac.']],
  }),
  mac('mac-kitchen', 'Print kitchen tickets', ChefHat, ['mac', 'ticket', 'kitchen', 'allergy', 'dietary', 'reprint'], {
    intro: 'For restaurants and venues. The Mac prints each new order, with allergies in a large box. Tickets are a backup, so always confirm allergies with the server out loud.',
    before: 'Connect an 80 mm receipt printer and add it under System Settings, then Printers & Scanners.',
    steps: [['Open Get ready', 'Choose Kitchen, then the ticket step.'], ['Choose your ticket printer', 'Click Use this printer and turn printing on.'], ['Click Print test ticket', 'The paper says TEST. DO NOT COOK. Check the allergy box is easy to read.'], ['Open the kitchen screen', 'Leave it open for the whole service. Tickets only print while it is open.']],
    done: 'Both steps have green ticks and the kitchen screen says it is receiving orders.',
    fail: [['A warning says a ticket did not print', 'Tell the kitchen the order and allergy shown. Then click Print again, or I told the kitchen.'], ['Some orders were not printed', 'Printing was off when they arrived. Click Tickets, then Print next to each one.'], ['I need another copy', 'Click Tickets, then Print again. The copy is marked reprint.'], ['The connection dropped', 'The screen may be out of date. Take new orders on paper until it is back.']],
  }),
  mac('mac-welcome', 'Greet guests on a second screen', Laptop, ['mac', 'welcome', 'second screen'], {
    intro: 'A screen that faces your guests. After a check-in on this Mac it shows their name and table for a few seconds.',
    before: 'Connect a second display. In System Settings, then Displays, make sure it is not mirroring your main screen.',
    steps: [['Open Get ready', 'Choose Front door, then the welcome screen step.'], ['Click Show a test guest', 'The second screen should greet Alex Example.'], ['Stand where guests will stand', 'Check you can read it from there.']],
    done: 'You answer Yes to Did it look right? Press Command + Shift + W any time to open or close the screen.',
    fail: [['It opened on my own screen', 'Turn off mirroring, close the welcome screen, then open it again.']],
  }),
  mac('mac-checkin', 'Practise a check-in', DoorOpen, ['mac', 'check in', 'practice'], {
    intro: 'Try one check-in before guests arrive. It is a good way to train a new volunteer.',
    before: 'Add a guest named Test. The practice check-in is saved like a real one.',
    steps: [['Open Get ready', 'Choose Front door, then the practice step, and click Open check-in.'], ['Find your test guest', 'Type Test in the search box.'], ['Check them in', 'The badge prints and the welcome screen updates if you set them up.'], ['Go back', 'Click Get ready to return to your list.']],
    done: 'The practice step has a green tick.',
    fail: [['I cannot find the guest', 'Check the spelling and that you opened the right event.']],
  }),
  mac('mac-camera', 'Scan QR codes with the camera', Camera, ['mac', 'camera', 'qr'], {
    intro: 'Your Mac’s camera can read the QR codes on guests’ invites.',
    steps: [['Open Get ready', 'Choose Front door or Host stand, then the camera step.'], ['Click Test camera', 'If your Mac asks to use the camera, click Allow.'], ['Hold up a QR code', 'Check that the picture is clear.']],
    done: 'You can see the picture and answer Yes to Did it look right?',
    fail: [['There is no picture', 'Go to System Settings, then Privacy & Security, then Camera. Turn PlanIt on and reopen the app.'], ['The code will not scan', 'Find the guest by name instead.']],
  }),
  mac('mac-door', 'Lock the Mac to check-in (door mode)', DoorOpen, ['mac', 'door', 'pin', 'kiosk', 'lock'], {
    intro: 'Door mode keeps the Mac full screen on check-in until someone enters your staff PIN. Use it if guests or volunteers can reach the Mac.',
    steps: [['Open Get ready', 'Choose Front door or Manager, then the door lock step.'], ['Click Set PIN and lock', 'Type a PIN of 4 to 8 digits. Check-in fills the screen.'], ['Practise unlocking', 'Press Command + Shift + D and type the same PIN.'], ['Lock it again for your event', 'Press Command + Shift + D and choose a PIN.']],
    done: 'You have unlocked it once with your PIN.',
    fail: [['I forgot the PIN', 'Hold the power button until the Mac turns off, then start it again.']],
  }),
  mac('mac-updates', 'Update the Mac app', RefreshCw, ['mac', 'update', 'version', 'question mark'], {
    intro: 'The app can update itself. Do this before your event day, not during it.',
    before: 'PlanIt must be in your Applications folder. Leave door mode.',
    steps: [['Open the PlanIt menu', 'It is in the bar at the top of your screen.'], ['Click Check for Updates', 'If there is a new version, choose to restart.'], ['Allow access again if asked', 'Your Mac may ask about the camera and microphone.']],
    done: 'Check for Updates says PlanIt is up to date.',
    fail: [['There is a question mark in the Dock', 'Drag that icon off the Dock. Download PlanIt again, drag it into Applications and open it. Your online events are safe.'], ['The update could not be installed', 'Download PlanIt again from the website and replace the old copy.']],
  }),

  ts('ts-overview', 'Getting started with Table Service mode', UtensilsCrossed, ['table service', 'restaurant', 'setup', 'create', 'floor', 'kitchen', 'server'], {
    what: 'A live floor plan, orders and waitlist for a restaurant or seated venue.', when: 'When guests sit at tables and are served. You cannot switch an event to this mode later.',
    steps: [['Create a venue', 'On the home page, start a new event and choose Table Service.'], ['Draw your room', 'On the floor page, press Edit Layout, place your tables, number them and save.'], ['Set timings', 'Open Settings and check the usual meal length.'], ['Give each person a screen', 'Managers use Floor, servers use Server, the kitchen uses the Kitchen screen.']],
    test: 'Seat a party called Test, send one order and check it reaches the kitchen screen.',
    fail: [['A screen will not open', 'Sign in to the venue again on that device.'], ['Is my layout deleted after a week?', 'No. Table service venues are not deleted automatically.']],
  }),
  ts('ts-floor', 'Managing your live floor plan', LayoutGrid, ['floor plan', 'table status', 'seat', 'cleaning'], {
    what: 'A map of your tables showing who is where.', when: 'All through service.',
    steps: [['Pick a table', 'Click it on the map.'], ['Seat a party', 'Enter their name and size, then press Seat Party.'], ['When they leave', 'Press Mark Cleaning.'], ['When it is clean', 'Press Mark Available.']],
    test: 'Change a test table and check it changes on a second device.',
    fail: [['Another device did not change', 'Check its internet connection and reload the page.']],
  }),
  ts('ts-waitlist', 'Walk-in waitlist and estimated wait times', Clock, ['waitlist', 'wait board', 'walk-in', 'queue'], {
    what: 'A queue for walk-ins with a rough wait for each party.', when: 'When all suitable tables are taken.',
    steps: [['Add the party', 'Open the Waitlist tab and add their name and size.'], ['Tell them the estimate', 'It is a guess based on usual meal length.'], ['Mark them notified', 'Use the bell when you call them.'], ['Seat or remove them', 'So the list stays true.']],
    test: 'Add a party called Test, check the estimate, then remove it.',
    fail: [['It says no suitable table', 'The party is larger than every table. Check table sizes in Edit Layout.'], ['Is the wait board private?', 'No. Anyone near that screen can see it.']],
  }),
  ts('ts-reservations', 'Reservations and QR codes', QrCode, ['reservation', 'booking', 'qr'], {
    what: 'Bookings, each with a QR code to scan on arrival.', when: 'When guests book ahead.',
    steps: [['Open the Reservations tab', 'Press New and fill in the booking.'], ['Give the guest the code', 'Open the QR icon on the booking.'], ['When they arrive', 'Scan the code or open the booking, then choose Seat Now.'], ['If they do not come', 'Mark it as a no-show.']],
    test: 'Make a booking called Test, scan its code, then cancel it.',
    fail: [['The code has expired', 'Find the booking by name. You can allow more time in Settings.'], ['It says already seated', 'That code has been used once.']],
  }),
  ts('ts-settings', 'Configuring Table Service settings', Settings, ['settings', 'dining time', 'hours'], {
    what: 'The timings behind wait estimates and bookings.', when: 'Once before opening, and when your pace changes.',
    steps: [['Open Settings', 'From the floor page.'], ['Set the usual meal length', 'This affects every wait estimate.'], ['Set cleaning time and opening hours', 'Use what really happens.'], ['Save', 'Then check an occupied table’s countdown.']],
    test: 'Add a test party to the waitlist and see if the estimate seems right.',
    fail: [['Estimates are wrong', 'Adjust the meal length to match a normal night.']],
  }),
  ts('ts-overview-panel', 'The Table Service overview panel', LayoutGrid, ['overview', 'occupancy', 'summary'], {
    what: 'A summary of free and busy tables, seats taken and staff notes.', when: 'For a quick look before deciding what to do next.',
    steps: [['Open the floor page', 'Sign in as a manager.'], ['Choose Overview', 'It is in the right side panel.'], ['Read the counts and notes', 'Notes are set in Settings.']],
    test: 'Seat a test party and watch the counts change.',
    fail: [['It shows Closed', 'Check your opening hours in Settings.']],
  }),
];
