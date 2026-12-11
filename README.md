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

The online backend files are prepared, but they have not been applied to a dedicated Buizzness project. The currently visible Supabase project already contains MarketSim migrations, so it has been left untouched.

1. Create a dedicated Supabase project for Buizzness.
2. Add its project URL and publishable key to supabase-config.js. Never put a secret or service-role key in browser code.
3. Run supabase/schema.sql in the project's SQL Editor.
4. Run supabase/world-engine.sql after the first file succeeds.
5. In Project Settings -> Data API, expose the public tables used by the app. Keep the private schema unexposed.
6. Configure email authentication and the site's allowed redirect URLs.

The schema applies row-level security. Financial values are not directly writable from browser clients. The world engine validates player decisions, processes the simulation while users are offline, updates AI competitors and the leaderboard, and resets the season at the start of each calendar month.

The online version still needs to be connected to a dedicated project and tested before it can be considered live. The local demo does not sync accounts or leaderboard scores.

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
