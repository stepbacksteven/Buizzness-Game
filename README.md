# Good Company

A browser-based business roguelike prototype. It runs entirely in the browser and uses no backend or account system.

## Play

Open `index.html` locally, or use the GitHub Pages deployment for the live version.

## Current prototype

- Three starting classes with different stats and class-specific opening card pools.
- A three-reel slot-machine draft that randomly selects three starter cards.
- Forty unique cards across Marketing, Operations, Product, Finance, and Community.
- Five energy per day and a four-slot planning board with independent positions. Empty slots can be left open. Cards resolve from left to right.
- Optional extra draws cost 1 energy, then 2, then 3, increasing with each paid draw that day.
- An interactive first-day tutorial introduces card placement, sequence order, drawing, and day resolution.
- Category sequence bonuses that reward playing cards in specific orders.
- The opening deck contains only the three cards from the class slot-machine draft. Starting on Day 2, daily offers present two cards or a skip. Selected cards join the run deck. Owned cards gain a level.
- Card mastery, recurring revenue, cost reduction, and card rewards after weekly wins.
- Fifteen rival businesses. Ten are selected in random order for each run.
- Unique rival modifiers, daily simulated rival turns, and weekly events affecting both companies.
- Animated weekly stat comparisons and company-value results.
- A final boss combining all ten rival modifiers, followed by endless mode.
- No meta progression or saved run data. Refreshing starts fresh.

## Project structure

- `index.html`: application shell.
- `styles.css`: visual design, animations, and responsive layout.
- `data.js`: classes, cards, balance values, category combos, rival businesses, and events.
- `game.js`: game state, daily drafts, card planning and resolution, rival simulation, and progression.

Add cards, classes, rivals, or events in `data.js`. The game loop reads from those data collections.

## Prototype notes

The economy and rival decisions are simulated. There is no multiplayer, online leaderboard, backend, account system, or persistent save system.
