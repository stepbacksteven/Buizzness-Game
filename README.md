# Good Company

A browser-based business roguelike prototype. It runs entirely in the browser and uses no backend or account system.

## Play

Open `index.html` locally, or use the GitHub Pages deployment for the live version.

## Current prototype

- Three starting classes with different stats and different opening card pools.
- A three-reel slot-machine draft that randomly selects three starter cards.
- Twenty-five unique cards across Marketing, Operations, Product, Finance, and Community.
- Four card rarities: Common, Rare, Epic, and Legendary. Higher rarities have lower offer weights.
- Five energy per day and a four-slot planning board. Cards resolve from left to right, skipping empty slots.
- A five-card active limit across your hand and board. Extra owned cards remain in your stockpile.
- When your five active slots are full, draw by choosing a hand card to discard and replace with a stockpile card. Draw costs increase during the day: 1 energy, then 2, then 3, and so on.
- A deck viewer separates stockpile, discarded cards, hand cards, and cards on the board.
- Synergies use Leads, Loyalty, Work Orders, Stock, and Reserve. Card effects can depend on board position, the card before them, playing alone, or remaining unplayed.
- Day 1 of every week has no new-card offer. From Day 2 onward, choose one of two random cards or skip.
- A guided first-day tutorial highlights the controls and locks unrelated actions while each step is active. It appears once per run.
- Fourteen permanent passive upgrades can be earned after weekly wins. Each is assigned a rarity and higher-rarity upgrades appear less often.
- Fifteen rival businesses. Ten are selected in random order for each run.
- Unique rival modifiers, daily simulated rival turns, and weekly events affecting both companies.
- Animated weekly stat comparisons and company-value results.
- A final boss combining all ten rival modifiers, followed by endless mode.
- No card leveling, no meta progression, and no saved run data. Refreshing starts fresh.

## Project structure

- `index.html`: application shell.
- `styles.css`: visual design, animations, and responsive layout.
- `data.js`: classes, cards, rarity, category combos, rival businesses, and events.
- `game.js`: game state, hand and stockpile management, card effects, passive upgrades, rival simulation, and progression.

Add cards, classes, rivals, or events in `data.js`. Add passive upgrades in `game.js` through the `PASSIVES` collection.

## Prototype notes

The economy and rival decisions are simulated. There is no multiplayer, online leaderboard, backend, account system, or persistent save system.
