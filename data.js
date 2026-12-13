/* Content is data-driven so new cards, classes and rivals can be added without changing the game loop. */
const CATEGORIES = {
  Marketing: { tone: "coral", role: "Find customers", detail:"Create Leads, then follow with Product cards to turn interest into sales." },
  Operations: { tone: "sage", role: "Make work more efficient", detail:"Create a small number of Work Orders, reduce today's costs, and prepare Product cards." },
  Product: { tone: "lavender", role: "Turn resources into sales", detail:"Spend Leads, Loyalty, or Stock to create sales and daily recurring income." },
  Finance: { tone: "gold", role: "Manage your money", detail:"Create cash, recurring income, temporary reserves, and savings on today's costs." },
  Community: { tone: "blue", role: "Keep customers and protect your business", detail:"Create Loyalty, improve Reputation, and gain Protection against rival pressure." }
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
  {id:"market-teaser",name:"Market Teaser",category:"Marketing",rarity:"common",cost:1,summary:"Create 2 Leads. First slot: create 1 more.",description:"Leads are potential customers. Product cards spend them to create sales.",flavor:"Best before Preorder Batch or Limited Drop. Marketing followed by Product also spends 1 Lead for $8 extra sales.",effect:{leads:2},positionBonus:{slot:0,effect:{leads:1}}},
  {id:"referral-codes",name:"Referral Codes",category:"Marketing",rarity:"common",cost:1,summary:"Create 1 Lead, then convert up to 1 Loyalty into another.",description:"You always get a Lead, even when you have no Loyalty to convert.",flavor:"After Community, create 1 extra Lead. Community followed by Marketing also creates 1 Lead and 1 Loyalty.",effect:{leads:1,convertLoyaltyToLeads:1},pairBonus:{afterCategory:"Community",effect:{leads:1}}},
  {id:"coupon-drop",name:"Coupon Drop",category:"Marketing",rarity:"rare",cost:2,summary:"+$4 cash, then up to 2 Leads become $7 each.",description:"Your next Product card also gains $6 in sales. The cash effect works even when you have no Leads.",flavor:"Use Market Teaser first, then follow Coupon Drop with a Product card.",effect:{cash:4,spendLeads:{max:2,cashEach:7},special:"couponDrop"}},
  {id:"retargeting-pixel",name:"Retargeting Pixel",category:"Marketing",rarity:"epic",cost:2,summary:"Create 1 Lead and prime your next Product card.",description:"The next Product card gains $5 sales per Lead spent and returns 1 Lead to you.",flavor:"Play before Preorder Batch or Limited Drop. Its extra Lead means the card is useful even without a Product follow-up.",effect:{leads:1,special:"retargetingPixel"}},
  {id:"cross-promotion",name:"Cross-Promotion",category:"Marketing",rarity:"rare",cost:2,summary:"Repeat half of your last resource gain.",description:"Copies half of the last Leads, Loyalty, Work Orders, or Stock gained. If no resource was gained first, create 1 Lead.",flavor:"Play directly after Market Teaser, Customer Club, Prep Station, or Inventory Buffer.",effect:{special:"crossPromotion"}},
  {id:"prep-station",name:"Prep Station",category:"Operations",rarity:"common",cost:1,summary:"Create 1 Work Order. Second slot: create 1 more.",description:"A Work Order reduces the next Product card's energy cost by 1. A Product card still costs at least 1 energy.",flavor:"Use before a Product card. Work Orders are capped at 2, so extra copies cannot build an unlimited discount.",effect:{workOrders:1},positionBonus:{slot:1,effect:{workOrders:1}}},
  {id:"batch-scheduler",name:"Batch Scheduler",category:"Operations",rarity:"rare",cost:2,summary:"Set up your next 2 cards.",description:"If the next two cards have different categories, regain 1 energy. If they match, gain $10 cash.",flavor:"Choose the next two cards based on whether you need energy or cash.",effect:{special:"batchScheduler"}},
  {id:"inventory-buffer",name:"Inventory Buffer",category:"Operations",rarity:"common",cost:1,summary:"Create 1 Stock. Unplayed: create 1 more.",description:"The next Product card consumes 1 Stock for $7 extra sales. Any Stock left at day close carries into tomorrow.",flavor:"Play before a Product card, or keep it in your hand when you want to save Stock for later.",effect:{stock:1},unplayedBonus:{stock:1}},
  {id:"cross-training",name:"Cross-Training",category:"Operations",rarity:"epic",cost:2,summary:"Repeat your next category combo at half strength.",description:"The next category combination triggers a second time with a smaller bonus.",flavor:"Place it before a strong category pair, such as Marketing then Product or Operations then Finance.",effect:{special:"crossTraining"}},
  {id:"lean-process",name:"Lean Process",category:"Operations",rarity:"rare",cost:2,summary:"Save $3 for each new category played after this.",description:"Each different category after this card reduces today's operating costs by $3, up to $9 total.",flavor:"Play it early, then use three different categories. The savings reset each day.",effect:{special:"leanProcess"}},
  {id:"preorder-batch",name:"Preorder Batch",category:"Product",rarity:"rare",cost:2,summary:"+$4 cash, then up to 2 Leads become $10 each and $2 recurring.",description:"Every Lead spent also creates daily recurring revenue. After Marketing, gain another $5 cash.",flavor:"Build Leads with Marketing first. It also works without Leads because it always grants $4 cash.",effect:{cash:4,spendLeads:{max:2,cashEach:10,recurringEach:2}},pairBonus:{afterCategory:"Marketing",effect:{cash:5}}},
  {id:"subscription-box",name:"Subscription Box",category:"Product",rarity:"epic",cost:2,summary:"+$4 cash, then up to 2 Loyalty become $4 recurring each.",description:"Turn repeat customers into income that pays every day. After Community, gain another $3 recurring revenue.",flavor:"Customer Club creates Loyalty. Community followed by Product can also turn 1 Loyalty into $2 recurring revenue.",effect:{cash:4,spendLoyalty:{max:2,recurringEach:4}},pairBonus:{afterCategory:"Community",effect:{recurring:3}}},
  {id:"bundle-builder",name:"Bundle Builder",category:"Product",rarity:"rare",cost:2,summary:"+$5 cash, plus a bonus based on the card before it.",description:"After Marketing, spend 1 Lead for $12 sales. If you have no Lead, gain $5 sales. After Operations, spend 1 Work Order to discount your next card by 1 energy. Without a Work Order, gain $5 cash.",flavor:"Its basic cash reward always works. Marketing improves sales, while Operations prepares your next move.",effect:{cash:5,special:"bundleBuilder"}},
  {id:"limited-drop",name:"Limited Drop",category:"Product",rarity:"epic",cost:3,summary:"+$4 sales, then turn all Leads into $9 sales each.",description:"Spend every Lead you have, up to the 6-Lead resource limit. Spending at least 2 Leads also creates 1 Loyalty. Fourth slot: gain another $4 sales per Lead.",flavor:"Build Leads first with Marketing. Save it for the final slot when possible.",effect:{nextRevenue:4,special:"limitedDrop"}},
  {id:"aftercare-kit",name:"Aftercare Kit",category:"Product",rarity:"common",cost:1,summary:"Your next 2 cash-generating cards add $3 recurring each.",description:"The next two card effects that generate cash or extra sales also add $3 daily recurring revenue.",flavor:"Play it before Coupon Drop, Preorder Batch, or another card that generates cash or sales.",effect:{special:"aftercareKit"}},
  {id:"supplier-credit",name:"Supplier Credit",category:"Finance",rarity:"common",cost:1,summary:"+$4 cash and $2 lower operating costs today.",description:"If played in the first slot, gain another $3 cash. Its cost savings apply to today's expenses.",flavor:"A reliable early Finance card. Finance followed by Operations also creates a Work Order and $2 more savings.",effect:{cash:4,discount:2},positionBonus:{slot:0,effect:{cash:3}}},
  {id:"reserve-account",name:"Reserve Account",category:"Finance",rarity:"rare",cost:2,summary:"Set aside $10. Get it back with a 20% bonus.",description:"Every later Operations card adds $4 to this reserve. At day close, the full reserve returns with a 20% bonus. Fourth slot: add $10 more.",flavor:"Use before Operations. It still returns $12 at day close even without another card.",effect:{special:"reserveAccount"},positionBonus:{slot:3,effect:{reserve:10}}},
  {id:"dynamic-pricing",name:"Dynamic Pricing",category:"Finance",rarity:"epic",cost:2,summary:"+$4 cash and +$5 sales per Lead spent by your next Product.",description:"Your next Product card gains $5 sales for every Lead it spends. After Marketing, create 1 extra Lead.",flavor:"Market Teaser or Referral Codes can prepare the Leads. The card still gives $4 cash without a follow-up.",effect:{cash:4,special:"dynamicPricing"},pairBonus:{afterCategory:"Marketing",effect:{leads:1}}},
  {id:"invoice-factoring",name:"Invoice Factoring",category:"Finance",rarity:"epic",cost:2,summary:"Turn recurring income into 3x cash. Keep half the recurring income.",description:"Gain immediate cash equal to three times your current daily recurring revenue. You keep half of that recurring income for the rest of the run. If you have none, gain $8 cash instead.",flavor:"Best after building recurring revenue with Preorder Batch, Subscription Box, or passives. Playing it alone adds $10 cash.",effect:{special:"invoiceFactoring"},soloBonus:{cash:10}},
  {id:"profit-share",name:"Profit Share",category:"Finance",rarity:"legendary",cost:2,summary:"+$4 cash. If 2 different categories follow, earn 25% of their cash and sales.",description:"Tracks the cash and extra sales generated by later cards. If at least 2 different categories resolve after this card, collect 25% of their combined amount at day close. First slot: add $12 to the payout.",flavor:"Place first, then play two or more cards from different categories. Its requirement now fits a normal four-slot sequence.",effect:{cash:4,special:"profitShare"},positionBonus:{slot:0,effect:{profitShareBonus:12}}},
  {id:"customer-club",name:"Customer Club",category:"Community",rarity:"common",cost:1,summary:"Create 2 Loyalty. Unplayed: gain $3 recurring.",description:"Loyalty represents repeat customers. Spend it on Subscription Box or convert it into Leads with Referral Codes.",flavor:"Play it to build Loyalty, or leave it in your hand for daily recurring revenue.",effect:{loyalty:2},unplayedBonus:{recurring:3}},
  {id:"review-wall",name:"Review Wall",category:"Community",rarity:"rare",cost:1,summary:"+1 Protection. Your next Marketing or Product gets a bonus.",description:"Your next Marketing card creates 1 extra Lead. Your next Product card creates 1 Loyalty and $5 sales.",flavor:"Protection blocks rival pressure. Play before Marketing for demand or Product for customer loyalty.",effect:{shield:1,special:"reviewWall"}},
  {id:"service-recovery",name:"Service Recovery",category:"Community",rarity:"rare",cost:2,summary:"+2 Protection. Unplayed: gain 1 more.",description:"Protection blocks rival cash or Reputation pressure. Each point blocks $5 cash loss or 1 Reputation loss.",flavor:"Play it when a rival is pressuring you, or leave it in your hand to build protection.",effect:{shield:2},unplayedBonus:{shield:1}},
  {id:"neighbourhood-market",name:"Neighbourhood Market",category:"Community",rarity:"epic",cost:2,summary:"+$4 cash and 1 Protection. Different later categories build Loyalty.",description:"Each different category played after this card creates 1 Loyalty. If you play 3 different categories after it, gain $20 at day close. Alone: gain 1 Reputation and $6 cash.",flavor:"Play early before a mixed sequence, or play it alone when you need Reputation.",effect:{cash:4,shield:1,special:"neighbourhoodMarket"},soloBonus:{reputation:1,cash:6}},
  {id:"referral-network",name:"Referral Network",category:"Community",rarity:"legendary",cost:2,summary:"+1 Lead. Product cards turn spent Leads into Loyalty and recurring income.",description:"Every Lead spent by a later Product card also creates 1 Loyalty. Each 2 Loyalty created this way adds $10 daily recurring revenue.",flavor:"Play before Preorder Batch or Limited Drop. It turns the same Leads into sales, repeat customers, and long-term income.",effect:{leads:1,special:"referralNetwork"}}
];

/* Category pairs are intentionally simple and visible: the second card gets the listed bonus. */
const CATEGORY_CHAINS = {
  "Community>Marketing": {label:"Word of mouth",detail:"Community then Marketing creates 1 Lead and 1 Loyalty.",effect:{loyalty:1,leads:1}},
  "Marketing>Product": {label:"Turn interest into orders",detail:"Marketing then Product spends up to 1 Lead for $8 sales.",effect:{spendLeads:{max:1,nextRevenueEach:8}}},
  "Product>Marketing": {label:"Showcase effect",detail:"Product then Marketing creates 1 Lead.",effect:{leads:1}},
  "Finance>Operations": {label:"Funded workflow",detail:"Finance then Operations creates 1 Work Order and saves $2 today.",effect:{workOrders:1,discount:2}},
  "Operations>Finance": {label:"Efficient cashflow",detail:"Operations then Finance creates $6 cash and $2 reserve.",effect:{cash:6,reserve:2}},
  "Marketing>Community": {label:"New customers stay",detail:"Marketing then Community creates 1 Loyalty.",effect:{loyalty:1}},
  "Community>Product": {label:"Built for regulars",detail:"Community then Product spends up to 1 Loyalty for $2 recurring income.",effect:{spendLoyalty:{max:1,recurringEach:2}}},
  "Product>Finance": {label:"Premium margin",detail:"Product then Finance creates $8 cash.",effect:{cash:8}},
  "Finance>Marketing": {label:"Fund the next campaign",detail:"Finance then Marketing creates 1 Lead.",effect:{leads:1}},
  "Operations>Product": {label:"Ready for production",detail:"Operations then Product creates 1 Stock.",effect:{stock:1}}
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
