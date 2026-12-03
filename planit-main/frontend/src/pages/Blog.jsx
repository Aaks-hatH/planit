import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Search, X, Share2, Check, Bookmark, ChevronDown, ChevronRight, Grid2X2, List, BookOpen, ArrowUpRight, Type, Sun, Moon } from 'lucide-react';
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

Every decision — venue, agenda, catering, activities — should serve that sentence.

## Step 2: Centralize Your Planning

The biggest waste in corporate event planning is duplicated effort across email threads, shared drives, and Slack channels nobody checks. A shared planning workspace gives your team one place for task lists, files, and decisions. When something changes, everyone knows.

## Step 3: Design the Attendee Journey

Think in experiences, not time slots:

1. **Arrival moment** — What is the first thing people see and feel?
2. **First connection** — Intentional seating and conversation starters
3. **Energy management** — Alternate high-focus sessions with social breaks
4. **The memorable moment** — One thing people will still be talking about next week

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

Open the check-in dashboard on each device. A clear phone camera is all you need — no dedicated scanner hardware required. Scan speed is under three seconds per guest.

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

- **True zero cost** — no credit card required for core features
- **Frictionless guest experience** — what does a guest actually have to do?
- **Team collaboration** — can your whole team access without individual accounts?
- **Scalability** — does it work for 10 guests and for 500?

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

For most private events — corporate, social, nonprofit — PlanIt's free plan covers more ground than any other option without asking guests to do anything. For public events where discoverability matters, Eventbrite is the right call.

---

The best tool is the one your whole team will actually open.`,
  },
];

const CATEGORIES = ['All', 'Event Planning', 'Restaurant Management', 'How-To Guides', 'Wedding Planning', 'Team Collaboration', 'Resources'];

// Editorial category accents.
const CAT_COLORS = {
  'Event Planning': '#b58a20',
  'Restaurant Management': '#d27642',
  'How-To Guides': '#5d8b70',
  'Wedding Planning': '#bd718a',
  'Team Collaboration': '#6f7d9b',
  'Resources': '#579497',
};

const BLOG_CSS = `
.b-root, .b-root *, .b-root *::before, .b-root *::after { box-sizing: border-box; }
.b-root {
  --b-ink: #151515; --b-body: #414146; --b-muted: #73737a; --b-faint: #92929a;
  --b-line: #e6e3dd; --b-soft: #f1efe9; --b-bg: #fbfaf7; --b-paper: #fff;
  --b-accent: #e7b928; --b-display: var(--font-display, Georgia, serif); --b-sans: var(--font-body, Inter, Arial, sans-serif);
  min-height: 100dvh; background: var(--b-bg); color: var(--b-ink); font-family: var(--b-sans);
  font-size: 16px; line-height: 1.5; -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility;
}
.b-root a { color: inherit; text-decoration: none; }
.b-root button, .b-root input, .b-root select { font: inherit; }
.b-root button { color: inherit; }
.b-root :focus-visible { outline: 3px solid var(--b-accent); outline-offset: 3px; border-radius: 5px; }
.b-progress { position: fixed; inset: 0 0 auto; height: 3px; z-index: 9999; pointer-events: none; background: transparent; }
.b-bar { height: 100%; background: var(--b-accent); transition: width .08s linear; }
@keyframes b-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.b-up { animation: b-rise .55s cubic-bezier(.2,.8,.2,1) both; }
.b-up-delay { animation-delay: .08s; }
.b-shell { width: min(1240px, 100%); margin: 0 auto; padding: 0 34px; }
.b-masthead { padding: clamp(38px, 6vw, 76px) 0 34px; }
.b-masthead-top { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding-bottom: 18px; border-bottom: 1px solid var(--b-ink); }
.b-publication { display: inline-flex; align-items: center; gap: 11px; font-size: 12px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; }
.b-publication-mark { display: grid; width: 28px; height: 28px; place-items: center; border-radius: 8px; background: var(--b-ink); color: var(--b-accent); font-family: var(--b-display); font-size: 17px; font-weight: 800; letter-spacing: -.08em; }
.b-masthead-date { color: var(--b-muted); font-size: 12px; font-weight: 650; letter-spacing: .1em; text-transform: uppercase; }
.b-masthead-copy { display: grid; grid-template-columns: minmax(0,1.15fr) minmax(220px,.55fr); align-items: end; gap: 44px; padding-top: 35px; }
.b-masthead h1 { max-width: 820px; margin: 0; font-family: var(--b-display); font-size: clamp(48px, 7.4vw, 92px); line-height: .94; letter-spacing: -.065em; font-weight: 750; }
.b-masthead h1 span { color: #9a9a9a; }
.b-masthead-dek { max-width: 340px; margin: 0 0 6px; color: var(--b-muted); font-size: 16px; line-height: 1.65; }
.b-masthead-dek strong { color: var(--b-ink); font-weight: 700; }
.b-edition-strip { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 13px 0; border-top: 1px solid var(--b-line); border-bottom: 1px solid var(--b-line); color: var(--b-muted); font-size: 11px; font-weight: 750; letter-spacing: .14em; text-transform: uppercase; }
.b-edition-strip strong { color: var(--b-ink); }
.b-edition-right { display: flex; align-items: center; gap: 8px; }
.b-live-dot { width: 7px; height: 7px; border-radius: 50%; background: #5b9d70; box-shadow: 0 0 0 4px rgba(91,157,112,.12); }
.b-controls { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 20px; align-items: center; margin-top: 30px; }
.b-tabs { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; min-width: 0; padding: 2px 0 5px; }
.b-tabs::-webkit-scrollbar { display: none; }
.b-tab { flex: 0 0 auto; padding: 9px 14px; border: 1px solid transparent; border-radius: 999px; background: transparent; color: var(--b-muted); font-size: 13px; font-weight: 650; cursor: pointer; transition: .18s ease; white-space: nowrap; }
.b-tab:hover { color: var(--b-ink); background: var(--b-soft); }
.b-tab.active { border-color: var(--b-ink); background: var(--b-ink); color: #fff; }
.b-control-tools { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
.b-search-wrap { position: relative; width: 190px; transition: width .2s ease; }
.b-search-wrap:focus-within { width: 235px; }
.b-search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 15px; height: 15px; color: var(--b-faint); pointer-events: none; }
.b-search { width: 100%; height: 40px; padding: 0 34px 0 36px; border: 1px solid var(--b-line); border-radius: 999px; outline: none; background: var(--b-paper); color: var(--b-ink); font-size: 13px; }
.b-search::placeholder { color: var(--b-faint); }
.b-search:focus { border-color: #b6b2a9; }
.b-search-clear { position: absolute; right: 9px; top: 50%; transform: translateY(-50%); display: grid; place-items: center; width: 24px; height: 24px; border: 0; border-radius: 50%; background: transparent; color: var(--b-muted); cursor: pointer; }
.b-tool-button { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 40px; padding: 0 13px; border: 1px solid var(--b-line); border-radius: 999px; background: var(--b-paper); color: var(--b-body); font-size: 13px; font-weight: 650; cursor: pointer; transition: .18s ease; white-space: nowrap; }
.b-tool-button:hover { border-color: #b8b4ab; color: var(--b-ink); transform: translateY(-1px); }
.b-tool-button.active { border-color: var(--b-ink); background: var(--b-ink); color: #fff; }
.b-tool-button svg { width: 15px; height: 15px; }
.b-select-wrap { position: relative; }
.b-sort { height: 40px; padding: 0 30px 0 13px; appearance: none; border: 1px solid var(--b-line); border-radius: 999px; background: var(--b-paper); color: var(--b-body); font-size: 13px; font-weight: 650; cursor: pointer; }
.b-sort-icon { position: absolute; right: 11px; top: 50%; transform: translateY(-50%); width: 13px; height: 13px; pointer-events: none; color: var(--b-muted); }
.b-countline { display: flex; justify-content: space-between; gap: 12px; margin: 20px 0 16px; color: var(--b-faint); font-size: 12px; font-weight: 650; letter-spacing: .08em; text-transform: uppercase; }
.b-countline strong { color: var(--b-ink); }
.b-featured { position: relative; display: grid; grid-template-columns: minmax(0,1.04fr) minmax(340px,.96fr); min-height: 440px; overflow: hidden; margin: 28px 0 56px; border-radius: 5px; background: #181818; color: #fff; isolation: isolate; }
.b-featured-copy { position: relative; z-index: 2; display: flex; flex-direction: column; justify-content: space-between; align-items: flex-start; padding: clamp(30px,5vw,62px); }
.b-featured-copy .b-cat { color: rgba(255,255,255,.7); }
.b-featured-copy .b-cat-dot { box-shadow: 0 0 0 4px rgba(255,255,255,.1); }
.b-featured-label { display: inline-flex; align-items: center; gap: 8px; color: var(--b-accent); font-size: 11px; font-weight: 800; letter-spacing: .15em; text-transform: uppercase; }
.b-featured-label::before { content: ''; width: 18px; height: 1px; background: currentColor; }
.b-featured-title { max-width: 650px; margin: 22px 0 15px; font-family: var(--b-display); font-size: clamp(34px,4.8vw,61px); font-weight: 720; line-height: 1.02; letter-spacing: -.045em; }
.b-featured-excerpt { max-width: 540px; margin: 0 0 25px; color: rgba(255,255,255,.67); font-size: 16px; line-height: 1.7; }
.b-featured .b-meta { color: rgba(255,255,255,.57); }
.b-featured .b-meta .b-byline { color: #fff; }
.b-featured-visual { position: relative; min-height: 360px; overflow: hidden; background: radial-gradient(circle at 72% 32%, rgba(245,195,66,.95), transparent 26%), linear-gradient(138deg,#2d3138,#151515 70%); }
.b-art { position: relative; min-height: 190px; overflow: hidden; background: var(--art-bg, linear-gradient(135deg,#343941,#151515)); isolation: isolate; }
.b-art img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .7s cubic-bezier(.2,.8,.2,1); }
.b-art.has-image::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg,rgba(0,0,0,.48),transparent 65%); z-index: 1; }
.b-art-generated { position: absolute; inset: 0; overflow: hidden; background: radial-gradient(circle at 77% 22%, color-mix(in srgb,var(--art-color,#d9aa34) 92%,white 8%), transparent 24%), linear-gradient(130deg,color-mix(in srgb,var(--art-color,#d9aa34) 33%,#252525),#111 78%); }
.b-art-generated::before { content: ''; position: absolute; width: 60%; aspect-ratio: 1; right: -10%; bottom: -55%; border: 1px solid rgba(255,255,255,.24); border-radius: 50%; box-shadow: 0 0 0 30px rgba(255,255,255,.035),0 0 0 70px rgba(255,255,255,.025),0 0 0 120px rgba(255,255,255,.02); }
.b-art-generated::after { content: 'P'; position: absolute; right: 7%; top: -25%; color: rgba(255,255,255,.11); font-family: var(--b-display); font-size: clamp(170px,25vw,330px); font-weight: 800; line-height: 1; letter-spacing: -.12em; }
.b-art-word { position: absolute; left: 8%; bottom: 10%; z-index: 1; max-width: 78%; color: rgba(255,255,255,.86); font-family: var(--b-display); font-size: clamp(24px,3vw,44px); font-weight: 750; line-height: .98; letter-spacing: -.06em; text-transform: uppercase; }
.b-featured-visual .b-art { height: 100%; min-height: 440px; }
.b-featured-visual .b-art-generated::after { font-size: clamp(260px,35vw,540px); right: -2%; top: -30%; }
.b-featured-visual .b-art-word { font-size: clamp(35px,4.5vw,64px); }
.b-featured-visual .b-art::before { content: ''; position: absolute; inset: 16px; z-index: 2; border: 1px solid rgba(255,255,255,.15); pointer-events: none; }
.b-featured-visual .b-art-label { position: absolute; z-index: 3; left: 34px; top: 32px; color: rgba(255,255,255,.75); font-size: 10px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase; }
.b-featured-visual .b-art img { z-index: 0; }
.b-featured-visual .b-art.has-image .b-art-word { display: none; }
.b-featured-link { display: inline-flex; align-items: center; gap: 9px; margin-top: 27px; color: #fff; font-size: 13px; font-weight: 750; }
.b-featured-link svg { width: 16px; height: 16px; transition: transform .2s; }
.b-featured:hover .b-featured-link svg { transform: translateX(4px); }
.b-section-heading { display: flex; align-items: end; justify-content: space-between; gap: 16px; margin: 0 0 20px; padding-bottom: 13px; border-bottom: 1px solid var(--b-ink); }
.b-section-kicker { display: block; margin-bottom: 5px; color: var(--b-muted); font-size: 10px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; }
.b-section-heading h2 { margin: 0; font-family: var(--b-display); font-size: clamp(27px,3vw,38px); font-weight: 750; line-height: 1.05; letter-spacing: -.045em; }
.b-section-note { color: var(--b-faint); font-size: 12px; }
.b-content-grid { display: grid; grid-template-columns: minmax(0,1fr) 260px; align-items: start; gap: 46px; }
.b-story-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 30px 22px; }
.b-story-card { min-width: 0; }
.b-story-card-link { display: block; }
.b-story-card .b-art { height: 215px; border-radius: 3px; }
.b-story-card:hover .b-art img { transform: scale(1.045); }
.b-story-card:hover .b-art-generated { filter: saturate(1.15); }
.b-story-card-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 15px 0 8px; }
.b-cat { display: inline-flex; align-items: center; gap: 8px; color: var(--b-muted); font-size: 10px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
.b-cat-dot { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 auto; }
.b-story-card-title { margin: 0 0 9px; font-family: var(--b-display); font-size: clamp(21px,2.15vw,27px); line-height: 1.13; letter-spacing: -.03em; font-weight: 700; transition: color .18s; }
.b-story-card:hover .b-story-card-title { color: #68604b; }
.b-story-card-excerpt { display: -webkit-box; overflow: hidden; margin: 0 0 15px; color: var(--b-muted); font-size: 13px; line-height: 1.65; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
.b-meta { display: flex; flex-wrap: wrap; align-items: center; color: var(--b-faint); font-size: 11px; font-weight: 550; }
.b-meta span + span::before { content: '·'; margin: 0 8px; color: #bcbab4; }
.b-meta .b-byline { color: var(--b-body); font-weight: 750; }
.b-save-icon { display: inline-grid; place-items: center; width: 31px; height: 31px; flex: 0 0 auto; border: 1px solid var(--b-line); border-radius: 50%; background: var(--b-paper); color: var(--b-muted); cursor: pointer; transition: .18s ease; }
.b-save-icon:hover, .b-save-icon.saved { border-color: var(--b-ink); color: var(--b-ink); }
.b-save-icon.saved { background: var(--b-accent); }
.b-save-icon svg { width: 14px; height: 14px; }
.b-sidebar { position: sticky; top: 94px; }
.b-side-block { padding: 20px 0 23px; border-top: 1px solid var(--b-line); }
.b-side-block:first-child { border-top: 1px solid var(--b-ink); }
.b-side-title { margin: 0 0 15px; font-family: var(--b-display); font-size: 21px; font-weight: 700; letter-spacing: -.035em; }
.b-topic-list { display: flex; flex-wrap: wrap; gap: 7px; }
.b-topic { display: inline-flex; align-items: center; gap: 8px; padding: 7px 10px; border: 1px solid var(--b-line); border-radius: 2px; background: transparent; color: var(--b-body); font-size: 11px; font-weight: 650; cursor: pointer; transition: .18s; }
.b-topic:hover { border-color: var(--b-ink); background: var(--b-paper); }
.b-topic span { color: var(--b-faint); font-size: 10px; }
.b-side-story { display: grid; grid-template-columns: 44px minmax(0,1fr); gap: 12px; padding: 12px 0; border-top: 1px solid var(--b-line); }
.b-side-story:first-of-type { border-top: 0; padding-top: 0; }
.b-side-number { color: #c3bfb4; font-family: var(--b-display); font-size: 26px; line-height: 1; }
.b-side-story-title { margin: 0 0 5px; font-family: var(--b-display); font-size: 15px; font-weight: 700; line-height: 1.25; letter-spacing: -.02em; }
.b-side-story-meta { color: var(--b-faint); font-size: 10px; }
.b-side-story a:hover .b-side-story-title { text-decoration: underline; text-decoration-color: var(--b-accent); text-underline-offset: 3px; }
.b-side-cta { position: relative; overflow: hidden; padding: 22px; background: #191919; color: #fff; }
.b-side-cta::after { content: 'P'; position: absolute; right: -7px; bottom: -44px; color: rgba(255,255,255,.08); font-family: var(--b-display); font-size: 160px; font-weight: 800; line-height: 1; }
.b-side-cta h3 { position: relative; z-index: 1; margin: 0 0 10px; font-family: var(--b-display); font-size: 23px; line-height: 1.06; letter-spacing: -.04em; }
.b-side-cta p { position: relative; z-index: 1; margin: 0 0 16px; color: rgba(255,255,255,.65); font-size: 12px; line-height: 1.6; }
.b-side-cta a { position: relative; z-index: 1; display: inline-flex; align-items: center; gap: 7px; padding-bottom: 4px; border-bottom: 1px solid var(--b-accent); color: #fff; font-size: 12px; font-weight: 750; }
.b-side-cta a svg { width: 14px; height: 14px; }
.b-list-view { display: grid; gap: 0; }
.b-list-card { display: grid; grid-template-columns: 180px minmax(0,1fr) 36px; align-items: center; gap: 22px; padding: 19px 0; border-top: 1px solid var(--b-line); }
.b-list-card:first-child { border-top: 0; }
.b-list-card .b-art { height: 116px; min-height: 116px; }
.b-list-card-title { margin: 7px 0 7px; font-family: var(--b-display); font-size: clamp(19px,2.2vw,25px); font-weight: 700; line-height: 1.12; letter-spacing: -.03em; }
.b-list-card-excerpt { display: -webkit-box; overflow: hidden; margin: 0 0 10px; color: var(--b-muted); font-size: 12px; line-height: 1.55; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.b-list-arrow { display: grid; place-items: center; width: 34px; height: 34px; border: 1px solid var(--b-line); border-radius: 50%; color: var(--b-ink); transition: .18s; }
.b-list-card:hover .b-list-arrow { border-color: var(--b-ink); background: var(--b-ink); color: #fff; }
.b-list-arrow svg { width: 16px; height: 16px; }
.b-empty { padding: 70px 20px; border: 1px dashed var(--b-line); text-align: center; }
.b-empty-icon { display: grid; width: 42px; height: 42px; place-items: center; margin: 0 auto 15px; border-radius: 50%; background: var(--b-soft); color: var(--b-muted); }
.b-empty h3 { margin: 0 0 6px; font-family: var(--b-display); font-size: 24px; }
.b-empty p { margin: 0 0 17px; color: var(--b-muted); font-size: 13px; }
.b-pagination { display: flex; justify-content: center; align-items: center; gap: 6px; margin: 38px 0 58px; }
.b-page-btn { min-width: 38px; height: 38px; padding: 0 12px; border: 1px solid transparent; border-radius: 50%; background: transparent; color: var(--b-muted); font-size: 12px; font-weight: 700; cursor: pointer; }
.b-page-btn:hover:not(:disabled) { border-color: var(--b-line); background: var(--b-paper); color: var(--b-ink); }
.b-page-btn:disabled { color: #c9c7c0; cursor: default; }
.b-page-btn.current { border-color: var(--b-ink); background: var(--b-ink); color: #fff; }
.b-cta { display: flex; align-items: center; justify-content: space-between; gap: 24px; margin: 42px 0 76px; padding: clamp(27px,4vw,45px); background: var(--b-accent); color: #171717; }
.b-cta h2 { max-width: 610px; margin: 0; font-family: var(--b-display); font-size: clamp(27px,3.8vw,43px); font-weight: 750; line-height: 1.03; letter-spacing: -.05em; }
.b-cta-actions { display: flex; align-items: center; gap: 17px; flex-wrap: wrap; }
.b-cta-button { display: inline-flex; align-items: center; gap: 8px; padding: 12px 17px; background: #171717; color: #fff !important; font-size: 12px; font-weight: 750; white-space: nowrap; transition: transform .18s; }
.b-cta-button:hover { transform: translateY(-2px); }
.b-cta-button svg { width: 14px; height: 14px; }
.b-cta-link { color: rgba(23,23,23,.72) !important; font-size: 12px; font-weight: 750; white-space: nowrap; }
.b-footer { border-top: 1px solid var(--b-ink); }
.b-footer-inner { width: min(1240px,100%); margin: 0 auto; padding: 25px 34px 32px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px 25px; }
.b-footer-brand { font-family: var(--b-display); font-size: 17px; font-weight: 800; letter-spacing: -.04em; }
.b-footer-links { display: flex; flex-wrap: wrap; gap: 8px 20px; }
.b-footer-links a { color: var(--b-muted) !important; font-size: 11px; font-weight: 650; }
.b-footer-links a:hover { color: var(--b-ink) !important; }
.b-copyright { color: var(--b-faint); font-size: 10px; }
/* Article reader */
.b-reader-root { --reader-bg: var(--b-bg); }
.b-article-head { width: min(900px,100%); margin: 0 auto; padding: clamp(36px,6vw,68px) 30px 34px; }
.b-breadcrumb { display: flex; align-items: center; gap: 8px; margin-bottom: 29px; color: var(--b-faint); font-size: 11px; font-weight: 650; }
.b-breadcrumb a { color: var(--b-muted) !important; }
.b-breadcrumb a:hover { color: var(--b-ink) !important; }
.b-breadcrumb svg { width: 12px; height: 12px; }
.b-article-kicker { display: flex; align-items: center; gap: 14px; }
.b-article-flag { color: #9b7710; font-size: 10px; font-weight: 800; letter-spacing: .13em; text-transform: uppercase; }
.b-article-title { max-width: 900px; margin: 18px 0 17px; font-family: var(--b-display); font-size: clamp(38px,6vw,72px); font-weight: 760; line-height: .99; letter-spacing: -.06em; }
.b-article-dek { max-width: 760px; margin: 0; color: var(--b-muted); font-size: clamp(17px,2.1vw,21px); line-height: 1.6; }
.b-article-meta { display: flex; align-items: center; justify-content: space-between; gap: 20px; margin-top: 30px; padding: 18px 0; border-top: 1px solid var(--b-line); border-bottom: 1px solid var(--b-line); }
.b-author { display: flex; align-items: center; gap: 11px; min-width: 0; }
.b-author-avatar { display: grid; width: 38px; height: 38px; flex: 0 0 auto; place-items: center; border-radius: 50%; background: var(--b-ink); color: var(--b-accent); font-family: var(--b-display); font-size: 14px; font-weight: 800; }
.b-author-name { color: var(--b-ink); font-size: 12px; font-weight: 750; }
.b-author-sub { color: var(--b-faint); font-size: 10px; }
.b-article-actions { display: flex; align-items: center; gap: 7px; }
.b-article-action { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 36px; padding: 0 12px; border: 1px solid var(--b-line); border-radius: 999px; background: var(--b-paper); color: var(--b-body); font-size: 11px; font-weight: 700; cursor: pointer; transition: .18s; }
.b-article-action:hover, .b-article-action.saved { border-color: var(--b-ink); color: var(--b-ink); }
.b-article-action.saved { background: var(--b-accent); }
.b-article-action svg { width: 14px; height: 14px; }
.b-article-visual { width: min(1160px,calc(100% - 60px)); margin: 0 auto 50px; }
.b-article-visual .b-art { height: clamp(230px,42vw,520px); }
.b-article-visual .b-art-word { font-size: clamp(42px,7vw,90px); }
.b-article-visual .b-art-generated::after { font-size: clamp(250px,43vw,600px); }
.b-reader-layout { display: grid; grid-template-columns: 205px minmax(0,720px); justify-content: center; align-items: start; gap: clamp(35px,6vw,90px); padding: 0 30px; }
.b-reader-aside { position: sticky; top: 95px; }
.b-toc { padding: 18px 0 20px; border-top: 1px solid var(--b-ink); border-bottom: 1px solid var(--b-line); }
.b-toc-title { margin: 0 0 14px; color: var(--b-faint); font-size: 10px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; }
.b-toc-list { display: grid; gap: 9px; margin: 0; padding: 0; list-style: none; }
.b-toc-list a { display: block; color: var(--b-muted) !important; font-size: 11px; line-height: 1.4; transition: color .16s; }
.b-toc-list a:hover { color: var(--b-ink) !important; }
.b-toc-list .level-3 { padding-left: 12px; }
.b-reader-tools { display: grid; gap: 12px; padding: 18px 0; border-bottom: 1px solid var(--b-line); }
.b-reader-tool-label { color: var(--b-faint); font-size: 10px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; }
.b-reader-tool-row { display: flex; align-items: center; gap: 6px; }
.b-reader-tool-button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 34px; height: 32px; border: 1px solid var(--b-line); background: var(--b-paper); color: var(--b-muted); cursor: pointer; }
.b-reader-tool-button:hover { border-color: var(--b-ink); color: var(--b-ink); }
.b-reader-tool-button svg { width: 14px; height: 14px; }
.b-reader-tool-help { color: var(--b-faint); font-size: 10px; }
.b-article-body { min-width: 0; padding-bottom: 30px; }
.b-prose { color: var(--b-body); }
.b-prose h2 { scroll-margin-top: 100px; margin: 2.8em 0 .78em; color: var(--b-ink); font-family: var(--b-display); font-size: clamp(26px,3vw,34px); font-weight: 750; line-height: 1.1; letter-spacing: -.04em; }
.b-prose h3 { scroll-margin-top: 100px; margin: 2.1em 0 .65em; color: var(--b-ink); font-family: var(--b-display); font-size: 22px; font-weight: 750; line-height: 1.2; letter-spacing: -.03em; }
.b-prose p, .b-prose li { color: var(--b-body); font-size: var(--reader-size,18px); line-height: 1.85; }
.b-prose p { margin: 0 0 1.45em; }
.b-prose ul, .b-prose ol { margin: 0 0 1.7em; padding-left: 1.45em; }
.b-prose li { margin-bottom: .65em; padding-left: .22em; }
.b-prose li::marker { color: #a78a34; font-weight: 700; }
.b-prose strong { color: var(--b-ink); font-weight: 750; }
.b-prose em { color: var(--b-body); }
.b-prose blockquote { margin: 2em 0; padding: 4px 0 4px 22px; border-left: 3px solid var(--b-accent); color: var(--b-muted); font-family: var(--b-display); font-size: 21px; line-height: 1.45; }
.b-prose code { padding: .15em .4em; border-radius: 3px; background: var(--b-soft); font: .88em ui-monospace,SFMono-Regular,Menlo,monospace; }
.b-prose pre { margin: 1.7em 0; padding: 20px; overflow-x: auto; background: #191919; color: #f5f2e9; }
.b-prose pre code { padding: 0; background: transparent; color: inherit; font-size: 13px; white-space: pre; }
.b-prose hr { margin: 3.4em 0; border: 0; border-top: 1px solid var(--b-line); }
.b-tag-row { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 42px; padding-top: 21px; border-top: 1px solid var(--b-line); }
.b-tag { padding: 6px 10px; border: 1px solid var(--b-line); color: var(--b-muted); font-size: 10px; font-weight: 700; }
.b-more { width: min(1160px,calc(100% - 60px)); margin: 55px auto 0; padding-bottom: 10px; }
.b-more .b-section-heading { margin-bottom: 23px; }
.b-more-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 22px; }
.b-more-card .b-art { height: 155px; }
.b-more-card h3 { margin: 11px 0 8px; font-family: var(--b-display); font-size: 19px; line-height: 1.18; letter-spacing: -.03em; }
.b-more-card:hover h3 { text-decoration: underline; text-decoration-color: var(--b-accent); text-underline-offset: 4px; }
.b-reader-cta { margin-top: 50px; }
.b-reader-dark { --b-bg: #171717; --b-paper: #222; --b-ink: #f3f0e8; --b-body: #d0cdc5; --b-muted: #a09d96; --b-faint: #77746e; --b-line: #34332f; --b-soft: #292824; }
.b-reader-dark .b-article-action, .b-reader-dark .b-reader-tool-button { background: #222; }
.b-reader-dark .b-author-avatar { background: var(--b-accent); color: #171717; }
.b-reader-dark .b-publication-mark { background: var(--b-accent); color: #171717; }
.b-reader-dark .b-toc-list a { color: #aaa69d !important; }
.b-reader-dark .b-prose blockquote { color: #aaa69d; }
.b-reader-dark .b-cta { color: #171717; }
@media (max-width: 1000px) {
  .b-content-grid { grid-template-columns: minmax(0,1fr) 220px; gap: 28px; }
  .b-featured { min-height: 390px; grid-template-columns: minmax(0,1fr) minmax(290px,.9fr); }
  .b-featured-visual .b-art { min-height: 390px; }
  .b-reader-layout { grid-template-columns: 165px minmax(0,720px); gap: 38px; }
}
@media (max-width: 760px) {
  .b-shell { padding: 0 21px; }
  .b-masthead-copy { grid-template-columns: 1fr; gap: 18px; padding-top: 28px; }
  .b-masthead-dek { max-width: 520px; }
  .b-controls { grid-template-columns: 1fr; gap: 12px; }
  .b-control-tools { justify-content: flex-start; flex-wrap: wrap; }
  .b-search-wrap, .b-search-wrap:focus-within { width: min(240px,100%); }
  .b-featured { grid-template-columns: 1fr; margin-top: 23px; }
  .b-featured-copy { min-height: 360px; }
  .b-featured-visual, .b-featured-visual .b-art { min-height: 280px; height: 280px; }
  .b-featured-visual .b-art-generated::after { font-size: 350px; }
  .b-content-grid { grid-template-columns: 1fr; }
  .b-sidebar { position: static; display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 20px; }
  .b-side-block:first-child { border-top: 1px solid var(--b-ink); }
  .b-side-cta { align-self: start; }
  .b-reader-layout { grid-template-columns: 1fr; gap: 20px; padding: 0 24px; }
  .b-reader-aside { position: static; display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 20px; }
  .b-toc { min-width: 0; }
  .b-reader-tools { align-content: start; }
  .b-more-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@media (max-width: 540px) {
  .b-shell { padding: 0 17px; }
  .b-masthead { padding-top: 32px; }
  .b-masthead-top { align-items: flex-start; }
  .b-masthead h1 { font-size: clamp(46px,13vw,66px); }
  .b-masthead-date { max-width: 110px; text-align: right; line-height: 1.5; }
  .b-edition-strip { font-size: 9px; letter-spacing: .1em; }
  .b-control-tools { display: grid; grid-template-columns: minmax(0,1fr) auto; }
  .b-search-wrap, .b-search-wrap:focus-within { width: 100%; }
  .b-control-tools .b-sort-wrap { grid-column: 1 / -1; }
  .b-sort { width: 100%; }
  .b-story-grid { grid-template-columns: 1fr; gap: 25px; }
  .b-story-card .b-art { height: 220px; }
  .b-list-card { grid-template-columns: 104px minmax(0,1fr); gap: 13px; }
  .b-list-card .b-art { height: 100px; min-height: 100px; }
  .b-list-card-excerpt { display: none; }
  .b-list-arrow { display: none; }
  .b-list-card-title { font-size: 18px; }
  .b-sidebar { grid-template-columns: 1fr; }
  .b-side-cta { min-height: 180px; }
  .b-cta { align-items: flex-start; flex-direction: column; }
  .b-footer-inner { padding: 25px 18px 30px; }
  .b-article-head { padding: 34px 20px 25px; }
  .b-article-title { font-size: clamp(38px,11vw,54px); }
  .b-article-meta { align-items: flex-start; flex-direction: column; }
  .b-article-actions { width: 100%; }
  .b-article-action { flex: 1; }
  .b-article-visual { width: calc(100% - 40px); margin-bottom: 35px; }
  .b-reader-layout { padding: 0 20px; }
  .b-reader-aside { grid-template-columns: 1fr; }
  .b-toc-list { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .b-prose p, .b-prose li { line-height: 1.78; }
  .b-more { width: calc(100% - 40px); }
  .b-more-grid { grid-template-columns: 1fr; }
  .b-more-card .b-art { height: 190px; }
}
@media (prefers-reduced-motion: reduce) {
  .b-root *, .b-root *::before, .b-root *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
`;

function InjectCSS() {
  useEffect(() => {
    const id = 'planit-blog-editorial-v8';
    if (!document.getElementById(id)) {
      const style = document.createElement('style');
      style.id = id;
      style.textContent = BLOG_CSS;
      document.head.appendChild(style);
    }
    return () => { document.getElementById(id)?.remove(); };
  }, []);
  return null;
}

function readSavedIds() {
  try {
    const value = JSON.parse(window.localStorage.getItem('planit_journal_saved') || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

function ReadingBar() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);
  return <div className="b-progress" aria-hidden="true"><div className="b-bar" style={{ width: `${progress}%` }} /></div>;
}

function CatLabel({ cat }) {
  return <span className="b-cat"><span className="b-cat-dot" style={{ background: CAT_COLORS[cat] || '#9a9a9a' }} />{cat || 'Journal'}</span>;
}

function formatDate(date, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!date) return '';
  const parsed = new Date(`${String(date).slice(0, 10)}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? String(date) : parsed.toLocaleDateString('en-US', options);
}

function MetaLine({ post, withAuthor = false }) {
  const parts = [
    withAuthor && post.author ? { text: post.author, cls: 'b-byline' } : null,
    { text: formatDate(post.publishDate || post.date) },
    { text: `${post.readTime || 5} min read` },
  ].filter(part => part && part.text);
  return <div className="b-meta">{parts.map((part, index) => <span key={index} className={part.cls}>{part.text}</span>)}</div>;
}

function postTags(post) {
  if (Array.isArray(post.tags)) return post.tags;
  return typeof post.tags === 'string' ? post.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [];
}

function imageForPost(post) {
  const candidate = post.coverImage || post.heroImage || post.bannerImage || post.thumbnail || post.imageUrl || post.image;
  if (typeof candidate === 'string') return candidate;
  if (candidate && typeof candidate === 'object') return candidate.url || candidate.src || candidate.secure_url || '';
  return '';
}

function artworkTitle(post) {
  const title = post?.title || 'PlanIt Journal';
  return title.length > 48 ? `${title.slice(0, 45).trim()}…` : title;
}

function ArticleArt({ post, featured = false }) {
  const image = imageForPost(post);
  return <div className={`b-art${image ? ' has-image' : ''}`} style={{ '--art-color': post.heroColor || '#a58b4a' }}>
    {image ? <img src={image} alt="" loading="lazy" /> : <div className="b-art-generated"><span className="b-art-word">{artworkTitle(post)}</span></div>}
    {featured && <span className="b-art-label">PlanIt Journal / Featured</span>}
  </div>;
}

// Keep links crawlable and preserve open-in-new-tab behavior while using client navigation.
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

function slugifyHeading(value) {
  return String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
}

function extractHeadings(content) {
  const counts = {};
  return (content || '').split('\n').flatMap(line => {
    const match = /^(##|###)\s+(.+)$/.exec(line.trim());
    if (!match) return [];
    const text = match[2].trim();
    const base = slugifyHeading(text);
    counts[base] = (counts[base] || 0) + 1;
    return [{ level: match[1].length, text, id: counts[base] > 1 ? `${base}-${counts[base]}` : base }];
  });
}

function Prose({ content }) {
  const lines = (content || '').trim().split('\n');
  const elements = [];
  let list = [], listType = 'ul', inCode = false, codeLines = [], key = 0;
  const headingCounts = {};
  const inline = value => value
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
  const flush = () => {
    if (!list.length) return;
    const List = listType;
    elements.push(<List key={`list-${key++}`}>{list.map((item, index) => <li key={index} dangerouslySetInnerHTML={{ __html: inline(item) }} />)}</List>);
    list = [];
  };
  for (const line of lines) {
    if (line.startsWith('```')) {
      if (!inCode) { flush(); inCode = true; codeLines = []; }
      else {
        elements.push(<pre key={`code-${key++}`}><code>{codeLines.join('\n')}</code></pre>);
        inCode = false;
      }
      continue;
    }
    if (inCode) { codeLines.push(line); continue; }
    if (line.startsWith('## ' ) || line.startsWith('### ')) {
      flush();
      const level = line.startsWith('### ') ? 3 : 2;
      const text = line.slice(level + 1).trim();
      const base = slugifyHeading(text);
      headingCounts[base] = (headingCounts[base] || 0) + 1;
      const id = headingCounts[base] > 1 ? `${base}-${headingCounts[base]}` : base;
      const Heading = level === 2 ? 'h2' : 'h3';
      elements.push(<Heading id={id} key={`heading-${key++}`}>{text}</Heading>);
    } else if (line.startsWith('> ')) {
      flush(); elements.push(<blockquote key={`quote-${key++}`} dangerouslySetInnerHTML={{ __html: inline(line.slice(2)) }} />);
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (listType !== 'ul') flush(); listType = 'ul'; list.push(line.slice(2));
    } else if (/^\d+\. /.test(line)) {
      if (listType !== 'ol') flush(); listType = 'ol'; list.push(line.replace(/^\d+\. /, ''));
    } else if (line.trim() === '---') {
      flush(); elements.push(<hr key={`hr-${key++}`} />);
    } else if (line.trim() === '') flush();
    else { flush(); elements.push(<p key={`p-${key++}`} dangerouslySetInnerHTML={{ __html: inline(line) }} />); }
  }
  flush();
  if (inCode && codeLines.length) elements.push(<pre key={`code-${key++}`}><code>{codeLines.join('\n')}</code></pre>);
  return <div className="b-prose">{elements}</div>;
}

function setMeta(name, content) {
  const isProperty = name.startsWith('og:') || name.startsWith('twitter:') || name.startsWith('article:');
  const attr = isProperty ? 'property' : 'name';
  let element = document.querySelector(`meta[${attr}="${name}"]`);
  if (!element) { element = document.createElement('meta'); element.setAttribute(attr, name); document.head.appendChild(element); }
  element.setAttribute('content', content || '');
}
function removeMeta(name) {
  const isProperty = name.startsWith('og:') || name.startsWith('twitter:') || name.startsWith('article:');
  document.querySelector(`meta[${isProperty ? 'property' : 'name'}="${name}"]`)?.remove();
}
const META_TAGS = ['description', 'og:title', 'og:description', 'og:url', 'og:type', 'og:site_name', 'twitter:card', 'twitter:title', 'twitter:description', 'article:published_time', 'article:author', 'article:section'];

function PostFooter({ children }) {
  return <footer className="b-footer"><div className="b-footer-inner">
    <a href="/blog" className="b-footer-brand">PlanIt Journal</a>
    <div className="b-footer-links">{children}</div>
    <span className="b-copyright">© {new Date().getFullYear()} PlanIt · By Aakshat Hariharan</span>
  </div></footer>;
}

function CtaBand() {
  return <aside className="b-cta">
    <h2>Good gatherings do not happen by accident.</h2>
    <div className="b-cta-actions">
      <a href="/" className="b-cta-button">Explore PlanIt <ArrowRight /></a>
      <a href="/discover" className="b-cta-link">Discover events</a>
    </div>
  </aside>;
}

function BookmarkButton({ saved, onClick, label = 'Save story' }) {
  return <button type="button" className={`b-save-icon${saved ? ' saved' : ''}`} onClick={onClick} aria-label={saved ? 'Remove saved story' : label} aria-pressed={saved} title={saved ? 'Remove from saved stories' : label}>
    <Bookmark fill={saved ? 'currentColor' : 'none'} />
  </button>;
}

function StoryCard({ post, onRead, saved, onToggleSave }) {
  return <article className="b-story-card">
    <a className="b-story-card-link" {...postLink(post, onRead)}>
      <ArticleArt post={post} />
      <div className="b-story-card-top"><CatLabel cat={post.category} /></div>
      <h3 className="b-story-card-title">{post.title}</h3>
      {post.excerpt && <p className="b-story-card-excerpt">{post.excerpt}</p>}
    </a>
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <MetaLine post={post} withAuthor />
      <BookmarkButton saved={saved} onClick={() => onToggleSave(post._id)} />
    </div>
  </article>;
}

function ListStory({ post, onRead, saved, onToggleSave }) {
  return <article className="b-list-card">
    <a {...postLink(post, onRead)}><ArticleArt post={post} /></a>
    <div>
      <CatLabel cat={post.category} />
      <a {...postLink(post, onRead)}><h3 className="b-list-card-title">{post.title}</h3></a>
      {post.excerpt && <p className="b-list-card-excerpt">{post.excerpt}</p>}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <MetaLine post={post} />
        <BookmarkButton saved={saved} onClick={() => onToggleSave(post._id)} />
      </div>
    </div>
    <a className="b-list-arrow" {...postLink(post, onRead)} aria-label={`Read ${post.title}`}><ArrowRight /></a>
  </article>;
}

function IndexSidebar({ posts, categories, onCategory, onRead }) {
  const sideStories = [...posts].sort((a, b) => new Date(b.publishDate || b.date || 0) - new Date(a.publishDate || a.date || 0)).slice(0, 4);
  const categoryCounts = categories.map(category => ({ category, count: posts.filter(post => post.category === category).length }));
  return <aside className="b-sidebar">
    <section className="b-side-block">
      <h3 className="b-side-title">Explore topics</h3>
      <div className="b-topic-list">
        {categoryCounts.map(({ category, count }) => <button key={category} className="b-topic" onClick={() => onCategory(category)}>{category}<span>{count}</span></button>)}
      </div>
    </section>
    <section className="b-side-block">
      <h3 className="b-side-title">Fresh from the journal</h3>
      {sideStories.map((post, index) => <div className="b-side-story" key={post._id}>
        <span className="b-side-number">0{index + 1}</span>
        <div><a {...postLink(post, onRead)}><h4 className="b-side-story-title">{post.title}</h4></a><span className="b-side-story-meta">{formatDate(post.publishDate || post.date)} · {post.readTime || 5} MIN</span></div>
      </div>)}
    </section>
    <section className="b-side-cta">
      <h3>Make room for good plans.</h3>
      <p>Bring the people, details, and moving parts of your next gathering into one place.</p>
      <a href="/">See what PlanIt can do <ArrowUpRight /></a>
    </section>
  </aside>;
}

function BlogIndex({ posts, loading, onRead, savedIds, onToggleSave }) {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('newest');
  const [view, setView] = useState('grid');
  const [savedOnly, setSavedOnly] = useState(false);
  const perPage = 8;
  const usedCategories = [...new Set(posts.map(post => post.category).filter(Boolean))];
  const categories = [...CATEGORIES.slice(1).filter(item => usedCategories.includes(item)), ...usedCategories.filter(item => !CATEGORIES.includes(item))];
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = posts.filter(post => {
    const categoryMatch = category === 'All' || post.category === category;
    const savedMatch = !savedOnly || savedIds.includes(post._id);
    const tags = postTags(post);
    const searchMatch = !normalizedQuery || [post.title, post.excerpt, post.author, post.category, ...tags]
      .filter(Boolean).some(value => String(value).toLowerCase().includes(normalizedQuery));
    return categoryMatch && savedMatch && searchMatch;
  }).sort((a, b) => {
    const dateA = new Date(a.publishDate || a.date || 0).getTime() || 0;
    const dateB = new Date(b.publishDate || b.date || 0).getTime() || 0;
    if (sort === 'oldest') return dateA - dateB;
    if (sort === 'quick') return (a.readTime || 5) - (b.readTime || 5);
    return dateB - dateA;
  });
  const showFeature = category === 'All' && !normalizedQuery && !savedOnly && page === 1;
  const featuredPost = showFeature ? (filtered.find(post => post.featured) || filtered[0]) : null;
  const stories = filtered.filter(post => !featuredPost || post._id !== featuredPost._id);
  const pageCount = Math.ceil(stories.length / perPage);
  const visibleStories = stories.slice((page - 1) * perPage, page * perPage);
  useEffect(() => { setPage(1); }, [category, query, sort, savedOnly]);
  useEffect(() => { if (pageCount > 0 && page > pageCount) setPage(pageCount); }, [page, pageCount]);
  const filtering = category !== 'All' || normalizedQuery || savedOnly;
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  return <div className="b-root">
    <PublicNav showCta={false} actions={<a href="/?start=events" className="btn btn-primary btn-sm">Plan with PlanIt <ArrowRight size={14} /></a>} />
    <main className="b-shell">
      <header className="b-masthead b-up">
        <div className="b-masthead-top">
          <div className="b-publication"><span className="b-publication-mark">P.</span> The PlanIt Journal</div>
          <span className="b-masthead-date">{today}</span>
        </div>
        <div className="b-masthead-copy">
          <h1>{category === 'All' ? <>Ideas for <span>better</span> gatherings.</> : <>{category}<span>.</span></>}</h1>
          <p className="b-masthead-dek"><strong>Good plans make great moments.</strong> Field notes, practical guides, and fresh perspectives for the people who bring everyone together.</p>
        </div>
      </header>
      <div className="b-edition-strip"><span><strong>PlanIt Journal</strong> / Ideas worth sharing</span><span className="b-edition-right"><i className="b-live-dot" /> {loading ? 'Updating stories' : `${posts.length} stories in the journal`}</span></div>

      <div className="b-controls">
        <div className="b-tabs" role="group" aria-label="Filter stories by category">
          <button className={`b-tab${category === 'All' ? ' active' : ''}`} onClick={() => setCategory('All')} aria-pressed={category === 'All'}>All stories</button>
          {categories.map(item => <button key={item} className={`b-tab${category === item ? ' active' : ''}`} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>)}
        </div>
        <div className="b-control-tools">
          <div className="b-search-wrap">
            <Search className="b-search-icon" aria-hidden="true" />
            <input className="b-search" aria-label="Search stories" placeholder="Search the journal" value={query} onChange={event => setQuery(event.target.value)} />
            {query && <button className="b-search-clear" onClick={() => setQuery('')} aria-label="Clear search"><X size={14} /></button>}
          </div>
          <button className={`b-tool-button${savedOnly ? ' active' : ''}`} onClick={() => setSavedOnly(value => !value)} aria-pressed={savedOnly}><Bookmark size={14} /> Saved <span>{savedIds.length}</span></button>
          <div className="b-select-wrap b-sort-wrap"><select className="b-sort" aria-label="Sort stories" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="quick">Quick reads</option></select><ChevronDown className="b-sort-icon" /></div>
          <button className={`b-tool-button${view === 'list' ? ' active' : ''}`} onClick={() => setView(value => value === 'grid' ? 'list' : 'grid')} aria-label={view === 'grid' ? 'Switch to list view' : 'Switch to grid view'} title={view === 'grid' ? 'List view' : 'Grid view'}>{view === 'grid' ? <List size={15} /> : <Grid2X2 size={15} />}</button>
        </div>
      </div>

      <div className="b-countline" aria-live="polite"><span>{loading ? 'Loading stories…' : filtering ? <><strong>{filtered.length}</strong> {filtered.length === 1 ? 'story' : 'stories'} found</> : <><strong>From the editors</strong> / Stories for people who bring people together</>}</span><span>{savedOnly ? 'Your reading list' : sort === 'quick' ? 'Shortest reads first' : sort === 'oldest' ? 'From the archive' : 'Latest perspective'}</span></div>

      {featuredPost && <a className="b-featured b-up" {...postLink(featuredPost, onRead)}>
        <div className="b-featured-copy">
          <div><span className="b-featured-label">Editor’s selection</span><div style={{ marginTop: 19 }}><CatLabel cat={featuredPost.category} /></div></div>
          <div><h2 className="b-featured-title">{featuredPost.title}</h2>{featuredPost.excerpt && <p className="b-featured-excerpt">{featuredPost.excerpt}</p>}<MetaLine post={featuredPost} withAuthor /><span className="b-featured-link">Read the full story <ArrowRight /></span></div>
        </div>
        <div className="b-featured-visual"><ArticleArt post={featuredPost} featured /></div>
      </a>}

      <div className="b-section-heading"><div><span className="b-section-kicker">{savedOnly ? 'Your collection' : category === 'All' ? 'The latest' : 'Explore the topic'}</span><h2>{savedOnly ? 'Saved stories' : normalizedQuery ? 'Search results' : category === 'All' ? 'More to read' : category}</h2></div><span className="b-section-note">{stories.length} {stories.length === 1 ? 'story' : 'stories'}</span></div>
      <div className="b-content-grid">
        <section aria-label="Stories">
          {visibleStories.length > 0 ? (view === 'grid'
            ? <div className="b-story-grid">{visibleStories.map(post => <StoryCard key={post._id} post={post} onRead={onRead} saved={savedIds.includes(post._id)} onToggleSave={onToggleSave} />)}</div>
            : <div className="b-list-view">{visibleStories.map(post => <ListStory key={post._id} post={post} onRead={onRead} saved={savedIds.includes(post._id)} onToggleSave={onToggleSave} />)}</div>)
            : featuredPost && filtered.length > 0 ? null
            : <div className="b-empty"><span className="b-empty-icon"><BookOpen size={18} /></span><h3>{savedOnly && savedIds.length === 0 ? 'Your reading list is empty' : 'Nothing on this page yet'}</h3><p>{savedOnly ? 'Save an article with the bookmark icon and it will be waiting here.' : 'Try another search or clear your filters to see more stories.'}</p><button className="b-tool-button" onClick={() => { setQuery(''); setCategory('All'); setSavedOnly(false); setSort('newest'); }}>Show all stories</button></div>}
          {pageCount > 1 && <nav className="b-pagination" aria-label="Story pages"><button className="b-page-btn" onClick={() => setPage(current => Math.max(1, current - 1))} disabled={page === 1}>Previous</button>{Array.from({ length: pageCount }, (_, index) => index + 1).map(number => <button key={number} className={`b-page-btn${page === number ? ' current' : ''}`} onClick={() => setPage(number)} aria-current={page === number ? 'page' : undefined}>{number}</button>)}<button className="b-page-btn" onClick={() => setPage(current => Math.min(pageCount, current + 1))} disabled={page === pageCount}>Next</button></nav>}
        </section>
        <IndexSidebar posts={posts} categories={categories} onCategory={setCategory} onRead={onRead} />
      </div>
      <CtaBand />
    </main>
    <PostFooter>{[['Home', '/'], ['Discover', '/discover'], ['Help', '/help'], ['Status', '/status'], ['Privacy', '/privacy'], ['Terms', '/terms']].map(([label, href]) => <a key={label} href={href}>{label}</a>)}</PostFooter>
  </div>;
}

function ArticleView({ post, allPosts, onBack, onRead, saved, onToggleSave }) {
  const [copied, setCopied] = useState(false);
  const [readerSize, setReaderSize] = useState(18);
  const [darkMode, setDarkMode] = useState(false);
  const tags = postTags(post);
  const headings = extractHeadings(post.content || '');
  const related = allPosts.filter(item => item._id !== post._id && item.category === post.category).slice(0, 3);
  const recommendations = related.length ? related : allPosts.filter(item => item._id !== post._id).slice(0, 3);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const base = window.location.origin;
    const url = `${base}/blog/${post.slug}`;
    document.title = `${post.title} — PlanIt Journal`;
    setMeta('description', post.excerpt || 'Stories and ideas from PlanIt Journal.');
    setMeta('og:title', post.title);
    setMeta('og:description', post.excerpt || 'Stories and ideas from PlanIt Journal.');
    setMeta('og:url', url);
    setMeta('og:type', 'article');
    setMeta('og:site_name', 'PlanIt Journal');
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', post.title);
    setMeta('twitter:description', post.excerpt || 'Stories and ideas from PlanIt Journal.');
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

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: post.title, text: post.excerpt || '', url });
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      } else {
        window.prompt('Copy this article link:', url);
      }
    } catch (error) {
      if (error?.name !== 'AbortError') setCopied(false);
    }
  };

  const author = post.author || 'PlanIt Team';
  const authorInitial = author.trim().charAt(0).toUpperCase() || 'P';
  return <div className={`b-root b-reader-root${darkMode ? ' b-reader-dark' : ''}`}>
    <ReadingBar />
    <PublicNav showCta={false} actions={<button className="pi-nav-link" onClick={() => onBack()}><ArrowLeft size={15} /> All stories</button>} />
    <main>
      <header className="b-article-head">
        <div className="b-breadcrumb"><a href="/blog" onClick={event => { event.preventDefault(); onBack(); }}>Journal</a><ChevronRight /><span>{post.category || 'Story'}</span></div>
        <div className="b-article-kicker"><CatLabel cat={post.category} />{post.featured && <span className="b-article-flag">Editor’s selection</span>}</div>
        <h1 className="b-article-title b-up">{post.title}</h1>
        {post.excerpt && <p className="b-article-dek b-up b-up-delay">{post.excerpt}</p>}
        <div className="b-article-meta">
          <div className="b-author"><span className="b-author-avatar">{authorInitial}</span><span><span className="b-author-name">{author}</span><br /><span className="b-author-sub">{formatDate(post.publishDate || post.date)} · {post.readTime || 5} min read</span></span></div>
          <div className="b-article-actions"><button className={`b-article-action${saved ? ' saved' : ''}`} onClick={() => onToggleSave(post._id)} aria-pressed={saved}><Bookmark fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved' : 'Save'}</button><button className="b-article-action" onClick={share}>{copied ? <Check /> : <Share2 />}{copied ? 'Copied link' : 'Share story'}</button></div>
        </div>
      </header>
      <div className="b-article-visual"><ArticleArt post={post} /></div>
      <div className="b-reader-layout">
        <aside className="b-reader-aside">
          {headings.length > 0 && <nav className="b-toc" aria-label="On this page"><h2 className="b-toc-title">In this story</h2><ol className="b-toc-list">{headings.map((heading, index) => <li className={heading.level === 3 ? 'level-3' : ''} key={`${heading.id}-${index}`}><a href={`#${heading.id}`}>{heading.text}</a></li>)}</ol></nav>}
          <div className="b-reader-tools"><span className="b-reader-tool-label">Reading settings</span><div><div className="b-reader-tool-label" style={{ marginBottom: 8, letterSpacing: '.06em' }}>Text size</div><div className="b-reader-tool-row"><button className="b-reader-tool-button" onClick={() => setReaderSize(size => Math.max(16, size - 1))} aria-label="Decrease text size"><Type size={12} />−</button><button className="b-reader-tool-button" onClick={() => setReaderSize(size => Math.min(22, size + 1))} aria-label="Increase text size"><Type size={16} />+</button><span className="b-reader-tool-help">{readerSize}px</span></div></div><div><div className="b-reader-tool-label" style={{ marginBottom: 8, letterSpacing: '.06em' }}>Appearance</div><button className="b-reader-tool-button" onClick={() => setDarkMode(value => !value)} aria-label={darkMode ? 'Switch to light reading mode' : 'Switch to dark reading mode'}>{darkMode ? <Sun /> : <Moon />}{darkMode ? 'Light' : 'Dark'}</button></div></div>
        </aside>
        <article className="b-article-body" style={{ '--reader-size': `${readerSize}px` }}>
          <Prose content={post.content || ''} />
          {tags.length > 0 && <div className="b-tag-row">{tags.map(tag => <span className="b-tag" key={tag}>#{tag}</span>)}</div>}
        </article>
      </div>
      <section className="b-more" aria-label="More stories">
        {recommendations.length > 0 && <><div className="b-section-heading"><div><span className="b-section-kicker">Keep exploring</span><h2>More from the journal</h2></div><button className="b-tool-button" onClick={() => onBack()}>All stories <ArrowRight /></button></div><div className="b-more-grid">{recommendations.map(item => <a key={item._id} className="b-more-card" {...postLink(item, onRead)}><ArticleArt post={item} /><CatLabel cat={item.category} /><h3>{item.title}</h3><MetaLine post={item} /></a>)}</div></>}
        <div className="b-reader-cta"><CtaBand /></div>
      </section>
    </main>
    <PostFooter>{[['Journal', '/blog'], ['Home', '/'], ['Discover', '/discover'], ['Help', '/help'], ['Privacy', '/privacy']].map(([label, href]) => <a key={label} href={href}>{label}</a>)}</PostFooter>
  </div>;
}

export default function Blog() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [posts, setPosts] = useState(SEED_POSTS);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);
  const [savedIds, setSavedIds] = useState(readSavedIds);

  useEffect(() => {
    try { window.localStorage.setItem('planit_journal_saved', JSON.stringify(savedIds)); }
    catch { /* Saved stories remain available for this session if storage is disabled. */ }
  }, [savedIds]);

  const toggleSave = id => setSavedIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await blogAPI.list({ limit: 50 });
      if (data?.posts?.length > 0) setPosts(data.posts);
    } catch { /* Keep fallback stories available when the CMS cannot be reached. */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);
  useEffect(() => {
    if (!slug) { setActive(null); return; }
    const found = posts.find(post => post.slug === slug);
    if (found) { setActive(found); return; }
    let cancelled = false;
    blogAPI.getBySlug(slug)
      .then(({ data }) => {
        if (cancelled) return;
        if (data?.post) setActive(data.post);
        else navigate('/blog', { replace: true });
      })
      .catch(() => { if (!cancelled) navigate('/blog', { replace: true }); });
    return () => { cancelled = true; };
  }, [slug, posts, navigate]);

  const read = post => { setActive(post); navigate(`/blog/${post.slug}`); window.scrollTo({ top: 0 }); };
  const back = next => {
    if (next?.slug) { read(next); return; }
    setActive(null); navigate('/blog'); window.scrollTo({ top: 0 });
  };

  return <>
    <InjectCSS />
    {active ? <ArticleView key={active._id} post={active} allPosts={posts} onBack={back} onRead={read} saved={savedIds.includes(active._id)} onToggleSave={toggleSave} /> : <BlogIndex posts={posts} loading={loading} onRead={read} savedIds={savedIds} onToggleSave={toggleSave} />}
  </>;
}
