/* Content is data-driven so new cards, classes and rivals can be added without changing the game loop. */
const CATEGORIES = {
  Marketing: { tone: "coral", role: "Create demand and attract new customers", detail:"Marketing builds reach and creates short bursts of extra sales. It works best before Product or Community cards." },
  Operations: { tone: "sage", role: "Lower costs and improve how work gets done", detail:"Operations increases efficiency, reduces daily expenses, and helps the business handle more work. Pair it after Finance." },
  Product: { tone: "lavender", role: "Raise quality and increase the value of each sale", detail:"Product raises quality and creates stronger offers. Play it after Marketing to turn attention into sales." },
  Finance: { tone: "gold", role: "Generate cash and reduce operating costs", detail:"Finance provides immediate cash, recurring income, and savings. It can set up Operations cards for extra efficiency." },
  Community: { tone: "blue", role: "Build reputation, loyalty, and protection", detail:"Community improves reputation and customer loyalty. It sets up Marketing cards to bring in more customers." }
};

const CLASSES = [
  {
    id: "corner-starter",
    name: "Corner Starter",
    subtitle: "The neighborhood favourite",
    description: "A neighborhood business with dependable customers and steady operations.",
    classDetail: "Best for steady growth. High reputation gives you a reliable customer base, while balanced stats make it easier to adapt to different rivals.",
    strengths: "Strong reputation · balanced operations",
    stats: { reputation: 13, quality: 8, reach: 4, efficiency: 5, capacity: 3 },
    overhead: 8,
    starterPool: ["neighbourhood-flyers","word-of-mouth","loyalty-stamps","community-board","quick-menu","tidy-routine","bulk-order","cash-flow-map","local-partnership","welcome-bundle","customer-care","service-standard"]
  },
  {
    id: "maker-studio",
    name: "Maker Studio",
    subtitle: "The quality-first builder",
    description: "A quality-first workshop that makes fewer things, but makes them well.",
    classDetail: "Best for premium products and careful operations. Starts with the highest quality and strong efficiency, but low reach means you must work to find customers.",
    strengths: "High quality · efficient production",
    stats: { reputation: 8, quality: 14, reach: 3, efficiency: 8, capacity: 2 },
    overhead: 6,
    starterPool: ["craft-showcase","signature-release","prototype-lab","quality-check","process-board","batch-work","tool-library","cash-flow-map","customer-care","service-standard","preorder-window","reinvest-returns"]
  },
  {
    id: "growth-agency",
    name: "Growth Agency",
    subtitle: "The bold market mover",
    description: "A bold brand with a larger audience and higher daily running costs.",
    classDetail: "Best for fast customer growth. Starts with high reach and reputation, but low efficiency makes daily expenses harder to control.",
    strengths: "High reach · strong reputation",
    stats: { reputation: 12, quality: 7, reach: 9, efficiency: 3, capacity: 4 },
    overhead: 11,
    starterPool: ["social-campaign","neighbourhood-flyers","launch-event","trend-watch","referral-drive","community-board","cash-flow-map","early-invoice","customer-care","service-standard","local-partnership","smart-budget"]
  }
];

const CARDS = [
  { id:"neighbourhood-flyers", name:"Neighbourhood Flyers", category:"Marketing", cost:1, description:"Reach new customers nearby. Gain 2 reach and $12 extra revenue today.", effect:{ reach:2, nextRevenue:12 } },
  { id:"word-of-mouth", name:"Word of Mouth", category:"Community", cost:1, description:"A happy customer tells a friend. Gain 3 reputation and $8 extra revenue today.", effect:{ reputation:3, nextRevenue:8 } },
  { id:"loyalty-stamps", name:"Loyalty Stamps", category:"Marketing", cost:2, description:"Turn one-time visits into habits. Gain $4 recurring revenue each day this week.", effect:{ recurring:4, reputation:1 } },
  { id:"community-board", name:"Community Board", category:"Community", cost:1, description:"Show up where your neighbours gather. Gain 2 reputation and 1 reach.", effect:{ reputation:2, reach:1 } },
  { id:"quick-menu", name:"Quick Menu", category:"Product", cost:1, description:"Make the best choices easy to find. Gain 2 quality and $8 revenue today.", effect:{ quality:2, nextRevenue:8 } },
  { id:"tidy-routine", name:"Tidy Routine", category:"Operations", cost:1, description:"A smoother opening routine saves money. Gain 2 efficiency.", effect:{ efficiency:2 } },
  { id:"bulk-order", name:"Bulk Order", category:"Finance", cost:2, description:"Buy supplies in a smarter batch. Pay $12 and reduce daily costs by $3 this week.", effect:{ cashCost:12, discount:3 } },
  { id:"cash-flow-map", name:"Cash Flow Map", category:"Finance", cost:1, description:"See where the money goes. Gain $18 and 1 efficiency.", effect:{ cash:18, efficiency:1 } },
  { id:"local-partnership", name:"Local Partnership", category:"Community", cost:2, description:"Share customers with a nearby business. Gain 2 reach and $5 recurring revenue.", effect:{ reach:2, recurring:5 } },
  { id:"welcome-bundle", name:"Welcome Bundle", category:"Marketing", cost:2, description:"A friendly first offer. Gain 3 reach and $18 extra revenue today.", effect:{ reach:3, nextRevenue:18 } },
  { id:"customer-care", name:"Customer Care", category:"Community", cost:1, description:"Fix a small problem before it grows. Gain 2 reputation and 1 quality.", effect:{ reputation:2, quality:1 } },
  { id:"service-standard", name:"Service Standard", category:"Operations", cost:1, description:"Make every visit feel consistent. Gain 2 quality and 1 efficiency.", effect:{ quality:2, efficiency:1 } },
  { id:"craft-showcase", name:"Craft Showcase", category:"Marketing", cost:2, description:"Put your best work on display. Gain 2 reach and 2 quality.", effect:{ reach:2, quality:2 } },
  { id:"signature-release", name:"Signature Release", category:"Product", cost:2, description:"Give customers something worth coming back for. Gain 3 quality and $14 extra revenue.", effect:{ quality:3, nextRevenue:14 } },
  { id:"prototype-lab", name:"Prototype Lab", category:"Product", cost:2, description:"Test a better version. Gain 3 quality and 1 capacity.", effect:{ quality:3, capacity:1 } },
  { id:"quality-check", name:"Quality Check", category:"Operations", cost:1, description:"Catch mistakes before they cost you. Gain 2 quality and $6.", effect:{ quality:2, cash:6 } },
  { id:"process-board", name:"Process Board", category:"Operations", cost:1, description:"Put the workflow where everyone can see it. Gain 2 efficiency.", effect:{ efficiency:2 } },
  { id:"batch-work", name:"Batch Work", category:"Operations", cost:2, description:"Group similar jobs together. Gain 1 capacity and $10.", effect:{ capacity:1, cash:10 } },
  { id:"tool-library", name:"Tool Library", category:"Product", cost:2, description:"Share equipment instead of buying twice. Pay $10 and gain 3 efficiency.", effect:{ cashCost:10, efficiency:3 } },
  { id:"preorder-window", name:"Preorder Window", category:"Finance", cost:1, description:"Collect early commitments. Gain $24 now, then $2 recurring revenue.", effect:{ cash:24, recurring:2 } },
  { id:"social-campaign", name:"Social Campaign", category:"Marketing", cost:2, description:"A focused campaign finds a wider audience. Gain 4 reach.", effect:{ reach:4 } },
  { id:"launch-event", name:"Launch Event", category:"Marketing", cost:2, description:"Give people a reason to visit today. Gain $26 revenue and 1 reputation.", effect:{ nextRevenue:26, reputation:1 } },
  { id:"trend-watch", name:"Trend Watch", category:"Community", cost:1, description:"Notice what customers are asking for. Gain 2 reach and draw 1 card.", effect:{ reach:2, draw:1 } },
  { id:"referral-drive", name:"Referral Drive", category:"Marketing", cost:2, description:"Reward customers for bringing friends. Gain 3 reach and $5 recurring revenue.", effect:{ reach:3, recurring:5 } },
  { id:"early-invoice", name:"Early Invoice", category:"Finance", cost:0, description:"Collect a payment that's already due. Gain $16 and 1 energy.", effect:{ cash:16, energy:1 } },
  { id:"reinvest-returns", name:"Reinvest Returns", category:"Finance", cost:2, description:"Spend $16 to improve future earning power. Gain 2 reach and 2 quality.", effect:{ cashCost:16, reach:2, quality:2 } },
  { id:"smart-budget", name:"Smart Budget", category:"Finance", cost:1, description:"Trim waste without cutting quality. Reduce daily costs by $5 this week.", effect:{ discount:5, efficiency:1 } },
  { id:"staff-huddle", name:"Staff Huddle", category:"Operations", cost:1, description:"Get everyone moving in the same direction. Gain 1 efficiency and 1 capacity, plus 1 energy.", effect:{ efficiency:1, capacity:1, energy:1 } },
  { id:"customer-survey", name:"Customer Survey", category:"Community", cost:1, description:"Ask what people actually want. Gain 2 reputation and 2 quality.", effect:{ reputation:2, quality:2 } },
  { id:"premium-packaging", name:"Premium Packaging", category:"Product", cost:2, description:"Make the experience feel worth more. Gain 3 quality and 2 reputation.", effect:{ quality:3, reputation:2 } },
  { id:"flash-special", name:"Flash Special", category:"Marketing", cost:1, description:"Create a short burst of demand. Gain $20 revenue and 2 reach.", effect:{ nextRevenue:20, reach:2 } },
  { id:"supplier-terms", name:"Supplier Terms", category:"Finance", cost:2, description:"Negotiate a better deal. Reduce daily costs by $4 and gain $8.", effect:{ discount:4, cash:8 } },
  { id:"backup-plan", name:"Backup Plan", category:"Operations", cost:1, description:"Prepare for a rough day. Gain 2 shield and 1 efficiency.", effect:{ shield:2, efficiency:1 } },
  { id:"press-feature", name:"Press Feature", category:"Community", cost:2, description:"A good story travels. Gain 4 reputation and 2 reach.", effect:{ reputation:4, reach:2 } },
  { id:"limited-run", name:"Limited Run", category:"Product", cost:2, description:"Make a small batch feel special. Gain 2 quality and $22 extra revenue.", effect:{ quality:2, nextRevenue:22 } },
  { id:"after-hours", name:"After-hours Orders", category:"Marketing", cost:2, description:"Use quiet hours to pick up extra work. Gain $15 and $7 recurring revenue.", effect:{ cash:15, recurring:7 } },
  { id:"price-review", name:"Price Review", category:"Finance", cost:1, description:"Price your work with confidence. Gain $18 and 2 quality.", effect:{ cash:18, quality:2 } },
  { id:"team-cross-train", name:"Cross-train the Team", category:"Operations", cost:2, description:"More people can handle more tasks. Gain 2 efficiency and 1 capacity.", effect:{ efficiency:2, capacity:1 } },
  { id:"brand-refresh", name:"Brand Refresh", category:"Community", cost:2, description:"Make your business easier to remember. Gain 3 reputation and 1 reach.", effect:{ reputation:3, reach:1 } },
  { id:"repeat-order", name:"Repeat Order System", category:"Product", cost:2, description:"Make the next purchase easier. Gain 3 recurring revenue and 1 capacity.", effect:{ recurring:3, capacity:1 } }
];



/* Balance layer. Keep card definitions above readable; tune costs and effects here. */
const CARD_TUNING = {
  "neighbourhood-flyers": {cost:2,effect:{reach:2,nextRevenue:8}},
  "word-of-mouth": {cost:2,effect:{reputation:2,nextRevenue:6}},
  "loyalty-stamps": {cost:3,effect:{recurring:3,reputation:1}},
  "community-board": {cost:1,effect:{reputation:1,reach:1}},
  "quick-menu": {cost:2,effect:{quality:2,nextRevenue:5}},
  "tidy-routine": {cost:1,effect:{efficiency:2}},
  "bulk-order": {cost:2,effect:{cashCost:10,discount:4}},
  "cash-flow-map": {cost:2,effect:{cash:14,efficiency:1}},
  "local-partnership": {cost:3,effect:{reach:2,recurring:4}},
  "welcome-bundle": {cost:3,effect:{reach:3,nextRevenue:12}},
  "customer-care": {cost:1,effect:{reputation:2}},
  "service-standard": {cost:2,effect:{quality:2,efficiency:1}},
  "craft-showcase": {cost:3,effect:{reach:2,quality:2}},
  "signature-release": {cost:3,effect:{quality:3,nextRevenue:10}},
  "prototype-lab": {cost:3,effect:{quality:3,capacity:1}},
  "quality-check": {cost:2,effect:{quality:2,cash:5}},
  "process-board": {cost:1,effect:{efficiency:2}},
  "batch-work": {cost:2,effect:{capacity:1,cash:8}},
  "tool-library": {cost:2,effect:{cashCost:8,efficiency:3}},
  "preorder-window": {cost:2,effect:{cash:18,recurring:2}},
  "social-campaign": {cost:3,effect:{reach:4}},
  "launch-event": {cost:3,effect:{nextRevenue:18,reputation:1}},
  "trend-watch": {cost:2,effect:{reach:2,nextRevenue:7}},
  "referral-drive": {cost:3,effect:{reach:3,recurring:3}},
  "early-invoice": {cost:1,effect:{cash:12,energy:1}},
  "reinvest-returns": {cost:3,effect:{cashCost:12,reach:2,quality:2}},
  "smart-budget": {cost:2,effect:{discount:4,efficiency:1}},
  "staff-huddle": {cost:2,effect:{efficiency:1,capacity:1,energy:1}},
  "customer-survey": {cost:2,effect:{reputation:2,quality:1}},
  "premium-packaging": {cost:3,effect:{quality:3,reputation:2}},
  "flash-special": {cost:2,effect:{nextRevenue:15,reach:1}},
  "supplier-terms": {cost:2,effect:{discount:4,cash:8}},
  "backup-plan": {cost:1,effect:{shield:2,efficiency:1}},
  "press-feature": {cost:3,effect:{reputation:3,reach:2}},
  "limited-run": {cost:3,effect:{quality:2,nextRevenue:16}},
  "after-hours": {cost:2,effect:{cash:10,recurring:5}},
  "price-review": {cost:2,effect:{cash:12,quality:1}},
  "team-cross-train": {cost:3,effect:{efficiency:2,capacity:1}},
  "brand-refresh": {cost:2,effect:{reputation:2,reach:1}},
  "repeat-order": {cost:3,effect:{recurring:3,capacity:1}}
};
CARDS.forEach(card => {
  const tuned = CARD_TUNING[card.id];
  if (tuned) {
    card.cost = tuned.cost;
    card.effect = tuned.effect;
  }
});

/* Play order matters. The second category receives the listed chain bonus. */
const CATEGORY_CHAINS = {
  "Community>Marketing": {label:"Local buzz",detail:"Neighbourhood trust brings new customers.",effect:{reach:1,nextRevenue:8}},
  "Marketing>Product": {label:"Demand meets quality",detail:"Turn fresh attention into stronger sales.",effect:{quality:1,nextRevenue:10}},
  "Product>Marketing": {label:"Showcase launch",detail:"A better offer gives the campaign more pull.",effect:{reach:2}},
  "Finance>Operations": {label:"Lean investment",detail:"Use cash planning to improve the workflow.",effect:{efficiency:2}},
  "Operations>Finance": {label:"Waste-free cashflow",detail:"Efficient operations unlock extra savings.",effect:{cash:10,discount:2}},
  "Marketing>Community": {label:"Customer connection",detail:"New attention becomes lasting trust.",effect:{reputation:2}},
  "Community>Product": {label:"Made for regulars",detail:"Customer feedback improves the offer.",effect:{quality:2}},
  "Product>Finance": {label:"Premium pricing",detail:"A stronger product supports higher returns.",effect:{cash:12}},
  "Finance>Marketing": {label:"Funded campaign",detail:"Put the budget behind customer growth.",effect:{reach:2}},
  "Operations>Product": {label:"Consistent quality",detail:"A reliable process improves the product.",effect:{quality:1,capacity:1}}
};

const BUSINESSES = [
  { id:"cinder-and-co", name:"Cinder & Co.", title:"The price-cutting chain", mood:"cinder", modifier:{kind:"revenueCut",value:0.10,label:"Undercut Pricing",description:"Their constant discounts make your daily revenue 10% lower."}, stats:{reputation:11,quality:8,reach:8,efficiency:5,capacity:5}, overhead:9, moves:[{name:"Weekend Markdown",revenue:18},{name:"Bulk Buying",cost:5},{name:"Loyalty Blitz",reputation:1}] },
  { id:"monolith-market", name:"Monolith Market", title:"The scale machine", mood:"monolith", modifier:{kind:"expenseAdd",value:5,label:"Supplier Lock-in",description:"Their supplier contracts make your daily operating costs $5 higher."}, stats:{reputation:9,quality:10,reach:7,efficiency:7,capacity:7}, overhead:12, moves:[{name:"Volume Order",revenue:20},{name:"Centralized Shipping",cost:7},{name:"Shelf Expansion",growth:1}] },
  { id:"velvet-vice", name:"Velvet Vice", title:"The image-first brand", mood:"velvet", modifier:{kind:"reputationCut",value:0.22,label:"Image Campaign",description:"Their polished campaign makes reputation gains 22% less effective this week."}, stats:{reputation:18,quality:12,reach:9,efficiency:4,capacity:4}, overhead:11, moves:[{name:"Glossy Campaign",revenue:12,reputation:2},{name:"Premium Launch",revenue:22},{name:"Influencer Dinner",reputation:2}] },
  { id:"blackglass-brands", name:"Blackglass Brands", title:"The quiet acquirer", mood:"blackglass", modifier:{kind:"cashDrain",value:4,label:"Contract Capture",description:"They lock up local contracts, costing you $4 at the end of each day."}, stats:{reputation:13,quality:12,reach:6,efficiency:8,capacity:6}, overhead:8, moves:[{name:"Exclusive Contract",revenue:20},{name:"Quiet Acquisition",growth:2},{name:"Lean Back Office",cost:8}] },
  { id:"ironclad-retail", name:"Ironclad Retail", title:"The relentless operator", mood:"ironclad", modifier:{kind:"energyTax",value:1,label:"Operational Pressure",description:"Their scale slows your team. Your first card each day costs 1 extra energy."}, stats:{reputation:10,quality:9,reach:7,efficiency:11,capacity:8}, overhead:14, moves:[{name:"Overtime Shift",revenue:24,cost:8},{name:"Stock Rotation",growth:1},{name:"Route Optimization",cost:9}] },
  { id:"crown-circuit", name:"Crown Circuit", title:"The attention monopolist", mood:"crown", modifier:{kind:"reachTax",value:1,label:"Ad Space Grab",description:"They dominate local ad space. You lose 1 reach at the start of each day."}, stats:{reputation:15,quality:10,reach:14,efficiency:5,capacity:5}, overhead:13, moves:[{name:"Sponsored Spotlight",revenue:25},{name:"Audience Retargeting",reputation:1},{name:"Big Launch",revenue:18,reach:1}] },
  { id:"nightfall-supply", name:"Nightfall Supply", title:"The low-cost supplier", mood:"nightfall", modifier:{kind:"qualityCut",value:1,label:"Quality Confusion",description:"Their lookalike products put pressure on your standards. Lose 1 quality each day."}, stats:{reputation:9,quality:13,reach:6,efficiency:10,capacity:7}, overhead:8, moves:[{name:"Cheap Bundle",revenue:18},{name:"Factory Run",cost:10},{name:"Copycat Range",growth:1}] },
  { id:"apex-syndicate", name:"Apex Syndicate", title:"The data-led competitor", mood:"apex", modifier:{kind:"nextRevenueCut",value:0.16,label:"Demand Forecasting",description:"Their demand data takes 16% off your extra card-generated revenue."}, stats:{reputation:15,quality:13,reach:11,efficiency:9,capacity:7}, overhead:13, moves:[{name:"Dynamic Pricing",revenue:21},{name:"Predictive Stock",cost:8},{name:"Precision Ads",revenue:17}] },
  { id:"gilded-leaf", name:"Gilded Leaf Group", title:"The premium specialist", mood:"gilded", modifier:{kind:"expenseAdd",value:8,label:"Premium Standards",description:"They raise customer expectations. Your daily costs increase by $8."}, stats:{reputation:20,quality:17,reach:8,efficiency:5,capacity:5}, overhead:14, moves:[{name:"Concierge Service",revenue:28,reputation:2},{name:"Premium Materials",cost:12},{name:"Member Preview",revenue:20}] },
  { id:"coldfront-commerce", name:"Coldfront Commerce", title:"The delivery network", mood:"coldfront", modifier:{kind:"recurringCut",value:0.35,label:"Subscription Capture",description:"Their subscription deals reduce your recurring revenue by 35%."}, stats:{reputation:12,quality:11,reach:12,efficiency:10,capacity:10}, overhead:14, moves:[{name:"Route Surge",revenue:23},{name:"Auto-renewal Drive",growth:2},{name:"Warehouse Shift",cost:9}] },
  { id:"red-ledger-holdings", name:"Red Ledger Holdings", title:"The cash-rich rival", mood:"ledger", modifier:{kind:"cashDrain",value:6,label:"Aggressive Collection",description:"Their finance team pressures your cash flow. Lose $6 at each day close."}, stats:{reputation:12,quality:12,reach:10,efficiency:8,capacity:7}, overhead:10, moves:[{name:"Early Collection",revenue:25},{name:"Debt Refinance",cost:6},{name:"Cash Reserve",growth:2}] },
  { id:"razorleaf-retail", name:"Razorleaf Retail", title:"The copy-and-paste chain", mood:"razorleaf", modifier:{kind:"statPressure",value:1,label:"Fast Follower",description:"They copy your improvements. The first stat gain you make each day is reduced by 1."}, stats:{reputation:10,quality:11,reach:9,efficiency:8,capacity:8}, overhead:11, moves:[{name:"Fast Imitation",revenue:18},{name:"Rapid Rollout",growth:1},{name:"Trend Copy",reputation:1}] },
  { id:"null-and-nettle", name:"Null & Nettle", title:"The reputation saboteur", mood:"nettle", modifier:{kind:"reputationDrain",value:1,label:"Review Flood",description:"Their review campaign chips away at 1 reputation each day."}, stats:{reputation:16,quality:12,reach:8,efficiency:7,capacity:6}, overhead:10, moves:[{name:"Review Push",reputation:2},{name:"Quiet Discount",revenue:16},{name:"Customer Poaching",revenue:19}] },
  { id:"brightline-works", name:"Brightline Works", title:"The high-throughput workshop", mood:"brightline", modifier:{kind:"capacityTax",value:1,label:"Capacity Squeeze",description:"They reserve key local resources. Lose 1 capacity at the start of each day."}, stats:{reputation:11,quality:14,reach:7,efficiency:12,capacity:12}, overhead:15, moves:[{name:"Overnight Batch",revenue:24},{name:"Shared Machinery",cost:9},{name:"Rush Contract",revenue:20}] },
  { id:"the-grand-assembly", name:"The Grand Assembly", title:"The polished conglomerate", mood:"assembly", modifier:{kind:"revenueCut",value:0.08,label:"Market Saturation",description:"Their huge footprint crowds your market. Your daily revenue is 8% lower."}, stats:{reputation:19,quality:16,reach:15,efficiency:12,capacity:12}, overhead:18, moves:[{name:"National Campaign",revenue:32,reputation:1},{name:"Bulk Network",cost:13},{name:"Category Takeover",growth:3}] }
];

const EVENTS = [
  { name:"A neighbourhood festival", text:"The streets are busy. Both businesses get a little extra attention for the rest of the week.", player:{revenueMult:1.16}, rival:{revenueMult:1.12}, tone:"sunny" },
  { name:"A supplier shortage", text:"A key supply is harder to find. Both businesses pay more to keep running.", player:{expenseAdd:7}, rival:{expenseAdd:8}, tone:"cloudy" },
  { name:"A post goes viral", text:"A customer shares a great experience. Your reputation rises, and the rival gets a smaller boost.", player:{reputation:3,revenueMult:1.08}, rival:{reputation:1,revenueMult:1.03}, tone:"sunny" },
  { name:"A wave of bad reviews", text:"A service issue is trending locally. Both businesses take a reputation hit.", player:{reputation:-2,revenueMult:0.96}, rival:{reputation:-2,revenueMult:0.96}, tone:"cloudy" },
  { name:"A local grant opens", text:"A small business grant becomes available. Both businesses receive a one-time cash boost.", player:{cash:28}, rival:{cash:28}, tone:"sunny" },
  { name:"A sudden trend", text:"Customers are looking for something new. The business with the stronger quality gains more.", player:{quality:2,revenueMult:1.1}, rival:{quality:1,revenueMult:1.06}, tone:"sunny" },
  { name:"A rent adjustment", text:"The landlord offers a temporary discount to both businesses.", player:{expenseAdd:-5}, rival:{expenseAdd:-4}, tone:"sunny" },
  { name:"A crowded market", text:"More sellers arrive in town. Both businesses see a smaller crowd.", player:{revenueMult:0.91}, rival:{revenueMult:0.92}, tone:"cloudy" }
];

const FINAL_BOSS = {
  id:"the-boardroom",
  name:"The Boardroom",
  title:"The business that owns the market",
  description:"It has studied every rival you defeated. Every weekly modifier returns for one final challenge.",
  stats:{reputation:32,quality:30,reach:30,efficiency:24,capacity:24},
  overhead:30,
  moves:[{name:"Full Market Sweep",revenue:45},{name:"Contract Control",cost:18},{name:"Total Brand Push",reputation:3},{name:"Predictive Expansion",growth:4}]
};

function getCard(id) { return CARDS.find(card => card.id === id); }
function shuffle(items) {
  const result = items.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = result[i]; result[i] = result[j]; result[j] = temp;
  }
  return result;
}
