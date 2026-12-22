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
const mac = make('Mac App');
const ts = make('Table Service');

export const MAC_ARTICLES = [
  mac('mac-overview', 'What the Mac app does', Laptop, ['mac', 'desktop', 'get ready', 'setup'], {
    what: 'PlanIt on your Mac, with printing, a guest welcome screen and a door lock.', when: 'At the front door, in the kitchen, or for the person running the room.',
    steps: [['Open your event', 'Choose it in the list, or paste its link.'], ['Choose Get ready', 'Say whether this Mac is for the front door, the kitchen or a manager.'], ['Follow one step at a time', 'Each step has a test.'], ['Check the readiness list', 'A green tick means PlanIt checked it or you said it worked.']],
    test: 'The readiness list shows what is still missing.',
    fail: [['I do not see Get ready', 'Open an event first. If the page asks you to update, see Updating the Mac app.']],
  }),
  mac('mac-printing', 'Name badges and kitchen tickets', Printer, ['mac', 'badge', 'printer'], {
    what: 'A badge with the guest’s name and table, printed when they check in on this Mac.', when: 'When guests should wear their names.',
    steps: [['Connect the printer', 'Turn it on, load labels and add it in System Settings, Printers and Scanners.'], ['Open Get ready', 'Choose Front door.'], ['Choose the printer and badge size', 'Then press Use this printer. Badge printing turns on.'], ['Print a test badge', 'Answer whether it looked right.']],
    test: 'Press Print test badge and look at the paper.',
    fail: [['Nothing came out', 'Check power, paper and cable. Open the printer queue on the Mac, remove stuck jobs and test again.'], ['It is cut off or blank', 'Choose the badge size that matches the labels, and check the roll is the right way up.'], ['A real badge failed', 'Press Print it again in the warning, or write the badge by hand.']],
  }),
  mac('mac-kitchen', 'Kitchen tickets on the Mac', ChefHat, ['mac', 'ticket', 'kitchen', 'allergy', 'dietary', 'reprint'], {
    what: 'A paper copy of each new order, with allergies in a large box. It is a backup, not your only allergy check.', when: 'Table service, on the Mac in the kitchen.',
    steps: [['Connect an 80 mm receipt printer', 'Load paper and add it on the Mac.'], ['Open Get ready and choose Kitchen', 'Pick the ticket printer. Ticket printing turns on.'], ['Print a test ticket', 'Check the allergy box is easy to read.'], ['Open the kitchen screen', 'Leave it open all service. Tickets only print while it is open.']],
    test: 'Press Print test ticket. It is marked TEST. DO NOT COOK.',
    fail: [['A ticket did not print', 'Tell the kitchen now, using the order and allergy shown in the warning. Then press Print again.'], ['An order is listed as not printed', 'Printing was off when it arrived. Press Tickets, then Print.'], ['I need another copy', 'Press Tickets and choose Print again. The copy is marked reprint.'], ['The connection dropped', 'The last orders stay on screen but may be out of date. Take new orders on paper.'], ['Allergies', 'Always confirm allergies with the server, out loud. A printer can fail or a ticket can get lost.']],
  }),
  mac('mac-welcome', 'Guest welcome screen', Laptop, ['mac', 'welcome', 'second screen'], {
    what: 'A screen facing guests that greets them by name and shows their table.', when: 'At a front door with a second display.',
    steps: [['Connect a second screen', 'Use a cable, or an iPad as a display.'], ['Open Get ready', 'Choose Front door and go to the welcome screen step.'], ['Press Show a test guest', 'The screen should greet Alex Example.']],
    test: 'Stand where guests stand and read the test greeting.',
    fail: [['It opened on my own screen', 'In System Settings, Displays, turn mirroring off. Close the welcome screen and open it again.']],
  }),
  mac('mac-checkin', 'Practise a check-in', DoorOpen, ['mac', 'check in', 'practice'], {
    what: 'One real check-in of a pretend guest.', when: 'Before doors open, especially with a new volunteer.',
    steps: [['Add a guest called Test', 'A practice check-in is saved like any other.'], ['Open check-in', 'Type Test in the search box.'], ['Check them in', 'The badge and welcome screen respond if they are set up.']],
    test: 'Readiness shows a tick once PlanIt sees the check-in.',
    fail: [['I cannot find the guest', 'Check the spelling and that you are in the right event.']],
  }),
  mac('mac-camera', 'QR scanner camera', Camera, ['mac', 'camera', 'qr'], {
    what: 'The Mac camera reading guests’ QR codes.', when: 'When guests arrive with QR invites.',
    steps: [['Open Get ready', 'Go to the camera step.'], ['Press Test camera', 'Click Allow if the Mac asks.'], ['Hold up a QR code', 'Check the picture is clear.']],
    test: 'You should see yourself in the preview.',
    fail: [['No picture', 'In System Settings, Privacy and Security, Camera, switch PlanIt on and reopen it.'], ['Still not working', 'Search for guests by name. It works without a camera.']],
  }),
  mac('mac-door', 'Welcome screen and door mode', DoorOpen, ['mac', 'door', 'pin', 'kiosk', 'lock'], {
    what: 'Door mode fills the screen with check-in until someone types your staff PIN.', when: 'When volunteers or guests can reach the Mac.',
    steps: [['Open Get ready', 'Go to the door lock step.'], ['Press Set PIN and lock', 'Type 4 to 8 digits. Check-in opens full screen.'], ['Unlock once', 'Press Command, Shift and D, then type the PIN.']],
    test: 'Unlocking with your PIN earns the tick.',
    fail: [['Forgot the PIN', 'Hold the power button to shut down the Mac, then start it again.']],
  }),
  mac('mac-updates', 'Updating the Mac app', RefreshCw, ['mac', 'update', 'version', 'question mark'], {
    what: 'The Mac app can replace itself with a newer version.', when: 'Before your event day, not during it.',
    steps: [['Keep PlanIt in Applications', 'Updates do not work from the disk image.'], ['Check now', 'In the menu bar, click PlanIt, then Check for Updates.'], ['Choose Restart now', 'macOS may ask for the camera and microphone again.']],
    test: 'Check for Updates should say you are up to date.',
    fail: [['There is a question mark in the Dock', 'Drag that icon off the Dock. Download PlanIt again, drag it into Applications and open it. Events stored online are not affected.'], ['The update could not be installed', 'Download PlanIt again from the website and replace the old copy.']],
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
