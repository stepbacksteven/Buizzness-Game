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
    starterPool: ["market-teaser","customer-club","prep-station","review-wall","supplier-credit","inventory-buffer","referral-codes","service-recovery"]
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
    starterPool: ["prep-station","inventory-buffer","preorder-batch","bundle-builder","subscription-box","lean-process","aftercare-kit","reserve-account"]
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
    starterPool: ["market-teaser","referral-codes","coupon-drop","retargeting-pixel","cross-promotion","review-wall","dynamic-pricing","neighbourhood-market"]
  }
];

const CARDS = [
  {id:"market-teaser",name:"Market Teaser",category:"Marketing",rarity:"common",cost:1,summary:"+2 Leads",description:"Create two Leads. Leads power Product cards and sales combos.",flavor:"First slot: create one extra Lead.",effect:{leads:2},positionBonus:{slot:0,effect:{leads:1}}},
  {id:"referral-codes",name:"Referral Codes",category:"Marketing",rarity:"common",cost:1,summary:"Turn 2 Loyalty into 2 Leads",description:"Convert up to two Loyalty into Leads. If played after Community, create one more Lead.",flavor:"A small network can create a lot of demand.",effect:{convertLoyaltyToLeads:2},pairBonus:{afterCategory:"Community",effect:{leads:1}}},
  {id:"coupon-drop",name:"Coupon Drop",category:"Marketing",rarity:"rare",cost:2,summary:"Spend up to 2 Leads for $9 each",description:"Turn up to two Leads into immediate sales. Your next Product card gains another $8 sales.",flavor:"A quick sale can set up a better offer.",effect:{spendLeads:{max:2,cashEach:9},special:"couponDrop"}},
  {id:"retargeting-pixel",name:"Retargeting Pixel",category:"Marketing",rarity:"epic",cost:2,summary:"Prime your next Product card",description:"Your next Product card gains $8 sales per Lead it consumes, and returns one spent Lead to your supply.",flavor:"Bring interested customers back.",effect:{special:"retargetingPixel"}},
  {id:"cross-promotion",name:"Cross-Promotion",category:"Marketing",rarity:"rare",cost:3,summary:"Repeat half of the last token gain",description:"Copy half of the Leads, Loyalty, Work Orders, or Stock created by the previous card.",flavor:"Works best immediately after a setup card.",effect:{special:"crossPromotion"}},

  {id:"prep-station",name:"Prep Station",category:"Operations",rarity:"common",cost:1,summary:"+2 Work Orders",description:"Create two Work Orders. Each Work Order reduces the next Product card's energy cost by one.",flavor:"Second slot: create one extra Work Order.",effect:{workOrders:2},positionBonus:{slot:1,effect:{workOrders:1}}},
  {id:"batch-scheduler",name:"Batch Scheduler",category:"Operations",rarity:"rare",cost:2,summary:"Set up a two-card sequence",description:"Look at your next two played cards. Different categories refund one energy. Matching categories generate $15.",flavor:"Plan the next two slots carefully.",effect:{special:"batchScheduler"}},
  {id:"inventory-buffer",name:"Inventory Buffer",category:"Operations",rarity:"common",cost:2,summary:"+2 Stock",description:"Create two Stock. Each Stock consumed by a Product card adds $9 sales and waives $5 of its cash cost.",flavor:"If left unplayed, keep one extra Stock.",effect:{stock:2},unplayedBonus:{stock:1}},
  {id:"cross-training",name:"Cross-Training",category:"Operations",rarity:"epic",cost:3,summary:"Double your next category chain",description:"Your next category-combination bonus triggers twice. The second trigger is at half strength.",flavor:"Set this up before a strong sequence.",effect:{special:"crossTraining"}},
  {id:"lean-process",name:"Lean Process",category:"Operations",rarity:"rare",cost:2,summary:"Save $4 per new category",description:"Each different category played after this card reduces today's operating costs by $4, up to $12.",flavor:"Place it early to support a varied plan.",effect:{special:"leanProcess"}},

  {id:"preorder-batch",name:"Preorder Batch",category:"Product",rarity:"rare",cost:2,summary:"Spend up to 2 Leads for $16 and $3 recurring each",description:"Turn up to two Leads into $16 cash and $3 daily recurring revenue each. After Marketing, gain another $8 cash.",flavor:"Demand first, production second.",effect:{spendLeads:{max:2,cashEach:16,recurringEach:3}},pairBonus:{afterCategory:"Marketing",effect:{cash:8}}},
  {id:"subscription-box",name:"Subscription Box",category:"Product",rarity:"epic",cost:3,summary:"Spend up to 2 Loyalty for $5 recurring each",description:"Convert up to two Loyalty into $5 daily recurring revenue each. After Community, gain one extra Loyalty before conversion.",flavor:"Built for customers who return.",effect:{spendLoyalty:{max:2,recurringEach:5}},pairBonus:{afterCategory:"Community",effect:{loyalty:1}}},
  {id:"bundle-builder",name:"Bundle Builder",category:"Product",rarity:"rare",cost:2,summary:"Reward a Marketing or Operations setup",description:"After Marketing, spend one Lead for $18 sales. After Operations, spend one Work Order to reduce the next card's cost by one energy.",flavor:"Its effect depends on the card before it.",effect:{special:"bundleBuilder"}},
  {id:"limited-drop",name:"Limited Drop",category:"Product",rarity:"epic",cost:3,summary:"Spend all Leads for $12 sales each",description:"Convert every Lead into $12 sales. Spending at least two Leads also creates two Loyalty. Fourth slot: gain another $6 per Lead.",flavor:"A strong final move for a prepared sequence.",effect:{special:"limitedDrop"},positionBonus:{slot:3,effect:{special:"limitedDropFourth"}}},
  {id:"aftercare-kit",name:"Aftercare Kit",category:"Product",rarity:"common",cost:1,summary:"Boost the next 2 cash cards",description:"The next two cards that generate cash also add $5 daily recurring revenue each.",flavor:"Follow up after a sale.",effect:{special:"aftercareKit"}},

  {id:"supplier-credit",name:"Supplier Credit",category:"Finance",rarity:"common",cost:1,summary:"Make your next cash cost free",description:"Waive the next card's cash cost. If unused by day close, collect $10.",flavor:"First slot: also gain $5 cash.",effect:{special:"supplierCredit"},positionBonus:{slot:0,effect:{cash:5}}},
  {id:"reserve-account",name:"Reserve Account",category:"Finance",rarity:"rare",cost:2,summary:"Set aside $15 in reserve",description:"Build a $15 reserve. Each later Operations card adds $5. At day close, release the reserve with a 20% bonus.",flavor:"Fourth slot: add another $15 to the reserve.",effect:{special:"reserveAccount"},positionBonus:{slot:3,effect:{reserve:15}}},
  {id:"dynamic-pricing",name:"Dynamic Pricing",category:"Finance",rarity:"epic",cost:2,summary:"+$6 per Lead spent by your next Product",description:"Your next Product card gains $6 sales for every Lead it consumes. After Marketing, prime it with one extra Lead.",flavor:"Demand makes the price stronger.",effect:{special:"dynamicPricing"},pairBonus:{afterCategory:"Marketing",effect:{leads:1}}},
  {id:"invoice-factoring",name:"Invoice Factoring",category:"Finance",rarity:"epic",cost:3,summary:"Convert recurring income into cash",description:"Gain five times your daily recurring revenue immediately, then lose that recurring income for the rest of the week.",flavor:"Play alone: collect an extra $20.",effect:{special:"invoiceFactoring"},soloBonus:{cash:20}},
  {id:"profit-share",name:"Profit Share",category:"Finance",rarity:"legendary",cost:4,summary:"Earn 15% of later card cash",description:"If three different categories resolve after this card, earn 15% of their combined card-generated cash. Fourth slot: add $10 to the payout.",flavor:"A costly card that rewards a complete sequence.",effect:{special:"profitShare"},positionBonus:{slot:3,effect:{profitShareBonus:10}}},

  {id:"customer-club",name:"Customer Club",category:"Community",rarity:"common",cost:1,summary:"+2 Loyalty",description:"Create two Loyalty. If this card remains unplayed, gain $2 daily recurring revenue.",flavor:"Loyal customers keep coming back.",effect:{loyalty:2},unplayedBonus:{recurring:2}},
  {id:"review-wall",name:"Review Wall",category:"Community",rarity:"rare",cost:1,summary:"Prepare your next Marketing or Product card",description:"Your next Marketing card creates two Leads. Your next Product card creates one Loyalty. First slot: gain one Shield.",flavor:"A strong reputation improves the next offer.",effect:{special:"reviewWall"},positionBonus:{slot:0,effect:{shield:1}}},
  {id:"service-recovery",name:"Service Recovery",category:"Community",rarity:"rare",cost:2,summary:"+2 Shield",description:"Gain two Shield to block rival cash or reputation pressure. If left unplayed, gain one extra Shield.",flavor:"Keep it ready for a rough day.",effect:{shield:2},unplayedBonus:{shield:1}},
  {id:"neighbourhood-market",name:"Neighbourhood Market",category:"Community",rarity:"epic",cost:3,summary:"Different categories create Loyalty",description:"Each different category played after this card creates one Loyalty. Three different categories also earn $25 at day close.",flavor:"Play it before a varied sequence. Alone: gain two Reputation.",effect:{special:"neighbourhoodMarket"},soloBonus:{reputation:2}},
  {id:"referral-network",name:"Referral Network",category:"Community",rarity:"legendary",cost:3,summary:"Product Leads also create Loyalty",description:"Every Lead spent by a Product card after this also creates Loyalty. When you reach two Loyalty this way, gain $8 daily recurring revenue.",flavor:"A network that feeds itself.",effect:{special:"referralNetwork"}}
];

/* General category chains are useful, but the card-specific triggers do most of the work. */
const CATEGORY_CHAINS = {
  "Community>Marketing": {
    label:"Word travels",
    detail:"Customer loyalty helps the campaign find new leads.",
    effect:{loyalty:1,leads:1}
  },
  "Marketing>Product": {
    label:"Turn attention into orders",
    detail:"A product launch converts one lead into extra sales.",
    effect:{spendLeads:{max:1,nextRevenueEach:10}}
  },
  "Product>Marketing": {
    label:"Showcase effect",
    detail:"A strong product gives the campaign another lead and builds loyalty.",
    effect:{leads:1,loyalty:1}
  },
  "Finance>Operations": {
    label:"Funded workflow",
    detail:"Good cash planning creates a work order and a small cost saving.",
    effect:{workOrders:1,discount:2}
  },
  "Operations>Finance": {
    label:"Efficient cashflow",
    detail:"A cleaner workflow creates cash and a small reserve.",
    effect:{cash:8,reserve:3}
  },
  "Marketing>Community": {
    label:"New customers stay",
    detail:"A campaign creates loyalty when it is followed by community care.",
    effect:{loyalty:2}
  },
  "Community>Product": {
    label:"Built for regulars",
    detail:"Customer loyalty turns into recurring orders.",
    effect:{spendLoyalty:{max:1,recurringEach:3}}
  },
  "Product>Finance": {
    label:"Premium margin",
    detail:"A stronger offer creates an immediate cash return.",
    effect:{cash:12}
  },
  "Finance>Marketing": {
    label:"Fund the next campaign",
    detail:"A financial move leaves two leads ready for marketing.",
    effect:{leads:2}
  },
  "Operations>Product": {
    label:"Ready for production",
    detail:"A smoother operation leaves stock ready for the next product card.",
    effect:{stock:1}
  }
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
