// The Mac app download and its first-open steps, shared by the install guide and the Help page.
// Set VITE_MAC_DMG_URL to the public link of PlanIt.dmg.
export const MAC_DMG_URL = import.meta.env.VITE_MAC_DMG_URL || '';

export const MAC_STEPS = [
  { title: 'Download PlanIt.dmg', body: 'One file works on both Apple silicon and Intel Macs. It lands in your Downloads folder.' },
  { title: 'Drag PlanIt into Applications', body: 'Double-click PlanIt.dmg, then drag the PlanIt icon onto the Applications folder in the window that opens.' },
  { title: 'Open PlanIt once, then click Done', body: 'Open it from Applications. macOS says it could not verify PlanIt, because the app is not notarized by Apple. Click Done, not Move to Trash.' },
  { title: 'Open Privacy & Security', body: 'Click the Apple menu, then System Settings, then Privacy & Security. Scroll down to the Security section.' },
  { title: 'Click Open Anyway', body: 'Next to the message that PlanIt was blocked, click Open Anyway. The button only stays for about an hour; if it is missing, open PlanIt again first.' },
  { title: 'Confirm it is you', body: 'Click Open Anyway again if asked, then use Touch ID or your Mac password. You only do this once.' },
  { title: 'Allow camera and microphone', body: 'Click Allow when PlanIt asks: the camera scans guest QR codes and the microphone runs the walkie-talkie. Then sign in as usual.' },
];

export const MAC_TROUBLE = [
  { title: 'On macOS 14 Sonoma or older', body: 'In Applications, hold Control and click PlanIt, choose Open, then click Open.' },
  { title: 'It says PlanIt is damaged', body: 'Open Terminal, paste this and press Return, then open PlanIt again: xattr -dr com.apple.quarantine /Applications/PlanIt.app' },
  { title: 'You clicked Don\u2019t Allow by mistake', body: 'Go to System Settings, Privacy & Security, then Camera or Microphone, switch PlanIt on and reopen it.' },
];

// "owner/repo", read from the download link, so the Credits page can ask GitHub for the newest version.
export const MAC_REPO = MAC_DMG_URL.match(/github\.com\/([^/]+\/[^/]+)\/releases\//)?.[1] || '';
