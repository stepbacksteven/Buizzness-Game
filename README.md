# Buizzness

Buizzness is a browser-based business strategy simulator. Players start with equal capital, create a company in a custom industry, manage the operation, and compete against AI-run businesses.

## Run the prototype

Open index.html in a browser, or publish it through GitHub Pages. A deployment workflow is included in .github/workflows/deploy-pages.yml. In the repository, open Settings -> Pages and set the build source to GitHub Actions. The workflow will publish updates from main.

The local demo saves progress in your browser. It is separate from the shared online world.

## Current features

- Custom company name, industry, description, and initials.
- Equal starting capital of CAD $250,000.
- Live local cash-flow simulation.
- Product catalogue, pricing, unit costs, and new product development.
- Marketing budgets and customer satisfaction.
- Hiring, firing, payroll, and salary policy.
- Inventory purchasing and stock tracking.
- Property rent and additional locations.
- Loans, repayments, and interest.
- Research and development.
- Simulated 12% tax on positive operating income.
- AI competitor information and a local demo leaderboard.
- Calendar-month season reset in the local demo.
- Founder missions, company levels, and experience points.
- A ten-step interactive tutorial that players can pause and resume.

## Dedicated Supabase setup

The dedicated Buizzness Supabase project is connected. Its project URL and publishable key are configured in supabase-config.js. The MarketSim project remains untouched.

1. The Buizzness project has been created and connected.
2. supabase/schema.sql and supabase/world-engine.sql have both been applied as migrations.
3. The Postgres Cron job buizzness-world-tick is active and scheduled to run every minute.
4. Configure email authentication and the site's allowed redirect URLs in Supabase before inviting players.

The schema applies row-level security. Financial values are not directly writable from browser clients. The world engine validates player decisions, processes the simulation while users are offline, updates AI competitors and the leaderboard, and resets the season at the start of each calendar month.

The online backend is installed and the browser app is configured to use it. Complete end-to-end testing of account creation, company creation, decisions, background simulation, and leaderboard updates before treating the online release as production-ready. The local demo remains separate and does not sync accounts or leaderboard scores.

## Design decisions

- Single-player company management with a global leaderboard.
- AI companies act as competitors.
- Any business type can be entered as a custom industry.
- The online world follows real time and continues while players are offline.
- Monthly seasons reset business performance for everyone. Account identities remain.
- Competitor intelligence is public for AI companies, not private player financial data.

## Stack

- HTML, CSS, and JavaScript.
- Supabase Auth and Postgres for the online release.
- Supabase JavaScript client 2.120.0, pinned in the CDN URL.
