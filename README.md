# Gettin' Swol With The Bois ⚡

A mobile-first PWA for tracking workouts and competing with your friends. Dark-themed, inspired by the electric energy of heavy metal.

## Features

- **Calendar View**: Track workouts by day, see monthly stats and recent sessions
- **Workout Tracking**: Log exercises with sets, reps, and weight (kg)
  - Collapsible exercise cards
  - Quick "Repeat last session" and "Use last time" helpers
  - Free-text exercise names (no categories)
- **Challenges**: Create competitions with your crew
  - Total volume, % volume gain, session count, or exercise best weight
  - Progress bars and countdown timers
  - Automatic scoring and ranking
- **Leaderboard**: Top-3 podium with lightning bolt for 1st place
- **Shared Data**: Sync via Google Sheets or use local demo mode
- **Accessible**: WCAG AA contrast, 44px+ tap targets, keyboard and screen reader support

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:5174](http://localhost:5174) to see the app.

## Stack

- **React 19** + TypeScript
- **Vite** for build and dev server
- **Vitest** for testing
- **CSS Modules** (custom dark theme, no component library)
- **Google Apps Script** (optional) for shared backend

## Project Structure

```
src/
├── components/       # UI components (Header, TabBar, views)
├── storage/          # Storage adapters (local & Google Sheets)
├── utils/            # Calculations and calendar helpers
└── types.ts          # TypeScript interfaces

apps-script/
└── Code.gs           # Google Apps Script web app
```

## Storage

The app supports two storage modes:

1. **Local/Demo Mode** (default): Sample data in localStorage
2. **Google Sheets Mode**: Shared sheet for all users

See [SETUP.md](./SETUP.md) for detailed instructions on setting up the Google Sheets backend.

## Tests

Run tests with:

```bash
npm test
```

Tests cover:
- Volume calculation
- Challenge scoring (all metrics)
- Calendar grid generation
- Date handling

## Building for Production

```bash
npm run build
```

The build output goes to `dist/` and can be deployed to any static hosting service (Vercel, Netlify, Cloudflare Pages, etc.).

## PWA Support

The app includes a web manifest for "Add to Home Screen" on mobile devices. For full PWA support with offline caching, add a service worker.

## Visual Theme

- **Background**: Near-black with radial blue glow
- **Cards**: Steel-navy with thin silver borders
- **Accent**: Electric cyan (#00d9ff) with glow effects
- **Typography**: System font stack, cool grey secondary text
- **Icons**: Lightning bolt for 1st place and header

No band names, logos, or album art are used—only the mood and color palette.

## License

MIT
