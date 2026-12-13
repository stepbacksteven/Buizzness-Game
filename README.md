# Good Company

A browser-based business roguelike prototype. It runs entirely in the browser and uses no backend or account system.

## Play

Open `index.html` locally, or enable GitHub Pages with the included workflow to publish the repository.

## Current prototype

- Three starting classes with different stats and opening card pools.
- A roulette-style draft that adds three cards to your starting deck.
- Forty unique cards across Marketing, Operations, Product, Finance, and Community.
- Five energy each day, card draw, category chains, card mastery, recurring revenue, and cost reduction.
- Fifteen rival businesses. Ten are selected and shuffled for each run.
- A unique weekly modifier and simulated rival business turn for each rival.
- A random event halfway through each week that affects both businesses for the rest of that week.
- Weekly company-value comparisons, card rewards, a combined-modifier final boss, and endless mode.
- No meta progression or saved run data. Refreshing starts fresh.

## Project structure

- `index.html`: application shell.
- `styles.css`: visual design and responsive layout.
- `data.js`: classes, cards, rival businesses, events, and balance data.
- `game.js`: game state, daily economy, card play, rival simulation, and progression.

Add cards, classes, rivals, or events in `data.js`. The game loop reads from those data collections.

## Prototype notes

The economy and rival decisions are currently simulated. There is no multiplayer, online leaderboard, backend, account system, or persistent save system.
