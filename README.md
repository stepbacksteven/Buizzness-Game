# Buizzness

Buizzness is a browser-based business strategy simulator. Players start with equal capital, create a company in a custom industry, manage the operation, and compete against AI-run businesses.

## Run the prototype

Open index.html in a browser, or turn on GitHub Pages for this repository.

The current build includes a local demo. Progress saves in the browser you use. This is a prototype, not yet the shared online world or global leaderboard.

## Prototype features

- Custom company name, industry, description, and initials.
- Equal starting capital of CAD $250,000.
- Live cash-flow simulation while the demo is open.
- Product pricing and unit costs.
- Marketing budgets and customer satisfaction.
- Hiring, payroll, and staff management.
- Inventory ordering.
- Loans and repayments.
- Research and development.
- Additional business locations.
- AI competitor dashboard and a demo leaderboard.
- Monthly season reset in local demo mode.

## Supabase setup

The online backend is not connected yet. Do not reuse the existing MarketSim project without confirming that it is intended for Buizzness.

1. Create or select a dedicated Buizzness Supabase project.
2. Add the project URL and publishable key to supabase-config.js.
3. Apply supabase/schema.sql in the project's SQL Editor.
4. In Project Settings -> Data API, expose the public tables used by the game. New projects may not expose them automatically.
5. Configure Auth email settings and allowed redirect URLs.

The schema enables row-level security. Browser clients cannot write company financial results. The shared simulation, offline progression, leaderboard scoring, and monthly reset still need server-side functions and scheduled jobs before the online game is ready.

## Design decisions

- Single-player company management with a global leaderboard.
- AI companies act as competitors.
- Any business type can be entered as a custom industry.
- The shared world follows real time and continues while players are offline.
- Monthly seasons reset business performance for everyone. Account identities remain.
- Competitor intelligence is public for AI companies, not private player financial data.

## Stack

- HTML, CSS, and JavaScript.
- Supabase Auth and Postgres for the online release.
- Supabase JavaScript client 2.120.0, pinned in the CDN URL.
