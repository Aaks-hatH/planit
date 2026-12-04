import { useState, useEffect, useCallback, useMemo, useRef, useId, memo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, ArrowUp, Search, X, Share2, Check, Clock, List, Moon, Sun, Link2,
  CalendarDays, UtensilsCrossed, ListChecks, Heart, Users, BookOpen, Newspaper,
} from 'lucide-react';
import { blogAPI } from '../services/api';
import PublicNav from '../components/ui/PublicNav';

// ─── 4 fallback seeds (shown only when the API is unreachable) ────────────────
const SEED_POSTS = [
  {
    _id: 'seed-p1', slug: 'how-to-plan-corporate-event', featured: true, heroColor: '#1d4ed8',
    title: 'How to Plan a Corporate Event That People Actually Want to Attend',
    excerpt: "Corporate events have a reputation problem. Here's how to break the mold and run one people genuinely remember.",
    category: 'Event Planning', tags: ['corporate', 'planning', 'tips'],
    author: 'PlanIt Team', publishDate: '2026-03-10', readTime: 9,
    content: `## The Problem With Most Corporate Events

Mandatory fun. That is what employees whisper as they drag themselves to yet another off-site retreat. Corporate events fail not because of budget, but because nobody defined what success looked like before the calendar invite went out.

The fix is simple: treat your event like a product launch, not a logistics exercise.

## Step 1: Define a Single Outcome

Before you book a venue, write one sentence. What does success look like the day after this event?

- "Our cross-functional teams feel aligned on Q3 priorities."
- "New hires feel genuinely welcomed into our culture."
- "Attendees leave with three things they will use on Monday morning."

Every decision (venue, agenda, catering, activities) should serve that sentence.

## Step 2: Centralize Your Planning

The biggest waste in corporate event planning is duplicated effort across email threads, shared drives, and Slack channels nobody checks. A shared planning workspace gives your team one place for task lists, files, and decisions. When something changes, everyone knows.

## Step 3: Design the Attendee Journey

Think in experiences, not time slots:

1. **Arrival moment**: What is the first thing people see and feel?
2. **First connection**: Intentional seating and conversation starters
3. **Energy management**: Alternate high-focus sessions with social breaks
4. **The memorable moment**: One thing people will still be talking about next week

## Step 4: Check-In Without the Queue

Nothing undermines event confidence like a 40-person line at registration. QR check-in lets your staff process attendees in under three seconds each while you watch real-time attendance numbers from anywhere in the room.

## Step 5: Close the Loop

Send a follow-up within 24 hours: decisions made, resources shared, next steps assigned. If your event chat is already the record, this takes ten minutes.

---

Corporate events that work are not magic. They are methodical.`,
  },
  {
    _id: 'seed-p2', slug: 'restaurant-waitlist-management', featured: true, heroColor: '#ea580c',
    title: 'The Complete Guide to Restaurant Waitlist Management in 2026',
    excerpt: "Walk-in traffic is back and it is brutal without the right system. Here is how to manage your waitlist so guests stay happy and tables turn faster.",
    category: 'Restaurant Management', tags: ['restaurant', 'waitlist', 'operations'],
    author: 'PlanIt Team', publishDate: '2026-03-05', readTime: 7,
    content: `## Why Waitlist Management Is a Competitive Edge

A poorly managed waitlist costs real money. Guests who do not receive a realistic wait time within a few minutes of arriving will often leave, particularly on busy Friday and Saturday nights when they have other options. That is revenue walking out the door before they ever sit down.

## The Three Habits That Kill Waitlists

**The guessed wait time.** "About 20 minutes" from a harried host is almost always wrong. It destroys trust the moment guests are still standing there 35 minutes later.

**Shouting names across a loud room.** It forces guests to hover anxiously near the host stand instead of relaxing at the bar or browsing the menu.

**No visibility into the queue.** Guests who cannot see where they are in line assume they have been forgotten.

## How a Live Wait Board Fixes All Three

A public-facing display showing party name, position in line, and an estimated wait calculated from actual table turn data solves every one of those problems. When a table opens, you tap to seat the next party, the board updates, and the host is free to actually host.

## Building Accurate Wait Estimates

Accurate quotes come from tracking real data, not guessing. After a few weeks of logging actual turn times by table size, day of week, and time of service, your estimates will be consistently close. Guests who get a wait time of 22 minutes and are seated in 24 minutes remember that. Guests who get "about 20 minutes" and wait 40 do not come back.

---

Waitlist management done right turns a frustrating experience into a differentiator.`,
  },
  {
    _id: 'seed-p3', slug: 'qr-checkin-event-guide', featured: false, heroColor: '#16a34a',
    title: 'QR Code Check-In for Events: The Complete Setup Guide',
    excerpt: "Paper guest lists are slow and embarrassing. Here is how to set up QR check-in for any event size in under 30 minutes.",
    category: 'How-To Guides', tags: ['check-in', 'QR code', 'how-to'],
    author: 'PlanIt Team', publishDate: '2026-02-28', readTime: 5,
    content: `## Why QR Check-In Wins Every Time

Clipboards are slow. Scrolling a spreadsheet while a queue builds behind the first guest is a nightmare for your staff and a bad first impression for everyone waiting.

QR check-in is faster, looks more professional, and gives you real-time attendance data you can actually use during the event.

## What You Need

- Your event set up with guest management enabled
- Your guest list imported or entered (CSV works for large lists)
- One phone or tablet per check-in station
- About 30 minutes of prep time

## Step 1: Build Your Guest List

Add each invited guest with their name and email. The system generates a unique QR code for each person automatically. For large events, import a CSV export from your existing spreadsheet.

## Step 2: Send the Invites

Each invite contains the guest's personal QR code. Send via your platform's built-in tool or copy the personalized links into your own email system.

## Step 3: Set Up Your Stations

Open the check-in dashboard on each device. A clear phone camera is all you need, with no dedicated scanner hardware required. Scan speed is under three seconds per guest.

## Step 4: Monitor in Real Time

The organizer view shows percentage checked in, who arrived and when, and walk-ins versus pre-registered guests. Useful for knowing when your crowd has peaked and adjusting staffing accordingly.

## Handling Walk-Ins

Walk-ins are the one scenario QR systems can stumble on. The fix is a simple manual override: tap to add a walk-in by name and they are in the live attendance record instantly.

---

The setup investment is 30 minutes. The payoff is a smooth, professional first impression for every single guest.`,
  },
  {
    _id: 'seed-p4', slug: 'free-event-planning-software-comparison', featured: true, heroColor: '#0891b2',
    title: 'Free Event Planning Software in 2026: An Honest Comparison',
    excerpt: 'We looked at every major free event planning tool and ranked them on what actually matters: ease of setup, guest management, team collaboration, and no hidden costs.',
    category: 'Resources', tags: ['comparison', 'tools', 'free software'],
    author: 'PlanIt Team', publishDate: '2026-02-07', readTime: 10,
    content: `## What We Actually Evaluated

Most tool roundups rank by feature count or interface polish. Neither matters if the tool locks you out mid-event or forces every guest to create an account.

We evaluated tools on four criteria:

- **True zero cost**: no credit card required for core features
- **Frictionless guest experience**: what does a guest actually have to do?
- **Team collaboration**: can your whole team access without individual accounts?
- **Scalability**: does it work for 10 guests and for 500?

## PlanIt

Free with no account required for guests or team members. A planning workspace is shareable via link. Features on the free plan include real-time team chat, QR code check-in, drag-and-drop seating charts, task management with assignees, expense tracking, live polls, and a restaurant floor manager.

Best for events where collaboration and guest management matter more than public ticket sales.

## Eventbrite (Free tier)

Strong for public events that need discoverability. The free tier covers zero-cost ticket events, but Eventbrite charges service fees to ticket buyers even on free tiers, which adds friction for guests at paid events.

Best for public events where you want people to find you through Eventbrite's marketplace.

## Google Workspace

Technically free and extremely flexible, but you are building your own workflow from scratch using Docs, Sheets, and Calendar. There is no event-specific structure, no RSVP management, and no check-in tooling built in.

Best for teams already living in Google Workspace who have time to build a custom setup.

## Luma

Clean interface, good for community events. The free tier limits some automation features and guest capacity is lower than other options.

Best for recurring community meetups where the organizer wants a simple public page.

## Our Take

For most private events (corporate, social, nonprofit), PlanIt's free plan covers more ground than any other option without asking guests to do anything. For public events where discoverability matters, Eventbrite is the right call.

---

The best tool is the one your whole team will actually open.`,
  },
];

const CATEGORIES = ['All', 'Event Planning', 'Restaurant Management', 'How-To Guides', 'Wedding Planning', 'Team Collaboration', 'Resources'];

const CAT_COLORS = {
  'Event Planning':        '#2f5bff',
  'Restaurant Management': '#ff6a1f',
  'How-To Guides':         '#3f9a5b',
  'Wedding Planning':      '#cf5f8d',
  'Team Collaboration':    '#0f0f14',
  'Resources':             '#2a9aa0',
};

const CAT_ICONS = {
  'Event Planning': CalendarDays,
  'Restaurant Management': UtensilsCrossed,
  'How-To Guides': ListChecks,
  'Wedding Planning': Heart,
  'Team Collaboration': Users,
  'Resources': BookOpen,
};

const BLOG_CSS = `
.b-root, .b-root *, .b-root *::before, .b-root *::after { box-sizing: border-box; }
.b-root {
  --b-ink: #14151a; --b-body: #2c2e36; --b-muted: #5f626d; --b-faint: #858893;
  --b-line: #e2e4e8; --b-soft: #eceef1; --b-bg: #f6f7f9; --b-card: #ffffff; --b-accent: #2f5bff;
  --accent: var(--b-accent);
  --b-sans: var(--font-body, system-ui, -apple-system, 'Segoe UI', sans-serif);
  --b-display: var(--font-display, var(--font-body, system-ui, sans-serif));
  --b-serif: 'Source Serif 4', 'Iowan Old Style', Georgia, serif;
  --b-prose: 19px;
  min-height: 100dvh; background: var(--b-bg); color: var(--b-ink);
  font-family: var(--b-sans); font-size: 16px; line-height: 1.5;
  -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
  transition: background-color .25s, color .25s;
}
.b-root[data-theme='dark'] {
  --b-ink: #f2f2ee; --b-body: #d0d1d8; --b-muted: #a2a4af; --b-faint: #7b7e8a;
  --b-line: #2a2c34; --b-soft: #20222a; --b-bg: #0e0f13; --b-card: #16171d; color-scheme: dark;
}
.b-root[data-size='0'] { --b-prose: 17px; }
.b-root[data-size='2'] { --b-prose: 21px; }
.b-root[data-size='3'] { --b-prose: 23px; }
.b-root a:not(.btn) { color: inherit; }
.b-root a { text-decoration: none; }
.b-root button { font-family: inherit; }
.b-root :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 4px; }
.b-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@keyframes b-up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.b-up { animation: b-up .55s cubic-bezier(.22,1,.36,1) both; }

/* reading progress */
.b-progress { position: fixed; inset: 0 0 auto; height: 3px; z-index: 9999; pointer-events: none; }
.b-bar { height: 100%; background: var(--accent); transform-origin: 0 50%; will-change: transform; }

/* layout */
.b-shell { width: min(1120px, 100%); margin: 0 auto; padding: 0 24px; }

/* index hero */
.b-hero { display: grid; gap: 18px; padding: calc(clamp(36px, 7vw, 80px) + 4.5rem + var(--safe-top, 0px)) 0 clamp(28px, 4vw, 44px); }
.b-hero h1 { font-family: var(--b-display); margin: 0; max-width: 11em; font-size: clamp(44px, 8.4vw, 96px); font-weight: 700; line-height: .98; letter-spacing: -.05em; text-wrap: balance; }
.b-hero h1.sm { font-size: clamp(34px, 5.2vw, 58px); letter-spacing: -.04em; }
.b-hero p { margin: 0; max-width: 34em; color: var(--b-muted); font-size: clamp(17px, 2vw, 20px); line-height: 1.5; }

/* controls */
.b-controls { display: flex; align-items: center; gap: 20px; border-bottom: 1px solid var(--b-line); }
.b-tabs { display: flex; align-items: center; gap: 26px; overflow-x: auto; scrollbar-width: none; flex: 1; min-width: 0; }
.b-tabs::-webkit-scrollbar { display: none; }
.b-tab { position: relative; display: inline-flex; align-items: center; gap: 7px; padding: 15px 0; border: 0; background: none; color: var(--b-muted); font-size: 15px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: color .15s; }
.b-tab:hover, .b-tab.active { color: var(--b-ink); }
.b-tab-n { color: var(--b-faint); font-size: 13px; font-weight: 500; font-variant-numeric: tabular-nums; }
.b-tab.active::after { content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: var(--b-ink); }
.b-tools { display: flex; align-items: center; gap: 8px; padding: 8px 0; }
.b-search-wrap { position: relative; width: 210px; transition: width .2s; }
.b-search-wrap:focus-within { width: 290px; }
.b-search { width: 100%; height: 40px; padding: 0 40px 0 38px; border: 1px solid var(--b-line); border-radius: 999px; background: var(--b-card); color: var(--b-ink); font-size: 15px; font-family: inherit; outline: none; transition: border-color .15s; }
.b-search:focus { border-color: var(--b-ink); }
.b-search::placeholder { color: var(--b-faint); }
.b-search-icon { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; color: var(--b-faint); pointer-events: none; }
.b-search-clear { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); display: grid; place-items: center; width: 26px; height: 26px; border: 0; border-radius: 50%; background: var(--b-soft); color: var(--b-muted); cursor: pointer; }
.b-kbd { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); padding: 1px 7px; border: 1px solid var(--b-line); border-radius: 6px; color: var(--b-faint); font-size: 12px; pointer-events: none; }
.b-search-wrap:focus-within .b-kbd { display: none; }
.b-icon-btn { display: grid; place-items: center; width: 40px; height: 40px; border: 1px solid var(--b-line); border-radius: 50%; background: var(--b-card); color: var(--b-ink); cursor: pointer; transition: background .15s; }
.b-icon-btn:hover { background: var(--b-soft); }
.b-count { margin: 18px 0 0; color: var(--b-faint); font-size: 14px; }
.b-count:empty { display: none; }

/* small pieces */
.b-cat { display: inline-flex; align-items: center; gap: 8px; color: var(--b-muted); font-size: 14px; font-weight: 600; }
.b-cat-dot { width: 8px; height: 8px; border-radius: 50%; flex: 0 0 auto; }
.b-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; color: var(--b-faint); font-size: 14px; }
.b-meta > span { display: inline-flex; align-items: center; gap: 6px; }
.b-meta .b-byline { color: var(--b-body); font-weight: 600; gap: 8px; }
.b-new { padding: 2px 9px; border-radius: 999px; background: var(--accent); color: #fff; font-size: 12px; font-weight: 600; }
.b-avatar { display: inline-grid; place-items: center; width: 44px; height: 44px; flex: 0 0 auto; border-radius: 50%; background: var(--accent); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); color: #fff; font-size: 15px; font-weight: 700; }
.b-avatar.sm { width: 24px; height: 24px; font-size: 10px; }

/* cover art */
.b-cover { position: absolute; inset: 0; overflow: hidden; background: var(--c, #2f5bff); transition: transform .7s cubic-bezier(.22,1,.36,1); }
.b-cover::before { content: ''; position: absolute; inset: 0; background: radial-gradient(120% 90% at 88% 0%, rgba(255,255,255,.3), transparent 55%), radial-gradient(90% 80% at 0% 100%, rgba(0,0,0,.3), transparent 60%); }
.b-pat { position: absolute; inset: 0; width: 100%; height: 100%; }
.b-glyph { position: absolute; right: -3%; bottom: -10%; width: min(46%, 320px); height: auto; aspect-ratio: 1; color: #fff; opacity: .26; }

/* lead story */
.b-lead { position: relative; isolation: isolate; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; gap: 56px; min-height: clamp(400px, 52vw, 540px); margin-top: 28px; padding: clamp(24px, 4vw, 48px); border-radius: 28px; }
.b-root a.b-lead:not(.btn) { color: #fff; }
.b-lead > .b-cover { z-index: -1; }
.b-lead::after { content: ''; position: absolute; inset: 0; z-index: -1; background: linear-gradient(to top, rgba(0,0,0,.45), transparent 65%); }
.b-lead:hover > .b-cover { transform: scale(1.03); }
.b-lead-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.b-pill { display: inline-flex; align-items: center; padding: 7px 14px; border-radius: 999px; background: rgba(255,255,255,.18); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); font-size: 14px; font-weight: 600; }
.b-lead-flag { font-size: 14px; font-weight: 600; opacity: .92; }
.b-lead h2 { font-family: var(--b-display); max-width: 15em; margin: 0 0 16px; font-size: clamp(32px, 5.4vw, 62px); font-weight: 700; line-height: 1.03; letter-spacing: -.04em; text-wrap: balance; }
.b-lead-excerpt { max-width: 36em; margin: 0 0 24px; color: rgba(255,255,255,.88); font-size: clamp(16px, 1.8vw, 19px); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.b-lead .b-meta, .b-lead .b-meta .b-byline { color: rgba(255,255,255,.85); }
.b-lead .b-avatar.sm { background: rgba(255,255,255,.22); }

/* feed grid */
.b-section-head { display: flex; align-items: baseline; justify-content: space-between; margin: 56px 0 0; }
.b-section-head h2 { margin: 0; font-family: var(--b-display); font-size: 24px; font-weight: 700; letter-spacing: -.03em; }
.b-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 48px 28px; margin-top: 28px; scroll-margin-top: 100px; }
.b-card { grid-column: span 2; display: flex; flex-direction: column; gap: 18px; }
.b-card.wide { grid-column: span 3; }
.b-card-media { position: relative; isolation: isolate; overflow: hidden; aspect-ratio: 16 / 10; border-radius: 20px; }
.b-card.wide .b-card-media { aspect-ratio: 16 / 9; }
.b-card:hover .b-cover { transform: scale(1.05); }
.b-card-text { display: grid; gap: 10px; }
.b-card-title { margin: 0; font-family: var(--b-display); font-size: clamp(21px, 2.2vw, 26px); font-weight: 650; line-height: 1.18; letter-spacing: -.03em; text-wrap: balance; }
.b-card-title span { background: linear-gradient(currentColor, currentColor) 0 100% / 0 2px no-repeat; transition: background-size .3s; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.b-card:hover .b-card-title span { background-size: 100% 2px; }
.b-card-excerpt { margin: 0; color: var(--b-muted); font-size: 16px; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.b-empty { grid-column: 1 / -1; padding: 72px 16px; text-align: center; color: var(--b-muted); font-size: 17px; }
.b-empty button { display: block; margin: 16px auto 0; padding: 10px 18px; border: 1px solid var(--b-line); border-radius: 999px; background: var(--b-card); color: var(--b-ink); font-size: 14px; font-weight: 600; cursor: pointer; }

/* pagination */
.b-pagination { display: flex; justify-content: center; align-items: center; gap: 6px; margin: 56px 0 8px; }
.b-page-btn { min-width: 40px; height: 40px; padding: 0 14px; border: 0; border-radius: 999px; background: transparent; color: var(--b-muted); font-size: 15px; font-weight: 500; cursor: pointer; transition: background .15s, color .15s; }
.b-page-btn:hover:not(:disabled) { background: var(--b-soft); color: var(--b-ink); }
.b-page-btn:disabled { opacity: .35; cursor: default; }
.b-page-btn.current { background: var(--b-ink); color: var(--b-bg); }

/* CTA */
.b-cta { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 24px; margin: 72px 0 80px; padding: clamp(28px, 4.5vw, 52px); border-radius: 28px; background: var(--accent); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); color: #fff; }
.b-cta h2 { font-family: var(--b-display); margin: 0; max-width: 14em; font-size: clamp(26px, 3.4vw, 38px); font-weight: 700; line-height: 1.08; letter-spacing: -.04em; }
.b-cta-actions { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.b-cta-button { padding: 13px 22px; border-radius: 999px; background: #fff; color: #14151a !important; font-size: 15px; font-weight: 600; white-space: nowrap; transition: transform .15s; }
.b-cta-button:hover { transform: translateY(-1px); }
.b-cta-link { color: rgba(255,255,255,.85) !important; font-size: 15px; font-weight: 500; white-space: nowrap; }
.b-cta-link:hover { color: #fff !important; }

/* footer */
.b-footer { border-top: 1px solid var(--b-line); }
.b-footer-inner { width: min(1120px, 100%); margin: 0 auto; padding: 32px 24px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px 28px; font-size: 14px; }
.b-footer-brand { font-family: var(--b-display); font-weight: 700; letter-spacing: -.02em; }
.b-footer-links { display: flex; flex-wrap: wrap; gap: 8px 22px; }
.b-root .b-footer-links a:not(.btn) { color: var(--b-muted); }
.b-root .b-footer-links a:not(.btn):hover { color: var(--b-ink); }
.b-copyright { color: var(--b-faint); }

/* article header */
.b-article-head { width: min(800px, 100%); margin: 0 auto; padding: calc(clamp(32px, 6vw, 64px) + 4.5rem + var(--safe-top, 0px)) 24px 36px; }
.b-article-cats { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 16px; }
.b-flag { padding: 3px 10px; border-radius: 999px; background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--accent); font-size: 13px; font-weight: 600; }
.b-article-title { font-family: var(--b-display); margin: 22px 0 20px; font-size: clamp(36px, 6.4vw, 68px); font-weight: 700; line-height: 1.02; letter-spacing: -.045em; text-wrap: balance; }
.b-article-dek { margin: 0; max-width: 36em; color: var(--b-muted); font-size: clamp(19px, 2.4vw, 23px); line-height: 1.5; text-wrap: pretty; }
.b-byline-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; margin-top: 36px; }
.b-author-mini { display: flex; align-items: center; gap: 14px; }
.b-author-name { color: var(--b-ink); font-size: 15px; font-weight: 600; }
.b-share-button { display: inline-flex; align-items: center; gap: 7px; height: 40px; padding: 0 16px; border: 1px solid var(--b-line); border-radius: 999px; background: var(--b-card); color: var(--b-ink); font-size: 14px; font-weight: 600; cursor: pointer; transition: background .15s; }
.b-share-button:hover { background: var(--b-soft); }
.b-article-cover { position: relative; isolation: isolate; overflow: hidden; width: min(1120px, calc(100% - 48px)); height: clamp(200px, 32vw, 400px); margin: 0 auto; border-radius: 28px; }

/* article layout */
.b-layout { width: min(1120px, 100%); margin: 56px auto 0; padding: 0 24px; }
.b-article-body { width: min(700px, 100%); margin: 0 auto; }
.b-toc { display: none; }
@media (min-width: 1120px) {
  .b-layout { display: grid; grid-template-columns: 200px minmax(0, 700px); justify-content: center; column-gap: 72px; }
  .b-toc { display: block; position: sticky; top: 112px; align-self: start; }
  .b-article-body { margin: 0; }
}
.b-toc-title { margin: 0 0 12px; color: var(--b-faint); font-size: 14px; font-weight: 600; }
.b-toc ul, .b-toc-pop ul { margin: 0; padding: 0; list-style: none; }
.b-root .b-toc a:not(.btn), .b-root .b-toc-pop a:not(.btn) { display: block; padding: 7px 0 7px 14px; border-left: 2px solid var(--b-line); color: var(--b-muted); font-size: 14px; line-height: 1.35; transition: color .15s, border-color .15s; }
.b-root .b-toc a:not(.btn):hover, .b-root .b-toc-pop a:not(.btn):hover { color: var(--b-ink); }
.b-root .b-toc a.on:not(.btn), .b-root .b-toc-pop a.on:not(.btn) { border-left-color: var(--accent); color: var(--b-ink); font-weight: 600; }

/* prose */
.b-prose > :first-child { margin-top: 0; }
.b-prose p, .b-prose li { font-family: var(--b-serif); color: var(--b-body); font-size: var(--b-prose); line-height: 1.72; }
.b-prose p { margin: 0 0 1.4em; text-wrap: pretty; }
.b-prose h2 { scroll-margin-top: 110px; font-family: var(--b-display); margin: 2.4em 0 .7em; font-size: clamp(26px, 3vw, 34px); font-weight: 700; line-height: 1.15; letter-spacing: -.035em; color: var(--b-ink); }
.b-prose h3 { scroll-margin-top: 110px; font-family: var(--b-display); margin: 2em 0 .5em; font-size: 22px; font-weight: 650; line-height: 1.3; letter-spacing: -.02em; color: var(--b-ink); }
.b-step { display: inline-grid; place-items: center; width: 1.45em; height: 1.45em; margin-right: .5em; border-radius: 50%; background: var(--accent); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); color: #fff; font-size: .62em; font-weight: 700; letter-spacing: 0; vertical-align: .2em; }
.b-prose ul, .b-prose ol { margin: 0 0 1.6em; padding-left: 1.4em; }
.b-prose li { margin-bottom: .6em; padding-left: .3em; }
.b-prose li::marker { color: var(--accent); font-weight: 700; }
.b-prose strong { color: var(--b-ink); font-weight: 650; }
.b-root .b-prose a:not(.btn) { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.b-prose code { padding: .12em .4em; border-radius: 6px; background: var(--b-soft); font: .88em ui-monospace, SFMono-Regular, Menlo, monospace; }
.b-prose pre { margin: 1.8em 0; padding: 18px 20px; overflow-x: auto; border-radius: 14px; background: var(--b-soft); }
.b-prose pre code { padding: 0; background: transparent; font-size: 14px; white-space: pre; }
.b-prose blockquote { margin: 2em 0; padding: .2em 0 .2em 1.3em; border-left: 4px solid var(--accent); }
.b-prose blockquote p { margin: 0; color: var(--b-ink); font-size: 1.22em; font-style: italic; line-height: 1.5; }
.b-prose figure { margin: 2em 0; }
.b-prose figure img { display: block; max-width: 100%; height: auto; border-radius: 16px; }
.b-prose figcaption { margin-top: 10px; color: var(--b-faint); font-size: 14px; }
.b-prose hr { margin: 3rem 0; border: 0; border-top: 1px solid var(--b-line); }
.b-prose p.b-closing { margin: 2.6em 0 0; padding-top: 1.1em; border-top: 3px solid var(--accent); font-family: var(--b-display); color: var(--b-ink); font-size: clamp(22px, 2.6vw, 28px); font-weight: 600; line-height: 1.25; letter-spacing: -.025em; }

/* end of article */
.b-tag-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 48px; }
.b-root a.b-tag:not(.btn) { padding: 7px 14px; border-radius: 999px; background: var(--b-soft); color: var(--b-muted); font-size: 14px; font-weight: 500; transition: background .15s, color .15s; }
.b-root a.b-tag:not(.btn):hover { background: var(--accent); color: #fff; }
.b-end { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; margin-top: 40px; padding: 22px 0; border-top: 1px solid var(--b-line); border-bottom: 1px solid var(--b-line); }
.b-end-label { color: var(--b-muted); font-size: 15px; font-weight: 600; }
.b-end-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.b-root a.b-share-button:not(.btn) { color: var(--b-ink); }
.b-more { width: min(1120px, 100%); margin: 88px auto 0; padding: 0 24px; }
.b-more .b-section-head { margin-top: 0; }
.b-more .b-card, .b-more .b-card.wide { grid-column: span 2; }

/* reading dock */
.b-dock { position: fixed; left: 50%; bottom: calc(16px + env(safe-area-inset-bottom, 0px)); z-index: 60; display: flex; align-items: center; gap: 2px; padding: 6px; border: 1px solid var(--b-line); border-radius: 999px; background: color-mix(in srgb, var(--b-card) 88%, transparent); backdrop-filter: blur(16px) saturate(160%); -webkit-backdrop-filter: blur(16px) saturate(160%); box-shadow: 0 12px 32px rgba(0,0,0,.14); transform: translate(-50%, 140%); opacity: 0; visibility: hidden; transition: transform .35s cubic-bezier(.22,1,.36,1), opacity .25s, visibility 0s .35s; }
.b-dock.show { transform: translate(-50%, 0); opacity: 1; visibility: visible; transition-delay: 0s; }
.b-dock-time { display: inline-flex; align-items: center; gap: 9px; padding: 0 14px 0 10px; font-size: 14px; font-weight: 600; white-space: nowrap; font-variant-numeric: tabular-nums; }
.b-dock-sep { width: 1px; height: 22px; margin: 0 4px; background: var(--b-line); }
.b-dock-btn { display: grid; place-items: center; width: 38px; height: 38px; border: 0; border-radius: 50%; background: transparent; color: var(--b-ink); font-weight: 600; cursor: pointer; transition: background .15s; }
.b-dock-btn:hover:not(:disabled) { background: var(--b-soft); }
.b-dock-btn:disabled { opacity: .3; cursor: default; }
.b-toc-pop { position: fixed; left: 50%; bottom: calc(76px + env(safe-area-inset-bottom, 0px)); z-index: 61; width: min(340px, calc(100% - 32px)); max-height: 50vh; overflow: auto; padding: 14px 16px; transform: translateX(-50%); border: 1px solid var(--b-line); border-radius: 20px; background: var(--b-card); box-shadow: 0 16px 40px rgba(0,0,0,.18); }
@media (min-width: 1120px) { .b-dock-toc, .b-toc-pop { display: none; } }

@media (max-width: 900px) {
  .b-card, .b-card.wide, .b-more .b-card, .b-more .b-card.wide { grid-column: span 3; }
  .b-search-wrap, .b-search-wrap:focus-within { width: 100%; }
}
@media (max-width: 680px) {
  .b-shell, .b-footer-inner, .b-layout, .b-more { padding-left: 20px; padding-right: 20px; }
  .b-article-head { padding-left: 20px; padding-right: 20px; }
  .b-controls { flex-wrap: wrap; gap: 0; }
  .b-tools { order: -1; width: 100%; padding: 0 0 8px; }
  .b-search-wrap { flex: 1; }
  .b-kbd { display: none; }
  .b-lead, .b-article-cover, .b-cta { border-radius: 22px; }
  .b-article-cover { width: calc(100% - 40px); }
  .b-grid { grid-template-columns: 1fr; gap: 40px; }
  .b-card, .b-card.wide, .b-more .b-card, .b-more .b-card.wide { grid-column: auto; }
  .b-cta { flex-direction: column; align-items: flex-start; }
  .b-end { flex-direction: column; align-items: flex-start; }
}
@media (hover: none) { .b-kbd { display: none; } }
@media (prefers-reduced-motion: reduce) {
  .b-root *, .b-root *::before, .b-root *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
`;

const SITE = 'https://planitapp.onrender.com';
// Remembers the index filters so "All stories" returns to the same view
let lastIndexSearch = '';

/* ─── helpers ─────────────────────────────────────────────────────────────── */
const postColor = post => post.heroColor || CAT_COLORS[post.category] || '#2f5bff';
const hashStr = text => [...String(text)].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);
const initials = name => (name || 'PlanIt').split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase();
const readMins = post => post.readTime || Math.max(1, Math.round((post.content || '').split(/\s+/).filter(Boolean).length / 220));
const getTags = post => Array.isArray(post.tags) ? post.tags : (typeof post.tags === 'string' ? post.tags.split(',').map(tag => tag.trim()).filter(Boolean) : []);
const isFresh = post => {
  const time = new Date(`${post.publishDate || post.date}T12:00:00`).getTime();
  return Number.isFinite(time) && Date.now() - time < 14 * 864e5 && Date.now() >= time - 864e5;
};

function fmtDate(date) {
  if (!date) return '';
  try { return new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
  catch { return date; }
}

function readPref(key, fallback) {
  try { return window.localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function writePref(key, value) {
  try { window.localStorage.setItem(key, String(value)); } catch { /* storage unavailable */ }
}

function usePrefs() {
  const [theme, setTheme] = useState(() => readPref('planit-blog-theme', 'light') === 'dark' ? 'dark' : 'light');
  const [size, setSizeState] = useState(() => {
    const saved = Number(readPref('planit-blog-size', '1'));
    return saved >= 0 && saved <= 3 ? saved : 1;
  });
  const toggleTheme = useCallback(() => setTheme(current => {
    const next = current === 'dark' ? 'light' : 'dark';
    writePref('planit-blog-theme', next);
    return next;
  }), []);
  const setSize = useCallback(value => {
    const next = Math.min(3, Math.max(0, value));
    setSizeState(next);
    writePref('planit-blog-size', next);
  }, []);
  return { theme, size, toggleTheme, setSize };
}

/* ─── markdown ────────────────────────────────────────────────────────────── */
const inline = text => text
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/\[([^\]]+)\]\(((?:https?:\/\/|\/|mailto:)[^)\s"]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/`(.+?)`/g, '<code>$1</code>');

const slugify = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';

function parseBlocks(content) {
  const blocks = [], seen = {};
  let list = null, code = null, lastQuote = false;
  const flush = () => { if (list) { blocks.push(list); list = null; } };
  for (const raw of (content || '').trim().split('\n')) {
    const line = raw.replace(/\s+$/, '');
    if (line.startsWith('```')) {
      if (!code) { flush(); code = []; } else { blocks.push({ t: 'code', text: code.join('\n') }); code = null; }
      lastQuote = false; continue;
    }
    if (code) { code.push(raw); continue; }
    const isQuote = line.startsWith('> ');
    const image = line.match(/^!\[(.*?)\]\((https?:\/\/[^)\s"]+)\)$/);
    if (line.startsWith('## ')) {
      flush();
      const text = line.slice(3).trim();
      let id = slugify(text);
      seen[id] = (seen[id] || 0) + 1;
      if (seen[id] > 1) id += `-${seen[id]}`;
      blocks.push({ t: 'h2', text, id });
    }
    else if (line.startsWith('### ')) { flush(); blocks.push({ t: 'h3', text: line.slice(4).trim() }); }
    else if (/^[-*] /.test(line)) { if (!list || list.ordered) { flush(); list = { t: 'list', ordered: false, items: [] }; } list.items.push(line.slice(2)); }
    else if (/^\d+\. /.test(line)) { if (!list || !list.ordered) { flush(); list = { t: 'list', ordered: true, items: [] }; } list.items.push(line.replace(/^\d+\. /, '')); }
    else if (line.trim() === '---') { flush(); blocks.push({ t: 'hr' }); }
    else if (line.trim() === '') flush();
    else if (isQuote) {
      flush();
      const last = blocks[blocks.length - 1];
      if (lastQuote && last?.t === 'quote') last.text += ` ${line.slice(2)}`;
      else blocks.push({ t: 'quote', text: line.slice(2) });
    }
    else if (image) { flush(); blocks.push({ t: 'image', alt: image[1], src: image[2] }); }
    else { flush(); blocks.push({ t: 'p', text: line }); }
    lastQuote = isQuote;
  }
  flush();
  if (code) blocks.push({ t: 'code', text: code.join('\n') });
  // A single closing line after the last divider becomes the article's takeaway
  const n = blocks.length;
  if (n >= 2 && blocks[n - 2].t === 'hr' && blocks[n - 1].t === 'p') { blocks[n - 1].t = 'closing'; blocks.splice(n - 2, 1); }
  return blocks;
}

const Prose = memo(function Prose({ blocks }) {
  return <div className="b-prose">{blocks.map((block, i) => {
    switch (block.t) {
      case 'h2': {
        const step = block.text.match(/^Step (\d+):\s*(.+)$/i);
        return <h2 key={i} id={block.id}>{step
          ? <><span className="b-step"><span className="b-sr">Step </span>{step[1]}</span>{step[2]}</>
          : block.text}</h2>;
      }
      case 'h3': return <h3 key={i}>{block.text}</h3>;
      case 'list': {
        const List = block.ordered ? 'ol' : 'ul';
        return <List key={i}>{block.items.map((item, j) => <li key={j} dangerouslySetInnerHTML={{ __html: inline(item) }} />)}</List>;
      }
      case 'code': return <pre key={i}><code>{block.text}</code></pre>;
      case 'hr': return <hr key={i} />;
      case 'quote': return <blockquote key={i}><p dangerouslySetInnerHTML={{ __html: inline(block.text) }} /></blockquote>;
      case 'image': return <figure key={i}><img src={block.src} alt={block.alt} loading="lazy" />{block.alt && <figcaption>{block.alt}</figcaption>}</figure>;
      case 'closing': return <p key={i} className="b-closing" dangerouslySetInnerHTML={{ __html: inline(block.text) }} />;
      default: return <p key={i} dangerouslySetInnerHTML={{ __html: inline(block.text) }} />;
    }
  })}</div>;
});

/* ─── document head ───────────────────────────────────────────────────────── */
function setMeta(name, content) {
  const isProperty = name.startsWith('og:') || name.startsWith('twitter:') || name.startsWith('article:');
  const attr = isProperty ? 'property' : 'name';
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, name); document.head.appendChild(el); }
  el.setAttribute('content', content || '');
}
function removeMeta(name) {
  const isProperty = name.startsWith('og:') || name.startsWith('twitter:') || name.startsWith('article:');
  document.querySelector(`meta[${isProperty ? 'property' : 'name'}="${name}"]`)?.remove();
}
const META_TAGS = ['description', 'og:title', 'og:description', 'og:url', 'og:type', 'og:site_name', 'twitter:card', 'twitter:title', 'twitter:description', 'article:published_time', 'article:author', 'article:section'];

function InjectCSS() {
  useEffect(() => {
    const styleId = 'planit-blog-v8', fontId = 'planit-blog-fonts';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = BLOG_CSS;
      document.head.appendChild(style);
    }
    if (!document.getElementById(fontId)) {
      const link = document.createElement('link');
      link.id = fontId;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap';
      document.head.appendChild(link);
    }
    return () => {
      document.getElementById(styleId)?.remove();
      document.getElementById(fontId)?.remove();
    };
  }, []);
  return null;
}

/* ─── building blocks ─────────────────────────────────────────────────────── */
function Cover({ post }) {
  const uid = useId().replace(/:/g, '');
  const Icon = CAT_ICONS[post.category] || Newspaper;
  const variant = hashStr(post.slug || post._id || post.title || '') % 4;
  return <div className="b-cover" style={{ '--c': postColor(post) }} aria-hidden="true">
    <svg className="b-pat" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <defs>
        {variant === 0 && <pattern id={uid} width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.6" fill="#fff" fillOpacity=".35" /></pattern>}
        {variant === 1 && <pattern id={uid} width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 0H0V44" fill="none" stroke="#fff" strokeOpacity=".2" /></pattern>}
        {variant === 2 && <pattern id={uid} width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="26" fill="#fff" fillOpacity=".11" /></pattern>}
        {variant === 3 && <pattern id={uid} width="90" height="90" patternUnits="userSpaceOnUse"><circle cx="45" cy="45" r="36" fill="none" stroke="#fff" strokeOpacity=".18" /><circle cx="45" cy="45" r="18" fill="none" stroke="#fff" strokeOpacity=".18" /></pattern>}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${uid})`} />
    </svg>
    <Icon className="b-glyph" strokeWidth={0.75} />
  </div>;
}

function CatLabel({ cat }) {
  return <span className="b-cat">
    <span className="b-cat-dot" style={{ background: CAT_COLORS[cat] || '#9a9aa1' }} />{cat || 'Notes'}
  </span>;
}

function MetaLine({ post, withAuthor = false }) {
  const date = fmtDate(post.publishDate || post.date);
  return <div className="b-meta">
    {withAuthor && post.author && <span className="b-byline"><span className="b-avatar sm" aria-hidden="true">{initials(post.author)}</span>{post.author}</span>}
    {date && <span>{date}</span>}
    <span><Clock size={14} aria-hidden="true" />{readMins(post)} min read</span>
    {isFresh(post) && <span className="b-new">New</span>}
  </div>;
}

// Real links (crawlable, open-in-new-tab works) that still navigate in-app on a normal click
function postLink(post, onRead) {
  return {
    href: `/blog/${post.slug}`,
    onClick: event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      onRead(post);
    },
  };
}

function StoryCard({ post, onRead, wide = false }) {
  return <a className={`b-card${wide ? ' wide' : ''}`} {...postLink(post, onRead)}>
    <div className="b-card-media"><Cover post={post} /></div>
    <div className="b-card-text">
      <CatLabel cat={post.category} />
      <h3 className="b-card-title"><span>{post.title}</span></h3>
      {post.excerpt && <p className="b-card-excerpt">{post.excerpt}</p>}
      <MetaLine post={post} />
    </div>
  </a>;
}

function PostFooter({ children }) {
  return <footer className="b-footer"><div className="b-footer-inner">
    <a href="/blog" className="b-footer-brand">PlanIt Journal</a>
    <div className="b-footer-links">{children}</div>
    <span className="b-copyright">© 2026 PlanIt, by Aakshat Hariharan</span>
  </div></footer>;
}

function CtaBand() {
  return <aside className="b-cta">
    <h2>Plan the details. Enjoy the moment.</h2>
    <div className="b-cta-actions">
      <a href="/" className="b-cta-button">Explore PlanIt</a>
      <a href="/discover" className="b-cta-link">Discover events</a>
    </div>
  </aside>;
}

/* ─── article scroll tracking ─────────────────────────────────────────────── */
function useArticleScroll(ref, ids) {
  const [state, setState] = useState({ progress: 0, active: null, past: false });
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const span = rect.height - vh * 0.5;
      const raw = span > 0 ? (vh * 0.25 - rect.top) / span : 0;
      const progress = Math.round(Math.min(1, Math.max(0, raw)) * 500) / 500;
      let active = null;
      for (const id of ids) {
        const heading = document.getElementById(id);
        if (heading && heading.getBoundingClientRect().top <= 140) active = id;
      }
      const past = window.scrollY > 320;
      setState(prev => prev.progress === progress && prev.active === active && prev.past === past ? prev : { progress, active, past });
    };
    const schedule = () => { if (!raf) raf = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [ref, ids]);
  return state;
}

function Ring({ progress }) {
  const circumference = 56.55;
  return <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="none" stroke="var(--b-line)" strokeWidth="3" />
    <circle cx="12" cy="12" r="9" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round"
      strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)} transform="rotate(-90 12 12)" />
  </svg>;
}

/* ─── article ─────────────────────────────────────────────────────────────── */
function ArticleView({ post, allPosts, onBack, onTag, prefs }) {
  const articleRef = useRef(null);
  const popRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const blocks = useMemo(() => parseBlocks(post.content), [post.content]);
  const headings = useMemo(() => blocks.filter(block => block.t === 'h2'), [blocks]);
  const ids = useMemo(() => headings.map(heading => heading.id), [headings]);
  const { progress, active, past } = useArticleScroll(articleRef, ids);
  const tags = getTags(post);
  const color = postColor(post);
  const minsLeft = Math.max(1, Math.ceil(readMins(post) * (1 - progress)));

  const keepReading = useMemo(() => {
    const others = allPosts.filter(item => item._id !== post._id);
    return [...others.filter(item => item.category === post.category), ...others.filter(item => item.category !== post.category)].slice(0, 3);
  }, [allPosts, post._id, post.category]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const url = `${SITE}/blog/${post.slug}`;
    document.title = `${post.title} | PlanIt`;
    setMeta('description', post.excerpt || '');
    setMeta('og:title', post.title);
    setMeta('og:description', post.excerpt || '');
    setMeta('og:url', url);
    setMeta('og:type', 'article');
    setMeta('og:site_name', 'PlanIt Journal');
    setMeta('twitter:card', 'summary');
    setMeta('twitter:title', post.title);
    setMeta('twitter:description', post.excerpt || '');
    setMeta('article:published_time', post.publishDate || '');
    setMeta('article:author', post.author || 'PlanIt Team');
    setMeta('article:section', post.category || 'Event Planning');
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = url;
    return () => {
      document.title = 'PlanIt Journal';
      META_TAGS.forEach(removeMeta);
      document.querySelector('link[rel="canonical"]')?.remove();
    };
  }, [post._id, post.author, post.category, post.excerpt, post.publishDate, post.slug, post.title]);

  useEffect(() => {
    if (!tocOpen) return undefined;
    const onKey = event => { if (event.key === 'Escape') setTocOpen(false); };
    const onDown = event => {
      if (popRef.current?.contains(event.target) || event.target.closest?.('.b-dock')) return;
      setTocOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [tocOpen]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { setCopied(false); }
  };
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: post.title, text: post.excerpt || '', url: window.location.href }); return; }
      catch (error) { if (error?.name === 'AbortError') return; }
    }
    copyLink();
  };
  const jump = id => {
    setTocOpen(false);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  };
  const toTop = () => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };
  const tocLinks = headings.map(heading => <li key={heading.id}>
    <a href={`#${heading.id}`} className={active === heading.id ? 'on' : ''} aria-current={active === heading.id ? 'location' : undefined}
      onClick={event => { event.preventDefault(); jump(heading.id); }}>{heading.text}</a>
  </li>);
  const shareUrl = encodeURIComponent(`${SITE}/blog/${post.slug}`);
  const shareText = encodeURIComponent(post.title);

  return <div className="b-root" data-theme={prefs.theme} data-size={prefs.size} style={{ '--accent': color }}>
    <div className="b-progress" aria-hidden="true"><div className="b-bar" style={{ transform: `scaleX(${progress})` }} /></div>
    <PublicNav showCta={false} actions={<button className="pi-nav-link" onClick={() => onBack()}><ArrowLeft size={15} /> All stories</button>} />

    <header className="b-article-head">
      <div className="b-article-cats b-up">
        <CatLabel cat={post.category} />
        {post.featured && <span className="b-flag">Editor’s pick</span>}
      </div>
      <h1 className="b-article-title b-up" style={{ animationDelay: '.04s' }}>{post.title}</h1>
      {post.excerpt && <p className="b-article-dek b-up" style={{ animationDelay: '.08s' }}>{post.excerpt}</p>}
      <div className="b-byline-row b-up" style={{ animationDelay: '.12s' }}>
        <div className="b-author-mini">
          <span className="b-avatar" aria-hidden="true">{initials(post.author)}</span>
          <div>
            <div className="b-author-name">{post.author || 'PlanIt Team'}</div>
            <MetaLine post={post} />
          </div>
        </div>
        <button className="b-share-button" onClick={share} aria-label={copied ? 'Link copied' : 'Share this story'}>
          {copied ? <><Check size={15} /> Copied</> : <><Share2 size={15} /> Share</>}
        </button>
      </div>
    </header>

    <div className="b-article-cover"><Cover post={post} /></div>

    <div className="b-layout">
      {headings.length > 1 && <nav className="b-toc" aria-label="In this article">
        <p className="b-toc-title">In this article</p>
        <ul>{tocLinks}</ul>
      </nav>}

      <article className="b-article-body" ref={articleRef}>
        <Prose blocks={blocks} />
        {tags.length > 0 && <div className="b-tag-row">{tags.map(tag => <a key={tag} className="b-tag" href={`/blog?q=${encodeURIComponent(tag)}`}
          onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            onTag(tag);
          }}>{tag}</a>)}</div>}
        <div className="b-end">
          <span className="b-end-label">Share this story</span>
          <div className="b-end-actions">
            <button className="b-share-button" onClick={copyLink}>{copied ? <><Check size={15} /> Copied</> : <><Link2 size={15} /> Copy link</>}</button>
            <a className="b-share-button" href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`} target="_blank" rel="noopener noreferrer">Post on X</a>
            <a className="b-share-button" href={`https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          </div>
        </div>
      </article>
    </div>

    <section className="b-more" aria-label="More stories">
      {keepReading.length > 0 && <>
        <div className="b-section-head"><h2>Keep reading</h2></div>
        <div className="b-grid">{keepReading.map(item => <StoryCard key={item._id} post={item} onRead={onBack} />)}</div>
      </>}
      <CtaBand />
    </section>

    <PostFooter>{[['Home', '/'], ['Discover', '/discover'], ['Help', '/help'], ['Privacy', '/privacy']].map(([label, href]) => <a key={label} href={href}>{label}</a>)}</PostFooter>

    {tocOpen && headings.length > 1 && <nav className="b-toc-pop" ref={popRef} aria-label="In this article"><ul>{tocLinks}</ul></nav>}
    <div className={`b-dock${past ? ' show' : ''}`} role="toolbar" aria-label="Reading tools">
      <span className="b-dock-time"><Ring progress={progress} />{progress >= 0.98 ? 'Finished' : `${minsLeft} min left`}</span>
      <span className="b-dock-sep" aria-hidden="true" />
      {headings.length > 1 && <button className="b-dock-btn b-dock-toc" onClick={() => setTocOpen(open => !open)} aria-expanded={tocOpen} aria-label="Jump to a section"><List size={18} /></button>}
      <button className="b-dock-btn" style={{ fontSize: 13 }} onClick={() => prefs.setSize(prefs.size - 1)} disabled={prefs.size === 0} aria-label="Smaller text">A</button>
      <button className="b-dock-btn" style={{ fontSize: 19 }} onClick={() => prefs.setSize(prefs.size + 1)} disabled={prefs.size === 3} aria-label="Larger text">A</button>
      <button className="b-dock-btn" onClick={prefs.toggleTheme} aria-label={prefs.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
        {prefs.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      <button className="b-dock-btn" onClick={toTop} aria-label="Back to top"><ArrowUp size={18} /></button>
    </div>
  </div>;
}

/* ─── index ───────────────────────────────────────────────────────────────── */
function BlogIndex({ posts, loading, onRead, prefs }) {
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const searchRef = useRef(null);
  const feedRef = useRef(null);
  const perPage = 9;
  const category = params.get('cat') || 'All';
  const query = params.get('q') || '';

  const setFilters = next => {
    const merged = new URLSearchParams(params);
    Object.entries(next).forEach(([key, value]) => { if (value && value !== 'All') merged.set(key, value); else merged.delete(key); });
    setParams(merged, { replace: true });
  };

  useEffect(() => { lastIndexSearch = params.toString() ? `?${params.toString()}` : ''; }, [params]);
  useEffect(() => { setPage(1); }, [category, query]);
  useEffect(() => {
    document.title = 'PlanIt Journal';
    const onKey = event => {
      const tag = event.target?.tagName;
      if (event.key !== '/' || tag === 'INPUT' || tag === 'TEXTAREA' || event.target?.isContentEditable) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Only show filters that actually have posts (known order first, then any new CMS categories)
  const used = new Set(posts.map(post => post.category).filter(Boolean));
  const categories = [...CATEGORIES.slice(1).filter(item => used.has(item)), ...[...used].filter(item => !CATEGORIES.includes(item))];
  const counts = posts.reduce((acc, post) => { acc[post.category] = (acc[post.category] || 0) + 1; return acc; }, {});
  const featuredPost = posts.find(post => post.featured) || posts[0];
  const normalizedQuery = query.trim().toLowerCase();
  const showFeature = Boolean(featuredPost && category === 'All' && !normalizedQuery);
  const filtered = posts.filter(post => {
    const categoryMatch = category === 'All' || post.category === category;
    const searchMatch = !normalizedQuery || [post.title, post.excerpt, post.author, post.category, ...getTags(post)]
      .filter(Boolean).some(value => String(value).toLowerCase().includes(normalizedQuery));
    return categoryMatch && searchMatch;
  });
  const stories = filtered.filter(post => !showFeature || post._id !== featuredPost?._id);
  const pageCount = Math.ceil(stories.length / perPage);
  const visibleStories = stories.slice((page - 1) * perPage, page * perPage);
  const filtering = category !== 'All' || normalizedQuery;
  const countText = loading
    ? 'Loading…'
    : filtering ? `${filtered.length} ${filtered.length === 1 ? 'story' : 'stories'}${category !== 'All' ? ` in ${category}` : ''}` : '';
  const goPage = number => {
    setPage(number);
    window.requestAnimationFrame(() => feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  return <div className="b-root" data-theme={prefs.theme}>
    <PublicNav showCta={false} actions={<a href="/?start=events" className="btn btn-primary btn-sm">Plan with PlanIt <ArrowRight size={14} /></a>} />

    <main className="b-shell">
      <section className="b-hero">
        <h1 className={`b-up${filtering ? ' sm' : ''}`}>{normalizedQuery ? `Results for “${query.trim()}”` : category === 'All' ? 'Good plans make good gatherings.' : category}</h1>
        {!filtering && <p className="b-up" style={{ animationDelay: '.06s' }}>Practical guides for running events, restaurants and teams that stay organized.</p>}
      </section>

      <div className="b-controls">
        <div className="b-tabs" role="group" aria-label="Filter stories by category">
          <button className={`b-tab${category === 'All' ? ' active' : ''}`} onClick={() => setFilters({ cat: 'All' })} aria-pressed={category === 'All'}>All<span className="b-tab-n">{posts.length}</span></button>
          {categories.map(item => <button key={item} className={`b-tab${category === item ? ' active' : ''}`} onClick={() => setFilters({ cat: item })} aria-pressed={category === item}>{item}<span className="b-tab-n">{counts[item] || 0}</span></button>)}
        </div>
        <div className="b-tools">
          <div className="b-search-wrap">
            <Search className="b-search-icon" aria-hidden="true" />
            <input ref={searchRef} className="b-search" aria-label="Search stories" placeholder="Search stories" value={query}
              onChange={event => setFilters({ q: event.target.value })}
              onKeyDown={event => { if (event.key === 'Escape') { if (query) setFilters({ q: '' }); else event.currentTarget.blur(); } }} />
            {query ? <button className="b-search-clear" onClick={() => setFilters({ q: '' })} aria-label="Clear search"><X size={14} /></button> : <span className="b-kbd" aria-hidden="true">/</span>}
          </div>
          <button className="b-icon-btn" onClick={prefs.toggleTheme} aria-label={prefs.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            {prefs.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </div>
      <p className="b-count" aria-live="polite">{countText}</p>

      {showFeature && featuredPost && <a className="b-lead" aria-label={`Featured story: ${featuredPost.title}`} {...postLink(featuredPost, onRead)}>
        <Cover post={featuredPost} />
        <div className="b-lead-top"><span className="b-pill">{featuredPost.category || 'Notes'}</span><span className="b-lead-flag">Editor’s pick</span></div>
        <div>
          <h2>{featuredPost.title}</h2>
          {featuredPost.excerpt && <p className="b-lead-excerpt">{featuredPost.excerpt}</p>}
          <MetaLine post={featuredPost} withAuthor />
        </div>
      </a>}

      {showFeature && stories.length > 0 && <div className="b-section-head"><h2>Latest stories</h2></div>}

      <section className="b-grid" ref={feedRef} aria-label="Stories">
        {visibleStories.length > 0
          ? visibleStories.map((post, index) => <StoryCard key={post._id} post={post} onRead={onRead} wide={index < 2} />)
          : filtered.length === 0
            ? <div className="b-empty">{normalizedQuery ? `Nothing matches “${query.trim()}”.` : 'No stories here yet.'}<button onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</button></div>
            : null}
      </section>

      {pageCount > 1 && <nav className="b-pagination" aria-label="Story pages">
        <button className="b-page-btn" onClick={() => goPage(Math.max(1, page - 1))} disabled={page === 1}>Previous</button>
        {Array.from({ length: pageCount }, (_, index) => index + 1).map(number => <button key={number} className={`b-page-btn${page === number ? ' current' : ''}`} onClick={() => goPage(number)} aria-current={page === number ? 'page' : undefined}>{number}</button>)}
        <button className="b-page-btn" onClick={() => goPage(Math.min(pageCount, page + 1))} disabled={page === pageCount}>Next</button>
      </nav>}

      <CtaBand />
    </main>

    <PostFooter>{[['Home', '/'], ['Discover', '/discover'], ['Help', '/help'], ['Status', '/status'], ['Privacy', '/privacy'], ['Terms', '/terms']].map(([label, href]) => <a key={label} href={href}>{label}</a>)}</PostFooter>
  </div>;
}

/* ─── route entry ─────────────────────────────────────────────────────────── */
export default function Blog() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const prefs = usePrefs();
  const [posts, setPosts] = useState(SEED_POSTS);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);

  const sorted = useMemo(() => [...posts].sort((a, b) => String(b.publishDate || b.date || '').localeCompare(String(a.publishDate || a.date || ''))), [posts]);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await blogAPI.list({ limit: 50 });
      if (data?.posts?.length > 0) setPosts(data.posts);
    } catch { /* retain fallback articles when the CMS is unavailable */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);
  useEffect(() => {
    if (!slug) { setActive(null); return; }
    const found = posts.find(post => post.slug === slug);
    if (found) { setActive(found); return; }
    blogAPI.getBySlug(slug)
      .then(({ data }) => { if (data?.post) setActive(data.post); else navigate('/blog', { replace: true }); })
      .catch(() => navigate('/blog', { replace: true }));
  }, [slug, posts, navigate]);

  const read = post => { setActive(post); navigate(`/blog/${post.slug}`); window.scrollTo({ top: 0 }); };
  const back = next => {
    if (next?.slug) { read(next); return; }
    setActive(null); navigate(`/blog${lastIndexSearch}`); window.scrollTo({ top: 0 });
  };
  const openTag = tag => {
    lastIndexSearch = `?q=${encodeURIComponent(tag)}`;
    setActive(null); navigate(`/blog${lastIndexSearch}`); window.scrollTo({ top: 0 });
  };

  return <>
    <InjectCSS />
    {active
      ? <ArticleView key={active._id || active.slug} post={active} allPosts={sorted} onBack={back} onTag={openTag} prefs={prefs} />
      : <BlogIndex posts={sorted} loading={loading} onRead={read} prefs={prefs} />}
  </>;
}
