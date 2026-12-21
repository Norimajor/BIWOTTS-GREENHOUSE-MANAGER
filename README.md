# Biwotts Greenhouse Manager

A responsive greenhouse operations dashboard for recording farm activity, schedules, and financial totals.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Current implementation

- Responsive desktop and mobile navigation
- Overview dashboard with KES cash totals
- Greenhouse, harvest, sales, expense, spray, challenge, report, and settings workspace states
- Quick-record modal with browser-local persistence
- Automatic monthly calendar
- Shareable record snapshot links
- Optional demo records clearly marked as demo data

The supplied greenhouse photo was not available as a file in the workspace, so the welcome panel uses a locally designed greenhouse visual treatment until the image is copied into `public/`.

## Data note

This initial build uses browser local storage for demo interactions. Production use should move records to a database with authentication, farm isolation, row-level security, private image storage, and server-side validation.
