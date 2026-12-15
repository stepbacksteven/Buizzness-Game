const screen = document.getElementById("screen");
const $ = (id) => document.getElementById(id);
const state = {
  phase:"menu", week:1, day:1, classId:null, classDef:null,
  stats:null, overhead:0, cash:0, deck:[], drawPile:[], discardPile:[], hand:[],
  energy:5, playCounts:{}, categoryPlays:{}, starterCards:[], passives:[], weekPassive:null,
  resources:{leads:0,loyalty:0,workOrders:0,stock:0,reserve:0}, resourcesOpen:true, flags:{}, dayPlayedCards:[], lastTokenGain:null, stockCarry:0,
  playfield:[null,null,null,null], dailyOffer:[], selectedCardId:null, processing:false, resolveIndex:-1, resolvedCount:0,
  extraDrawCount:0, drawSwapPending:false, deckViewerOpen:false, tutorialActive:false, tutorialStep:0,
  lastPlayedCardCategory:null, wheelNoise:[], wheelRevealing:false,
  wheelSpinning:false, bosses:[], boss:null, rival:null, activeModifiers:[],
  defeatedModifiers:[], event:null, dayResults:[], weekResults:[],
  weekRevenue:0, weekExpenses:0, weekCardCash:0, weekStartCash:0,
  recurring:0, discount:0, shield:0, nextRevenue:0, dayCashBefore:0,
  dayCardCash:0, energyTaxUsed:false, statPressureUsed:false,
  lastRivalMove:"Waiting for the day to begin", lastDay:null,
  weekWon:false, playerValue:0, rivalValue:0, weekPassive:null,
  endless:false, isFinalBoss:false, gameOverReason:""
};
let wheelTimer = null;
let lastRenderedPhase = null;
let phaseEntryClass = "phase-enter";
// Presentation-only queues. They never affect the game's draw or discard rules.
let pendingVisualDeals = [];
let lastVisualDiscardCount = 0;
let selectedClassId = CLASSES[0].id;
let resolutionCameraTarget = null;
let resolutionCameraResetTimer = null;
let cardDragSession = null;
let suppressCardClickTarget = null;

const money = (value) => "$" + Math.round(value).toLocaleString("en-CA");
const signedMoney = (value) => (value >= 0 ? "+" : "-") + money(Math.abs(value));
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const pick = (items) => items[Math.floor(Math.random() * items.length)];
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
const statNames = { reputation:"Reputation", quality:"Quality", reach:"Reach", efficiency:"Efficiency", capacity:"Capacity" };
const statKeys = ["reputation","quality","reach","efficiency","capacity"];
const categorySymbols = { Marketing:"↗", Operations:"◎", Product:"✦", Finance:"$", Community:"♡" };
const PASSIVES = [
 {id:"steady-hours",name:"Steady Opening",rarity:"common",description:"Start every day with 1 extra energy."},
 {id:"regulars",name:"Returning Customers",rarity:"common",description:"Gain $4 daily recurring revenue."},
 {id:"rent-saver",name:"Negotiated Rent",rarity:"common",description:"Reduce daily operating costs by $4."},
 {id:"local-buzz",name:"Local Buzz",rarity:"common",description:"Gain 1 Reach at the start of each new week."},
 {id:"quality-seal",name:"Quality Seal",rarity:"rare",description:"Your first Product card each day grants 1 Quality and $5 sales."},
 {id:"community-grant",name:"Community Grant",rarity:"rare",description:"Your first Community card each day grants 1 Reputation and 1 Protection."},
 {id:"finance-rebate",name:"Finance Rebate",rarity:"rare",description:"Your first Finance card each day gives $10 cash."},
 {id:"operations-rhythm",name:"Operations Rhythm",rarity:"rare",description:"Your first Operations card each day costs 1 less energy and saves $3."},
 {id:"market-momentum",name:"Market Momentum",rarity:"epic",description:"Every Marketing card adds $6 to today's sales."},
 {id:"deep-reserves",name:"Deep Reserves",rarity:"epic",description:"Gain $40 at the start of every new week."},
 {id:"combo-engine",name:"Combo Engine",rarity:"epic",description:"Category combinations also trigger a second time at half strength."},
 {id:"prime-location",name:"Prime Location",rarity:"epic",description:"Increase daily base revenue by 10%."},
 {id:"first-mover",name:"First Mover",rarity:"legendary",description:"Your first card each day costs 1 less energy and adds $6 sales."},
 {id:"category-market",name:"Category Market",rarity:"legendary",description:"Earn $10 per distinct category played. Playing all 5 adds another $10."}
];
const RARITY_WEIGHT={common:54,rare:28,epic:14,legendary:4};
function weightedCard(cards){
 const total=cards.reduce((sum,c)=>sum+(RARITY_WEIGHT[c.rarity]||1),0);let roll=Math.random()*total;
 for(const card of cards){roll-=RARITY_WEIGHT[card.rarity]||1;if(roll<=0)return card;}
 return cards[cards.length-1];
}
function rarityLabel(value){return value?value.charAt(0).toUpperCase()+value.slice(1):"Common";}
function cardRarityClass(card){return "card-rarity-"+(card&&card.rarity||"common");}
function rarityMarkup(card){return '<span class="rarity-tag rarity-'+(card.rarity||"common")+'">'+rarityLabel(card.rarity)+'</span>';}
function passiveMarkup(passive){return '<span class="rarity-tag rarity-'+passive.rarity+'">'+rarityLabel(passive.rarity)+'</span>';}
const wait = (ms) => new Promise(resolve => setTimeout(resolve,ms));
const displayStat = (value) => Math.round(Number(value)||0);
const categorySequence = (first,second) => CATEGORY_CHAINS[first+">"+second] || null;
function cardImpactText(card){return card.summary||card.description||"A flexible business move";}
function cardFlavor(card){return card.flavor||"";}
function cardComboHints(category) {
  return Object.entries(CATEGORY_CHAINS).filter(([key])=>key.endsWith(">"+category)).map(([key,chain])=>{
    const previous=key.split(">")[0];
    return "After "+previous+": "+chain.label+" ("+cardImpactText({effect:chain.effect})+")";
  });
}
function plannedEnergyCost(ids){
 let energy=state.energy,workOrders=state.resources.workOrders||0,queuedDiscount=state.flags.workOrderDiscount||0,first=true,operationsUsed=false,taxUsed=state.energyTaxUsed,previous=state.lastPlayedCardCategory;
 const tax=Math.ceil(getPressure().energyTax);
 for(let i=0;i<ids.length;i++){
  const card=getCard(ids[i]);if(!card)continue;let cost=card.cost;
  if(card.category==="Product"&&workOrders>0&&cost>1){cost--;workOrders--;}
  if(queuedDiscount>0){cost=Math.max(1,cost-1);queuedDiscount--;}
  if(card.category==="Operations"&&state.passives.includes("operations-rhythm")&&!operationsUsed)cost--;
  if(first&&state.passives.includes("first-mover"))cost--;
  if(!taxUsed&&tax>0){cost+=tax;taxUsed=true;}
  cost=Math.max(0,cost);if(energy<cost)return false;energy-=cost;
  if(card.category==="Operations")operationsUsed=true;
  if(card.effect.workOrders)workOrders=Math.min(2,workOrders+card.effect.workOrders);
  if(card.positionBonus&&card.positionBonus.slot===i&&card.positionBonus.effect.workOrders)workOrders=Math.min(2,workOrders+card.positionBonus.effect.workOrders);
  if(card.id==="bundle-builder"&&previous==="Operations"&&workOrders>0){workOrders--;queuedDiscount++;}
  previous=card.category;first=false;
 }
 return true;
}
function projectedEnergyRemaining(ids){
 let energy=state.energy,workOrders=state.resources.workOrders||0,queuedDiscount=state.flags.workOrderDiscount||0,first=true,operationsUsed=false,taxUsed=state.energyTaxUsed,previous=state.lastPlayedCardCategory;
 const tax=Math.ceil(getPressure().energyTax);
 for(let i=0;i<ids.length;i++){
  const card=getCard(ids[i]);if(!card)continue;let cost=card.cost;
  if(card.category==="Product"&&workOrders>0&&cost>1){cost--;workOrders--;}
  if(queuedDiscount>0){cost=Math.max(1,cost-1);queuedDiscount--;}
  if(card.category==="Operations"&&state.passives.includes("operations-rhythm")&&!operationsUsed)cost--;
  if(first&&state.passives.includes("first-mover"))cost--;
  if(!taxUsed&&tax>0){cost+=tax;taxUsed=true;}
  energy-=Math.max(0,cost);
  if(card.category==="Operations")operationsUsed=true;
  if(card.effect.workOrders)workOrders=Math.min(2,workOrders+card.effect.workOrders);
  if(card.positionBonus&&card.positionBonus.slot===i&&card.positionBonus.effect.workOrders)workOrders=Math.min(2,workOrders+card.positionBonus.effect.workOrders);
  if(card.id==="bundle-builder"&&previous==="Operations"&&workOrders>0){workOrders--;queuedDiscount++;}
  previous=card.category;first=false;
 }
 return Math.max(0,energy);
}
function plannedCashCost(ids){
 let cash=state.cash,credit=!!(state.flags&&state.flags.supplierCredit);
 for(const id of ids){const card=getCard(id);if(!card)continue;let cost=card.effect.cashCost||0;if(cost>0&&credit){cost=0;credit=false;}cash-=cost;if(cash<0)return false;cash+=card.effect.cash||0;}
 return true;
}
function companyValue(stats,cash,recurring) {
  return Math.round(cash + stats.reputation*9 + stats.quality*7 + stats.reach*6 + stats.efficiency*5 + stats.capacity*8 + recurring*4);
}
function addStat(key,amount) {
  if (!state.stats || !statKeys.includes(key)) return;
  let value = amount;
  const pressure = getPressure();
  if (value > 0 && !state.statPressureUsed && pressure.statPenalty > 0) {
    value = Math.max(0,value-pressure.statPenalty);
    state.statPressureUsed = true;
  }
  state.stats[key] = clamp(state.stats[key] + value,0,99);
}
function getPressure() {
  const result = { revenueMultiplier:1, nextRevenueMultiplier:1, expenseAdd:0, cashDrain:0, reputationDrain:0, energyTax:0, reachTax:0, qualityTax:0, capacityTax:0, reputationGainCut:0, recurringCut:0, statPenalty:0 };
  state.activeModifiers.forEach(item => {
    const mod = item.modifier || item;
    const scale = item.scale !== undefined ? item.scale : (state.isFinalBoss ? 0.38 : 1 + Math.max(0,state.week-1)*0.035);
    if (mod.kind === "revenueCut") result.revenueMultiplier *= 1 - mod.value*scale;
    if (mod.kind === "nextRevenueCut") result.nextRevenueMultiplier *= 1 - mod.value*scale;
    if (mod.kind === "expenseAdd") result.expenseAdd += mod.value*scale;
    if (mod.kind === "cashDrain") result.cashDrain += mod.value*scale;
    if (mod.kind === "reputationDrain") result.reputationDrain += mod.value*scale;
    if (mod.kind === "energyTax") result.energyTax += mod.value*scale;
    if (mod.kind === "reachTax") result.reachTax += mod.value*scale;
    if (mod.kind === "qualityCut") result.qualityTax += mod.value*scale;
    if (mod.kind === "capacityTax") result.capacityTax += mod.value*scale;
    if (mod.kind === "reputationCut") result.reputationGainCut += mod.value*scale;
    if (mod.kind === "recurringCut") result.recurringCut += mod.value*scale;
    if (mod.kind === "statPressure") result.statPenalty += mod.value*scale;
  });
  result.revenueMultiplier = Math.max(0.35,result.revenueMultiplier);
  result.nextRevenueMultiplier = Math.max(0.35,result.nextRevenueMultiplier);
  result.reputationGainCut = clamp(result.reputationGainCut,0,0.75);
  result.recurringCut = clamp(result.recurringCut,0,0.8);
  return result;
}
function statMarkup(label,value,max=20) {
  return '<div class="stat-line"><span>'+escapeHtml(label)+'</span><div class="stat-track"><div class="stat-fill" style="width:'+clamp(value/max*100,0,100)+'%"></div></div><strong>'+value+'</strong></div>';
}
function renderMenu() {
 screen.innerHTML=`
 <div class="menu-screen ${phaseEntryClass}">
  <div class="menu-parallax-root menu-world" aria-hidden="true">
   <div class="menu-world-sky"></div><div class="menu-world-light"></div><div class="menu-world-clouds menu-depth-far"></div>
   <div class="menu-world-district menu-depth-mid">
    <div class="world-tower tower-one"><i></i></div><div class="world-tower tower-two"><i></i></div><div class="world-tower tower-three"><i></i></div><div class="world-tower tower-four"><i></i></div>
    <div class="world-street-lamps"><i></i><i></i><i></i></div>
   </div>
   <div class="menu-world-workshop menu-depth-near"><div class="world-shop-roof"></div><div class="world-shop-sign">GOOD COMPANY</div><div class="world-shop-window"></div><div class="world-shop-door"></div><div class="world-shop-awning"></div><div class="world-shop-step"></div></div>
   <div class="menu-world-foreground"><div class="world-foreground-crate crate-left"></div><div class="world-foreground-crate crate-right"></div><div class="world-ground-lights"></div></div>
   <div class="world-beams"></div><div class="world-dust"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
   <div class="menu-world-road"><div class="world-road-markings"></div>
    <div class="world-car world-car-one"><i class="car-window"></i><b class="car-wheel wheel-front"></b><b class="car-wheel wheel-back"></b><em class="car-headlight"></em></div>
    <div class="world-car world-car-two"><i class="car-window"></i><b class="car-wheel wheel-front"></b><b class="car-wheel wheel-back"></b><em class="car-headlight"></em></div>
   </div>
  </div>
  <div class="menu-screen-vignette" aria-hidden="true"></div>
  <div class="menu-title-zone"><div class="menu-logo-mark"><i></i><i></i><i></i></div><span class="menu-overline">A BUSINESS ROGUELIKE</span><h1>GOOD<br>COMPANY<span>.</span></h1><p>A little business. A lot of ambition.<br>Every run starts fresh.</p></div>
  <nav class="menu-stack" aria-label="Main menu">
   <button class="game-menu-item primary" data-action="start"><span class="menu-item-arrow">›</span><span>New Run</span><small>BUILD FROM ZERO</small></button>
   <button class="game-menu-item" type="button" disabled aria-disabled="true" title="There is no saved-run system in this build."><span class="menu-item-arrow">›</span><span>Continue</span><small>NO SAVED RUN</small></button>
   <button class="game-menu-item" type="button" disabled aria-disabled="true" title="The compendium is not available yet."><span class="menu-item-arrow">›</span><span>Compendium</span><small>UNAVAILABLE</small></button>
   <button class="game-menu-item" type="button" disabled aria-disabled="true" title="Settings are not available yet."><span class="menu-item-arrow">›</span><span>Settings</span><small>UNAVAILABLE</small></button>
  </nav>
  <div class="menu-corner-meta"><span>GOOD COMPANY</span><i></i><span>BUILD 01</span></div><div class="menu-corner-note"><span class="corner-status-dot"></span>A FRESH MARKET AWAITS</div>
  <div class="menu-screen-grain" aria-hidden="true"></div>
 </div>`;
}
function renderClassSelect() {
 const selected=CLASSES.find(c=>c.id===selectedClassId)||CLASSES[0],index=CLASSES.indexOf(selected);
 const initials=c=>c.name.split(/\s+/).map(part=>part[0]).slice(0,2).join("").toUpperCase();
 const roster=CLASSES.map(c=>{const active=c.id===selected.id;return `<button type="button" class="class-portrait-tile ${active?"selected":""}" data-action="select-class" data-class="${c.id}" aria-pressed="${active}" title="${escapeHtml(c.name)}"><span class="class-tile-portrait" data-archetype="${c.id}"><i></i><b>${initials(c)}</b></span><span class="class-tile-name">${escapeHtml(c.name)}</span><span class="class-tile-role">${escapeHtml(c.subtitle)}</span></button>`;}).join("");
 const statRows=[["Reputation",selected.stats.reputation],["Quality",selected.stats.quality],["Reach",selected.stats.reach],["Efficiency",selected.stats.efficiency],["Capacity",selected.stats.capacity]].map(([label,value])=>statMarkup(label,value,20)).join("");
 const kit=selected.starterPool.slice(0,3).map(id=>{const card=getCard(id);if(!card)return "";const cat=CATEGORIES[card.category];return `<span class="class-kit-chip"><i class="${cat.tone}">${categorySymbols[card.category]}</i><span><b>${escapeHtml(card.name)}</b><small>${escapeHtml(card.category)}</small></span></span>`;}).join("");
 screen.innerHTML=`
 <div class="class-select-screen ${phaseEntryClass}" data-archetype="${selected.id}">
  <div class="class-parallax-root class-world" aria-hidden="true" data-archetype="${selected.id}">
   <div class="class-world-sky"></div><div class="class-world-glow"></div><div class="class-world-horizon"></div><div class="class-world-buildings"><i></i><i></i><i></i><i></i><i></i></div><div class="class-world-feature"><i></i><b></b><span></span></div><div class="class-world-ground"></div><div class="class-world-atmosphere"></div>
  </div><div class="class-screen-vignette" aria-hidden="true"></div>
  <section class="class-info-panel" aria-live="polite">
   <div class="class-panel-kicker"><span>STARTING ARCHETYPE</span><b>0${index+1} / 03</b></div>
   <div class="class-title-lockup"><span class="class-title-mark">${initials(selected)}</span><div><h1>${escapeHtml(selected.name)}</h1><p>${escapeHtml(selected.subtitle)}</p></div></div>
   <p class="class-flavour">${escapeHtml(selected.description)}</p>
   <div class="class-edge-block"><span>STARTING EDGE</span><strong>${escapeHtml(selected.strengths)}</strong><small>${escapeHtml(selected.classDetail)}</small></div>
   <div class="class-starting-resources"><div><small>STARTING CAPITAL</small><strong>$0</strong></div><div><small>DAILY ENERGY</small><strong>5</strong></div><div><small>DAILY OVERHEAD</small><strong>${money(selected.overhead)}</strong></div></div>
   <div class="class-stat-block"><div class="class-data-heading"><span>STARTING PROFILE</span><small>BASE STATS</small></div><div class="class-stat-grid">${statRows}</div></div>
   <div class="class-loadout-block"><div class="class-data-heading"><span>OPENING CARD POOL</span><small>${selected.starterPool.length} AVAILABLE</small></div><div class="class-kit-row">${kit}</div></div>
  </section>
  <div class="class-roster-dock"><div class="class-roster-label"><span>CHOOSE YOUR APPROACH</span><i></i><small>SELECT AN ARCHETYPE</small></div><div class="class-portrait-roster">${roster}</div></div>
  <button class="class-back-button" data-action="back"><span>‹</span> Back</button>
  <button class="class-embark-button" data-action="begin-wheel"><span>EMBARK</span><small>CHOOSE YOUR STARTER DRAW</small><b>↗</b></button>
  <div class="class-bottom-caption">YOUR FIRST DAY STARTS AT ZERO</div>
 </div>`;
}
function renderWheel() {
 const c=CLASSES.find(x=>x.id===selectedClassId),results=state.starterCards||[],spinning=state.wheelSpinning;
 const reels=Array.from({length:3},(_,i)=>{
  const id=results[i];
  const noise=(state.wheelNoise[i]||c.starterPool.slice(i,i+7)).map(cardId=>{
   const card=getCard(cardId);if(!card)return "";
   return '<div class="wheel-symbol"><span>'+categorySymbols[card.category]+'</span><strong>'+escapeHtml(card.name)+'</strong><small>'+escapeHtml(card.category)+'</small></div>';
  }).join("");
  if(id&&!spinning){
   const card=getCard(id);
   return '<div class="starter-reel-window"><div class="starter-reel-result '+cardRarityClass(card)+' '+(state.wheelRevealing?'slot-reveal':'')+'">'+
    '<div class="starter-reel-art art-'+card.category.toLowerCase()+'">'+categorySymbols[card.category]+'</div>'+
    '<span class="starter-reel-category">'+escapeHtml(card.category)+'</span><strong>'+escapeHtml(card.name)+'</strong>'+
    '<p>'+escapeHtml(cardImpactText(card))+'</p><small>'+escapeHtml(rarityLabel(card.rarity))+'</small></div></div>';
  }
  return '<div class="starter-reel-window"><div class="starter-reel-track '+(spinning?'spinning':'')+'"><div class="starter-reel-roll">'+(noise+noise+noise)+'</div></div><span class="reel-center-line"></span></div>';
 }).join("");
 const ready=results.length===3&&!spinning;
 screen.innerHTML=`
 <div class="wheel-screen ${phaseEntryClass}">
  <div class="wheel-backdrop" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="wheel-header"><span class="wheel-kicker">OPENING MARKET DRAFT</span><span class="wheel-class-name">${escapeHtml(c.name)}</span></div>
  <div class="wheel-title"><h1>Build your opening hand.</h1><p>Three cards will be drawn from your chosen business's starter pool.</p></div>
  <section class="starter-machine" aria-label="Starter card draw">
   <div class="starter-machine-top"><span>GOOD COMPANY</span><i></i><span>STARTER DRAW / 03</span></div>
   <div class="starter-reels">${reels}</div>
   <div class="starter-machine-base"><span>CLASS STARTER POOL</span><span>THREE PICKS</span></div>
   <div class="starter-machine-controls">
    ${ready?'<button class="starter-machine-button" data-action="take-starters" '+(state.wheelRevealing?'disabled':'')+'>Keep these cards <b>↗</b></button>':'<button class="starter-machine-button" data-action="'+(spinning?'stop-wheel':'spin-wheel')+'">'+(spinning?'Lock in selection':'Spin the reels')+' <b>↗</b></button>'}
   </div>
  </section>
  <div class="wheel-status-line"><span class="wheel-status-dot"></span>${ready?(state.wheelRevealing?"YOUR PICKS ARE BEING REVEALED":"YOUR OPENING CARDS ARE READY"):(spinning?"SELECTING FROM YOUR STARTER POOL":"READY WHEN YOU ARE")}</div>
  <button class="wheel-back-button" data-action="wheel-back">‹ Back to archetypes</button>
 </div>`;
}
function renderCardFace(card, statusLabel) {
  const category = CATEGORIES[card.category];
  const categoryClass = card.category.toLowerCase();
  const rarity = card.rarity || "common";
  const detail = cardImpactText(card) + " " + (card.description || "");
  const fullTitle = card.name + ". Cost: " + card.cost + " energy. " + detail;
  return `<div class="card-top">
      <span class="card-cost" aria-label="${card.cost} energy" title="${card.cost} energy">${card.cost}</span>
      <span class="category-tag ${category.tone}">${escapeHtml(card.category)}</span>
    </div>
    <div class="card-art art-${categoryClass}" data-card-art="${card.id}" aria-hidden="true">
      <span>${categorySymbols[card.category]}</span><small>${escapeHtml(card.category.toUpperCase())}</small><i class="art-stamp"></i>
    </div>
    <div class="card-title-banner"><h4>${escapeHtml(card.name)}</h4></div>
    <div class="card-type-strip"><span>${escapeHtml(card.category)}</span><span class="card-rarity-label" data-rarity="${rarity}">${rarityLabel(rarity)}</span></div>
    <div class="card-effect-box" title="${escapeHtml(fullTitle)}">
      <span class="effect-caption">EFFECT</span>
      <p class="card-impact">${escapeHtml(cardImpactText(card))}</p>
      <p class="card-description">${escapeHtml(card.description || "")}</p>
    </div>
    <div class="card-bottom"><span class="card-play-hint">${escapeHtml(statusLabel || "READY")}</span><span class="card-rarity-pips" data-rarity="${rarity}" aria-hidden="true"><i></i><i></i><i></i></span></div>`;
}
function renderStaticCard(id,statusLabel) {
  const card = getCard(id);
  if (!card) return "";
  return '<article class="business-card card-visual starter-preview-card '+cardRarityClass(card)+'" title="'+escapeHtml(card.name+". "+cardImpactText(card)+" "+(card.description||""))+'">'+renderCardFace(card,statusLabel||"STARTER CARD")+'</article>';
}
function startRun() {
  const c = CLASSES.find(x=>x.id===selectedClassId);
  state.classId = c.id;
  state.classDef = c;
  state.stats = Object.assign({},c.stats);
  state.overhead = c.overhead;
  state.cash = 0;
  state.tutorialActive = true;
  state.tutorialStep = 0;
  state.deck = state.starterCards.slice();
  state.passives = [];
  state.weekPassive = null;
  state.playCounts = {};
  state.categoryPlays = {};
  state.recurring = 0;
  state.discount = 0;
  state.shield = 0;
  state.resources = {leads:0,loyalty:0,workOrders:0,stock:0,reserve:0};
  state.resourcesOpen = true;
  state.stockCarry = 0;
  state.flags = {};
  state.dayPlayedCards = [];
  state.lastTokenGain = null;
  state.drawSwapPending = false;
  state.deckViewerOpen = false;
  state.defeatedModifiers = [];
  const randomizedRivals = shuffle(BUSINESSES);
  state.bosses = randomizedRivals.slice(0,10);
  state.endless = false;
  state.isFinalBoss = false;
  state.week = 1;
  setupWeek(state.bosses[0]);
}
function setupWeek(bossDef) {
  state.isFinalBoss = false;
  state.boss = bossDef;
  state.weekStartCash = state.cash;
  if(state.week>1&&state.passives.includes("deep-reserves"))state.cash+=40;
  if(state.week>1&&state.passives.includes("local-buzz"))state.stats.reach=clamp(state.stats.reach+1,0,99);
  const stage = Math.max(0,state.week-1);
  const scale = state.endless ? Math.min(1.85,1+stage*0.045) : (1+stage*0.032);
  const stats = {};
  statKeys.forEach(k=>stats[k]=Math.round(bossDef.stats[k]*scale + stage*(k==="reputation"?0.25:0.15)));
  state.rival = { name:bossDef.name, cash:state.cash, stats:stats, overhead:bossDef.overhead*scale, recurring:0, discount:0, value:0 };
  state.activeModifiers = [{modifier:bossDef.modifier,scale:1+stage*0.035}];
  if (state.endless && state.defeatedModifiers.length) {
    const old = pick(state.defeatedModifiers);
    state.activeModifiers.push({modifier:old,scale:0.24+Math.min(0.2,stage*0.006)});
  }
  resetWeekStats();
  beginDay();
}
function setupFinalBoss() {
  state.isFinalBoss = true;
  state.week = 11;
  state.boss = FINAL_BOSS;
  state.weekStartCash = state.cash;
  state.rival = { name:FINAL_BOSS.name, cash:state.cash, stats:Object.assign({},FINAL_BOSS.stats), overhead:FINAL_BOSS.overhead, recurring:0, discount:0, value:0 };
  state.activeModifiers = state.defeatedModifiers.map(mod=>({modifier:mod,scale:0.38}));
  resetWeekStats();
  beginDay();
}
function resetWeekStats(){
 state.day=1;state.event=null;state.dayResults=[];state.weekResults=[];state.weekRevenue=0;state.weekExpenses=0;state.weekCardCash=0;
 state.discount=0;state.shield=0;state.lastRivalMove="Waiting for the day to begin";
 state.playfield=[null,null,null,null];state.dailyOffer=[];state.selectedCardId=null;state.processing=false;state.resolveIndex=-1;state.resolvedCount=0;state.lastPlayedCardCategory=null;
 state.phase="game";
}
function resetDailyCardFlags(){
 state.resources={leads:0,loyalty:0,workOrders:0,stock:state.stockCarry||0,reserve:0};state.stockCarry=0;
 state.flags={supplierCredit:false,supplierCreditUnused:false,dynamicPricing:false,retargetingPixel:false,couponProductBonus:0,aftercareUses:0,reviewWall:false,referralNetwork:false,referralLoyalty:0,batchScheduler:false,batchSchedulerCategories:[],crossTraining:false,leanProcess:false,leanCategories:[],profitShare:false,profitShareBase:0,profitShareCategories:[],profitShareBonus:0,neighbourhoodMarket:false,neighbourhoodCategories:[],operationsPassiveUsed:false,communityPassiveUsed:false,financePassiveUsed:false,qualityPassiveUsed:false,firstMoverBonusUsed:false,workOrderDiscount:0,limitedDropFourth:false};
 state.discount=0;
 state.dayPlayedCards=[];state.lastTokenGain=null;
}
function makeDailyCardOffer(){
 const pool=CARDS.slice(),choices=[];
 while(choices.length<2&&pool.length){const chosen=weightedCard(pool);choices.push(chosen.id);pool.splice(pool.findIndex(c=>c.id===chosen.id),1);}
 state.dailyOffer=choices;
}
function beginDay(){
 state.energy=5+(state.passives.includes("steady-hours")?1:0);
 state.playfield=[null,null,null,null];state.selectedCardId=null;state.processing=false;state.resolveIndex=-1;state.resolvedCount=0;state.lastPlayedCardCategory=null;
 state.nextRevenue=0;state.dayCardCash=0;state.categoryPlays={};state.energyTaxUsed=false;state.statPressureUsed=false;state.extraDrawCount=0;
 state.drawSwapPending=false;state.deckViewerOpen=false;state.dayCashBefore=state.cash;
 resetDailyCardFlags();state.drawPile=shuffle(state.deck.slice());state.discardPile=[];state.hand=[];state.dailyOffer=[];
 if(state.day===1){drawCards(5);state.phase="game";}
 else{makeDailyCardOffer();state.phase="dailyDraft";}
 render();
}
function completeDailyDraft(id){
 if(state.phase!=="dailyDraft")return;
 if(id)state.deck.push(id);
 state.drawPile=shuffle(state.deck.slice());state.discardPile=[];state.hand=[];drawCards(5);state.phase="game";render();
}
function drawCards(count){
 for(let i=0;i<count;i++){
  if(state.hand.length+orderedFieldCards().length>=5||!state.drawPile.length)break;
  const drawnCard=state.drawPile.pop();state.hand.push(drawnCard);pendingVisualDeals.push(drawnCard);
 }
}
function currentCardCost(card,slot){
 const pressure=getPressure();let cost=card.cost;
 if(card.category==="Product"&&state.resources.workOrders>0&&cost>1)cost--;
 if(state.flags.workOrderDiscount>0)cost=Math.max(1,cost-1);
 if(card.category==="Operations"&&state.passives.includes("operations-rhythm")&&!state.flags.operationsPassiveUsed)cost--;
 if(state.dayPlayedCards.length===0&&state.passives.includes("first-mover"))cost--;
 return Math.max(0,cost)+(!state.energyTaxUsed&&pressure.energyTax>0?Math.ceil(pressure.energyTax):0);
}
function orderedFieldCards(){return state.playfield.filter(Boolean);}
function activeCardCount(){return state.hand.length+orderedFieldCards().length;}
function availableDrawCount(){return state.drawPile.length;}
function energyAvailableForDraw(ids){return projectedEnergyRemaining(ids);}
function boardInsertionIndex(clientX,excludedFieldIndex=-1){
 const stage=screen.querySelector(".playfield-slots");
 if(!stage)return state.playfield.filter(Boolean).length;
 const cards=Array.from(stage.querySelectorAll(".field-card-visual"))
  .filter(card=>Number(card.dataset.fieldIndex)!==excludedFieldIndex)
  .sort((a,b)=>Number(a.dataset.boardOrder)-Number(b.dataset.boardOrder));
 let index=0;
 for(const card of cards){
  const bounds=card.getBoundingClientRect();
  if(clientX<bounds.left+bounds.width/2)return index;
  index++;
 }
 return clamp(index,0,4);
}
function queueCard(id,index){
 const handIndex=state.hand.indexOf(id),card=getCard(id);
 if(!card||handIndex<0||state.phase!=="game"||state.processing||state.drawSwapPending)return false;
 const sequence=state.playfield.filter(Boolean);
 if(sequence.length>=4)return false;
 const slot=typeof index==="number"?clamp(index,0,sequence.length):sequence.length;
 sequence.splice(slot,0,id);
 const next=sequence.concat(Array(4-sequence.length).fill(null));
 if(activeCardCount()>5||!plannedEnergyCost(next)||!plannedCashCost(next)){state.lastRivalMove="That sequence needs more energy or cash. Try changing the order.";render();return false;}
 state.hand.splice(handIndex,1);state.playfield=next;state.selectedCardId=null;
 if(state.tutorialActive&&state.tutorialStep===0)state.tutorialStep=1;
 else if(state.tutorialActive&&state.tutorialStep===1&&sequence.length>=2)state.tutorialStep=2;
 render();return true;
}
function returnFieldCardToHand(index,handIndex){
 if(state.processing||state.phase!=="game")return;
 const sequence=state.playfield.filter(Boolean),id=sequence[index];
 if(!id)return;
 sequence.splice(index,1);
 state.playfield=sequence.concat(Array(4-sequence.length).fill(null));
 const target=typeof handIndex==="number"?clamp(handIndex,0,state.hand.length):0;
 state.hand.splice(target,0,id);state.selectedCardId=null;render();
}
function handInsertionIndex(clientX,excludedHandIndex=-1){
 const grid=screen.querySelector(".hand-grid");
 if(!grid)return state.hand.length;
 const cards=Array.from(grid.querySelectorAll(".hand-card"))
  .filter(card=>Number(card.dataset.handIndex)!==excludedHandIndex)
  .sort((a,b)=>Number(a.dataset.handIndex)-Number(b.dataset.handIndex));
 let index=0;
 for(const card of cards){
  const bounds=card.getBoundingClientRect();
  if(clientX<bounds.left+bounds.width/2)return index;
  index++;
 }
 return clamp(index,0,state.hand.length-(excludedHandIndex>=0?1:0));
}
function reorderHandCard(from,to){
 if(state.processing||state.phase!=="game"||from<0||from>=state.hand.length)return;
 const next=state.hand.slice(),[id]=next.splice(from,1),target=clamp(to,0,next.length);
 if(target===from)return;
 next.splice(target,0,id);state.hand=next;state.selectedCardId=null;render();
}
function reorderFieldCard(from,to){
 if(state.processing||state.phase!=="game")return;
 const sequence=state.playfield.filter(Boolean);
 if(!sequence[from])return;
 const [id]=sequence.splice(from,1);
 const target=clamp(to,0,sequence.length);
 if(target===from)return;
 sequence.splice(target,0,id);
 const next=sequence.concat(Array(4-sequence.length).fill(null));
 if(!plannedEnergyCost(next)||!plannedCashCost(next))return;
 state.playfield=next;render();
}
function drawExtraCard(){
 if(state.phase!=="game"||state.processing||state.drawSwapPending||activeCardCount()!==5||!state.drawPile.length)return;
 const cost=state.extraDrawCount+1;if(energyAvailableForDraw(state.playfield)<cost)return;
 state.drawSwapPending=true;state.selectedCardId=null;render();
}
function replaceWithStockpileCard(id){
 if(!state.drawSwapPending||state.processing||activeCardCount()!==5||!state.drawPile.length)return;
 const index=state.hand.indexOf(id);if(index<0)return;const cost=state.extraDrawCount+1;
 if(energyAvailableForDraw(state.playfield)<cost)return;
 const replacement=state.drawPile.pop();pendingVisualDeals.push(replacement);state.energy-=cost;state.extraDrawCount++;
 state.discardPile.push(id);state.hand[index]=replacement;state.drawSwapPending=false;state.selectedCardId=null;render();
}
function addResource(key,amount){
 const caps={leads:6,loyalty:6,workOrders:2,stock:3};
 if(state.resources[key]===undefined)return;
 const requested=Math.max(0,Math.floor(amount||0));if(!requested)return;
 const before=state.resources[key],limit=caps[key]===undefined?Infinity:caps[key];
 const gained=Math.max(0,Math.min(requested,limit-before));
 if(!gained)return;
 state.resources[key]+=gained;state.lastTokenGain={key,amount:gained};
}
function spendResource(key,amount){
 const used=Math.min(state.resources[key]||0,Math.max(0,amount||0));state.resources[key]-=used;return used;
}
function applyProductLeadBonuses(spent){
 if(state.flags.dynamicPricing){state.nextRevenue+=Math.max(0,spent)*5;state.flags.dynamicPricing=false;}
 if(state.flags.retargetingPixel){
  state.nextRevenue+=Math.max(0,spent)*5;
  if(spent>0)addResource("leads",1);
  state.flags.retargetingPixel=false;
 }
 if(state.flags.referralNetwork&&spent>0){
  addResource("loyalty",spent);state.flags.referralLoyalty+=spent;
  while(state.flags.referralLoyalty>=2){state.recurring+=10;state.flags.referralLoyalty-=2;}
 }
}
function halfComboEffect(effect){
 if(!effect)return null;
 const copy=JSON.parse(JSON.stringify(effect));
 ["cash","reputation","quality","reach","efficiency","capacity","nextRevenue","recurring","discount","energy","shield","leads","loyalty","workOrders","stock","reserve","profitShareBonus"].forEach(key=>{
  if(typeof copy[key]==="number"&&copy[key]>0)copy[key]=Math.max(1,Math.floor(copy[key]/2));
 });
 ["spendLeads","spendLoyalty"].forEach(key=>{
  if(!copy[key])return;
  const spec=copy[key];
  if(typeof spec.max==="number")spec.max=Math.max(1,Math.ceil(spec.max/2));
  ["cashEach","nextRevenueEach","recurringEach"].forEach(amountKey=>{
   if(typeof spec[amountKey]==="number")spec[amountKey]=Math.max(1,Math.floor(spec[amountKey]/2));
  });
 });
 return copy;
}
function applyCardEffect(effect,card,slot){
 if(!effect)return;
 const cashBeforeEffect=state.cash,salesBeforeEffect=state.nextRevenue;
 const category=card&&card.category,cash=effect.cash||0,sales=effect.nextRevenue||0;
 if(cash){state.cash+=cash;state.dayCardCash+=cash;}
 if(effect.reputation)addStat("reputation",Math.round(effect.reputation*(1-getPressure().reputationGainCut)));
 if(effect.quality)addStat("quality",Math.round(effect.quality));
 if(effect.reach)addStat("reach",Math.round(effect.reach));
 if(effect.efficiency)addStat("efficiency",Math.round(effect.efficiency));
 if(effect.capacity)addStat("capacity",Math.round(effect.capacity));
 if(sales)state.nextRevenue+=sales;
 if(effect.recurring)state.recurring+=effect.recurring;
 if(effect.discount)state.discount+=effect.discount;
 if(effect.energy)state.energy=Math.min(8,state.energy+effect.energy);
 if(effect.shield)state.shield=Math.min(8,state.shield+effect.shield);
 if(effect.leads)addResource("leads",effect.leads);
 if(effect.loyalty)addResource("loyalty",effect.loyalty);
 if(effect.workOrders)addResource("workOrders",effect.workOrders);
 if(effect.stock)addResource("stock",effect.stock);
 if(effect.reserve)state.resources.reserve=Math.min(40,state.resources.reserve+effect.reserve);
 if(effect.profitShareBonus)state.flags.profitShareBonus=(state.flags.profitShareBonus||0)+effect.profitShareBonus;
 if(effect.convertLoyaltyToLeads){const n=spendResource("loyalty",effect.convertLoyaltyToLeads);addResource("leads",n);}
 if(effect.spendLeads){
  const spec=effect.spendLeads,spent=spendResource("leads",spec.max===undefined?state.resources.leads:spec.max);
  if(spec.cashEach){const value=spent*spec.cashEach;state.cash+=value;state.dayCardCash+=value;}
  if(spec.nextRevenueEach)state.nextRevenue+=spent*spec.nextRevenueEach;
  if(spec.recurringEach)state.recurring+=spent*spec.recurringEach;
  if(category==="Product")applyProductLeadBonuses(spent);
 }
 if(effect.spendLoyalty){
  const spec=effect.spendLoyalty,spent=spendResource("loyalty",spec.max===undefined?state.resources.loyalty:spec.max);
  if(spec.recurringEach)state.recurring+=spent*spec.recurringEach;
  if(spec.cashEach){const value=spent*spec.cashEach;state.cash+=value;state.dayCardCash+=value;}
 }
 if(category==="Product"&&state.resources.stock>0){spendResource("stock",1);state.nextRevenue+=7;}
 if(category==="Product"&&state.flags.couponProductBonus){state.nextRevenue+=state.flags.couponProductBonus;state.flags.couponProductBonus=0;}
 if(category==="Product"&&state.flags.reviewWall){addResource("loyalty",1);state.nextRevenue+=5;state.flags.reviewWall=false;}
 if(category==="Marketing"&&state.flags.reviewWall){addResource("leads",1);state.flags.reviewWall=false;}
 if(category==="Operations"&&state.flags.reserveAccountActive)state.resources.reserve=Math.min(40,state.resources.reserve+4);
 if(state.passives.includes("quality-seal")&&category==="Product"&&!state.flags.qualityPassiveUsed){addStat("quality",1);state.nextRevenue+=5;state.flags.qualityPassiveUsed=true;}
 if(state.passives.includes("community-grant")&&category==="Community"&&!state.flags.communityPassiveUsed){addStat("reputation",1);state.shield=Math.min(8,state.shield+1);state.flags.communityPassiveUsed=true;}
 if(state.passives.includes("finance-rebate")&&category==="Finance"&&!state.flags.financePassiveUsed){state.cash+=10;state.dayCardCash+=10;state.flags.financePassiveUsed=true;}
 if(state.passives.includes("operations-rhythm")&&category==="Operations"&&!state.flags.operationsPassiveUsed){state.discount+=3;state.flags.operationsPassiveUsed=true;}
 if(state.passives.includes("market-momentum")&&category==="Marketing")state.nextRevenue+=6;
 switch(effect.special){
  case "couponDrop":state.flags.couponProductBonus=6;break;
  case "retargetingPixel":state.flags.retargetingPixel=true;break;
  case "crossPromotion":
   if(state.lastTokenGain&&state.lastTokenGain.amount>0)addResource(state.lastTokenGain.key,Math.max(1,Math.ceil(state.lastTokenGain.amount/2)));
   else addResource("leads",1);
   break;
  case "batchScheduler":state.flags.batchScheduler=true;state.flags.batchSchedulerCategories=[];break;
  case "crossTraining":state.flags.crossTraining=true;break;
  case "leanProcess":state.flags.leanProcess=true;state.flags.leanCategories=[];break;
  case "bundleBuilder":
   if(state.lastPlayedCardCategory==="Marketing"){
    const n=spendResource("leads",1);state.nextRevenue+=n?12:5;
   }else if(state.lastPlayedCardCategory==="Operations"){
    if(state.resources.workOrders>0){spendResource("workOrders",1);state.flags.workOrderDiscount++;}
    else{state.cash+=5;state.dayCardCash+=5;}
   }
   break;
  case "limitedDrop":{
   const n=spendResource("leads",state.resources.leads);
   state.nextRevenue+=n*9;if(n>=2)addResource("loyalty",1);if(slot===3)state.nextRevenue+=n*4;
   applyProductLeadBonuses(n);
   break;
  }
  case "aftercareKit":state.flags.aftercareUses=2;break;
  case "reserveAccount":state.resources.reserve=Math.min(40,state.resources.reserve+10);state.flags.reserveAccountActive=true;break;
  case "dynamicPricing":state.flags.dynamicPricing=true;break;
  case "invoiceFactoring":{
   const value=state.recurring>0?state.recurring*3:8;
   state.cash+=value;state.dayCardCash+=value;
   if(state.recurring>0)state.recurring=Math.ceil(state.recurring/2);
   break;
  }
  case "profitShare":state.flags.profitShare=true;state.flags.profitShareBase=0;state.flags.profitShareCategories=[];break;
  case "reviewWall":state.flags.reviewWall=true;break;
  case "serviceRecovery":state.shield=Math.min(8,state.shield+2);break;
  case "neighbourhoodMarket":state.flags.neighbourhoodMarket=true;state.flags.neighbourhoodCategories=[];break;
  case "referralNetwork":state.flags.referralNetwork=true;state.flags.referralLoyalty=0;break;
 }
 if(state.flags.aftercareUses>0&&(state.cash>cashBeforeEffect||state.nextRevenue>salesBeforeEffect)){
  state.recurring+=3;state.flags.aftercareUses--;
 }
}
function resolveCard(id,slot){
 const card=getCard(id);if(!card)return;
 const profitShareWasActive=state.flags.profitShare;
 const cost=currentCardCost(card);
 const cashCost=card.effect.cashCost||0;
 if(state.energy<cost||state.cash<cashCost){state.hand.push(id);state.lastRivalMove="Could not afford "+card.name+". It was returned to your hand.";return;}
 state.energy-=cost;if(getPressure().energyTax>0)state.energyTaxUsed=true;
 if(state.flags.workOrderDiscount>0)state.flags.workOrderDiscount--;
 state.cash-=cashCost;
 const cashBeforeCardEffects=state.cash,salesBeforeCardEffects=state.nextRevenue;
 if(card.category==="Product"&&state.resources.workOrders>0&&card.cost>1)spendResource("workOrders",1);
 applyCardEffect(card.effect,card,slot);
 const previous=state.lastPlayedCardCategory;
 if(previous){
  const chain=categorySequence(previous,card.category);
  if(chain){
   applyCardEffect(chain.effect,null,slot);
   if(state.flags.crossTraining){applyCardEffect(halfComboEffect(chain.effect),null,slot);state.flags.crossTraining=false;}
   else if(state.passives.includes("combo-engine"))applyCardEffect(halfComboEffect(chain.effect),null,slot);
   state.lastRivalMove=chain.label+" chain! "+chain.detail;
  }
 }
 if(card.positionBonus&&card.positionBonus.slot===slot)applyCardEffect(card.positionBonus.effect,card,slot);
 if(card.pairBonus&&card.pairBonus.afterCategory===previous)applyCardEffect(card.pairBonus.effect,card,slot);
 if(card.soloBonus&&orderedFieldCards().length===1)applyCardEffect(card.soloBonus,card,slot);
 if(state.flags.batchScheduler&&card.id!=="batch-scheduler"){
  state.flags.batchSchedulerCategories.push(card.category);
  if(state.flags.batchSchedulerCategories.length===2){
   const pair=state.flags.batchSchedulerCategories;
   if(pair[0]!==pair[1])state.energy=Math.min(8,state.energy+1);
   else{state.cash+=10;state.dayCardCash+=10;}
   state.flags.batchScheduler=false;
  }
 }
 if(state.flags.leanProcess&&card.id!=="lean-process"&&!state.flags.leanCategories.includes(card.category)&&state.flags.leanCategories.length<3){
  state.flags.leanCategories.push(card.category);state.discount+=3;
 }
 if(state.flags.neighbourhoodMarket&&card.id!=="neighbourhood-market"&&!state.flags.neighbourhoodCategories.includes(card.category)){
  state.flags.neighbourhoodCategories.push(card.category);addResource("loyalty",1);
 }
 if(profitShareWasActive&&card.id!=="profit-share"){
  const generatedCash=Math.max(0,state.cash-cashBeforeCardEffects);
  const generatedSales=Math.max(0,state.nextRevenue-salesBeforeCardEffects);
  state.flags.profitShareBase+=generatedCash+generatedSales;
  if(!state.flags.profitShareCategories.includes(card.category))state.flags.profitShareCategories.push(card.category);
 }
 if(state.passives.includes("first-mover")&&!state.flags.firstMoverBonusUsed){state.nextRevenue+=6;state.flags.firstMoverBonusUsed=true;}
 state.lastPlayedCardCategory=card.category;
 state.dayPlayedCards.push(id);
 state.discardPile.push(id);
 const count=(state.categoryPlays[card.category]||0)+1;state.categoryPlays[card.category]=count;
 if(count%3===0)triggerCategoryBonus(card.category);
}
async function resolveQueue() {
 if(state.processing||state.phase!=="game")return;
 state.processing=true;state.phase="resolving";state.resolveIndex=-1;state.resolvedCount=0;
 resolutionCameraTarget=null;render();
 for(let i=0;i<4;i++){
  const id=state.playfield[i];
  if(!id)continue;
  state.resolveIndex=i;render();
  focusResolutionTarget('.field-card-visual[data-field-index="'+i+'"]',"card",1.3);
  await wait(760);
  const before=resolutionStatSnapshot();
  resolveCard(id,i);
  state.resolvedCount=i+1;render();
  const increasedStats=increasedResolutionStats(before);
  if(increasedStats.length){
   const focusStat=increasedStats.find(item=>item.key!=="cash")||increasedStats[0];
   prepareResolutionCounters(increasedStats);
   focusResolutionTarget('.stat-chip[data-stat="'+focusStat.key+'"]',"stat",1.34);
   await wait(390);
   await animateResolutionCounters(increasedStats,980);
   await wait(180);
  }else await wait(320);
 }
 focusResolutionTarget(null,null,1);await wait(660);
 state.playfield=[null,null,null,null];state.resolveIndex=-1;state.processing=false;
 finishCloseDay();
}
function playCard(id) { return queueCard(id); }function triggerCategoryBonus(category) {
 if(category==="Marketing"){addStat("reach",1);state.nextRevenue+=8;}
 if(category==="Operations"){addStat("efficiency",1);state.discount+=2;}
 if(category==="Product"){addStat("quality",1);state.nextRevenue+=8;}
 if(category==="Finance"){state.cash+=12;state.dayCardCash+=12;}
 if(category==="Community"){addStat("reputation",1);state.shield=Math.min(8,state.shield+1);}
 state.lastRivalMove=category+" chain bonus activated.";
}
function eventBanner() {
  if (!state.event) return "";
  return '<div class="event-banner"><div class="event-icon">'+(state.event.tone==="sunny"?"✦":"~")+'</div><div><strong>Week event: '+escapeHtml(state.event.name)+'</strong><p>'+escapeHtml(state.event.text)+' It remains active until this week ends.</p></div></div>';
}
function playerDailyEconomy() {
  const pressure = getPressure();
  const event = state.event ? state.event.player : {};
  const effectiveReach = Math.max(0,state.stats.reach-pressure.reachTax);
  const effectiveQuality = Math.max(0,state.stats.quality-pressure.qualityTax);
  const effectiveCapacity = Math.max(0,state.stats.capacity-pressure.capacityTax);
  const base = 8 + effectiveReach*2.8 + effectiveQuality*1.7 + state.stats.reputation*1.2 + effectiveCapacity*2 + state.stats.efficiency*0.7;
  const eventMult = event.revenueMult || 1;
  const recurring = state.recurring*(1-pressure.recurringCut);
  const passiveRecurring=state.passives.includes("regulars")?4:0;
  const passiveMultiplier=state.passives.includes("prime-location")?1.10:1;
  const revenue = Math.max(0,Math.round((base*passiveMultiplier*eventMult*pressure.revenueMultiplier) + state.nextRevenue*pressure.nextRevenueMultiplier + recurring + passiveRecurring));
  const eventExpense = event.expenseAdd || 0;
  const passiveDiscount=state.passives.includes("rent-saver")?4:0;
  const expenses = Math.max(3,Math.round(10 + state.overhead - state.stats.efficiency*0.75 + pressure.expenseAdd + eventExpense - state.discount - passiveDiscount));
  return { revenue:revenue, expenses:expenses };
}
function rivalDailyTurn() {
  const rival = state.rival;
  const move = pick(state.boss.moves);
  const event = state.event ? state.event.rival : {};
  const stats = rival.stats;
  const base = 6 + stats.reach*1.8 + stats.quality*1.1 + stats.reputation*0.75 + stats.capacity*1.2 + stats.efficiency*0.4;
  const eventMult = event.revenueMult || 1;
  const revenue = Math.round((base + (move.revenue||0)*0.55 + (move.growth||0)*3)*eventMult);
  const expenses = Math.max(4,Math.round(11 + rival.overhead - stats.efficiency*0.52 - (move.cost||0)*0.32));
  rival.cash += revenue-expenses;
  if (move.reputation) rival.stats.reputation = clamp(rival.stats.reputation+move.reputation,0,99);
  if (move.growth) {
    const key = pick(["quality","reach","efficiency","capacity"]);
    rival.stats[key] = clamp(rival.stats[key]+Math.ceil(move.growth/2),0,99);
  }
  rival.value = companyValue(rival.stats,rival.cash,rival.recurring);
  state.lastRivalMove = rival.name+" used "+move.name+". Revenue "+money(revenue)+", costs "+money(expenses)+".";
  return {revenue:revenue,expenses:expenses,move:move.name,profit:revenue-expenses};
}
function closeDay() {
  if(state.phase!=="game"||state.processing)return;
  if(state.tutorialActive&&state.tutorialStep!==4)return;
  if(state.tutorialActive&&state.tutorialStep===4)state.tutorialActive=false;
  if(orderedFieldCards().length){resolveQueue();return;}
  finishCloseDay();
}
function finishCloseDay(){
 for(const id of state.hand){const card=getCard(id);if(card&&card.unplayedBonus)applyCardEffect(card.unplayedBonus,card,-1);}
 if(state.resources.reserve>0){const payout=Math.round(state.resources.reserve*1.2);state.cash+=payout;state.dayCardCash+=payout;}
 state.stockCarry=state.resources.stock||0;
 if(state.flags.neighbourhoodMarket&&state.flags.neighbourhoodCategories.length>=3){state.cash+=20;state.dayCardCash+=20;}
 if(state.flags.profitShare&&state.flags.profitShareCategories.length>=2){const payout=Math.round(state.flags.profitShareBase*0.25)+(state.flags.profitShareBonus||0);state.cash+=payout;state.dayCardCash+=payout;}
 if(state.passives.includes("category-market")){
  const distinct=new Set(state.dayPlayedCards.map(id=>getCard(id).category)).size;
  const payout=distinct*10+(distinct===5?10:0);state.cash+=payout;state.dayCardCash+=payout;
 }
 const before=state.cash,economy=playerDailyEconomy();state.cash+=economy.revenue-economy.expenses;
 const pressure=getPressure();let cashDrain=pressure.cashDrain;
 if(state.shield>0&&cashDrain>0){const blocked=Math.min(state.shield,Math.ceil(cashDrain/5));state.shield-=blocked;cashDrain=Math.max(0,cashDrain-blocked*5);}
 state.cash-=Math.round(cashDrain);
 let repDrain=pressure.reputationDrain;
 if(state.shield>0&&repDrain>0){const blocked=Math.min(state.shield,repDrain);state.shield-=blocked;repDrain-=blocked;}
 state.stats.reputation=clamp(state.stats.reputation-Math.round(repDrain),0,99);
 const rivalResult=rivalDailyTurn();
 state.weekRevenue+=economy.revenue;state.weekExpenses+=economy.expenses;state.weekCardCash+=state.dayCardCash;
 const profit=state.cash-before;
 const result={day:state.day,revenue:economy.revenue,expenses:economy.expenses,profit,cash:state.cash,playerValue:companyValue(state.stats,state.cash,state.recurring),rivalRevenue:rivalResult.revenue,rivalExpenses:rivalResult.expenses,rivalCash:state.rival.cash,rivalMove:rivalResult.move};
 state.dayResults.push(result);state.lastDay=result;
 if(state.cash < -100||state.stats.reputation<=0){state.gameOverReason=state.cash < -100?"Your cash ran too low to keep operating.":"Your reputation collapsed and customers stopped coming back.";state.phase="gameOver";}
 else if(state.day>=7){state.playerValue=companyValue(state.stats,state.cash,state.recurring);state.rivalValue=companyValue(state.rival.stats,state.rival.cash,state.rival.recurring);state.weekWon=state.playerValue>=state.rivalValue;state.phase="weekResult";}
 else state.phase="dayResult";
 render();
}
function advanceDay() {
  if (state.phase!=="dayResult") return;
  state.day += 1;
  if (state.day===4) activateEvent();
  beginDay();
}
function activateEvent() {
  const event = pick(EVENTS);
  state.event = event;
  if (event.player.cash) { state.cash += event.player.cash; state.dayCardCash += event.player.cash; }
  if (event.player.reputation) {const change=event.player.reputation<0&&state.shield>0?Math.min(0,event.player.reputation+1):event.player.reputation;if(change!==event.player.reputation)state.shield--;state.stats.reputation=clamp(state.stats.reputation+change,0,99);}
  if (event.player.quality) state.stats.quality = clamp(state.stats.quality+event.player.quality,0,99);
  if (event.rival.cash) state.rival.cash += event.rival.cash;
  if (event.rival.reputation) state.rival.stats.reputation = clamp(state.rival.stats.reputation+event.rival.reputation,0,99);
  if (event.rival.quality) state.rival.stats.quality = clamp(state.rival.stats.quality+event.rival.quality,0,99);
}
function makePassiveOffer(){
  const pool=PASSIVES.filter(passive=>!state.passives.includes(passive.id));
  if(!pool.length)return weightedCard(PASSIVES);
  return weightedCard(pool);
}
function continueWeek(){
  if(state.phase!=="weekResult")return;
  if(!state.weekWon){state.phase="gameOver";state.gameOverReason="Your rival ended the week with a higher company value.";render();return;}
  if(state.isFinalBoss){state.phase="victory";render();return;}
  state.defeatedModifiers.push(state.boss.modifier);
  state.weekPassive=makePassiveOffer();
  state.phase="passiveReward";render();
}
function takePassiveReward(){
  if(state.phase!=="passiveReward"||!state.weekPassive)return;
  if(!state.passives.includes(state.weekPassive.id))state.passives.push(state.weekPassive.id);
  state.weekPassive=null;
  if(state.week===10&&!state.endless){state.phase="finalIntro";render();return;}
  state.week++;
  if(state.endless)setupWeek(pick(BUSINESSES.filter(b=>b.id!==state.boss.id)));
  else setupWeek(state.bosses[state.week-1]);
}
function startEndless(){
  state.endless=true;state.isFinalBoss=false;state.week=11;
  setupWeek(pick(BUSINESSES));
}
function currentBossModifierText() {
  if (state.isFinalBoss) return "All 10 rival modifiers are active at reduced strength.";
  return state.boss.modifier.description;
}
function renderTopline() {
  const current = state.isFinalBoss ? "FINAL" : String(state.week).padStart(2,"0");
  let dots = "";
  for (let i=1;i<=10;i++) dots += '<span class="week-dot '+(i<state.week?"done":i===state.week&&!state.isFinalBoss?"current":"")+'"></span>';
  return '<div class="game-topline"><div class="run-progress"><span class="eyebrow">'+(state.endless?"ENDLESS RUN":state.isFinalBoss?"FINAL SHOWDOWN":"WEEK "+current+" OF 10")+'</span><div class="week-dots">'+dots+'</div></div><span class="pill">DAY '+state.day+' / 7</span></div>';
}
function renderStats() {
 return '<div class="stats-row">'+
  '<div class="stat-chip" data-stat="cash"><span>Cash</span><strong data-stat-value="cash">'+money(state.cash)+'</strong></div>'+
  '<div class="stat-chip" data-stat="reputation"><span>Reputation</span><strong data-stat-value="reputation">'+displayStat(state.stats.reputation)+'</strong></div>'+
  '<div class="stat-chip" data-stat="quality"><span>Quality</span><strong data-stat-value="quality">'+displayStat(state.stats.quality)+'</strong></div>'+
  '<div class="stat-chip" data-stat="reach"><span>Reach</span><strong data-stat-value="reach">'+displayStat(state.stats.reach)+'</strong></div>'+
  '<div class="stat-chip" data-stat="efficiency"><span>Efficiency</span><strong data-stat-value="efficiency">'+displayStat(state.stats.efficiency)+'</strong></div>'+
  '<div class="stat-chip" data-stat="capacity"><span>Capacity</span><strong data-stat-value="capacity">'+displayStat(state.stats.capacity)+'</strong></div></div>';
}
function renderHandCard(id,index){
  const card=getCard(id),selected=state.selectedCardId===id,replacing=state.drawSwapPending;
  const fullTitle=card.name+". "+cardImpactText(card)+" "+(card.description||"");
  return '<button type="button" class="business-card card-visual hand-card '+cardRarityClass(card)+' '+(selected?'selected':'')+(replacing?' replace-choice':'')+'" title="'+escapeHtml(fullTitle)+'" aria-label="'+escapeHtml(fullTitle)+'" draggable="false" data-action="select-card" data-card="'+id+'" data-hand-index="'+index+'" data-drag-kind="hand">'+
    renderCardFace(card,replacing?"CHOOSE TO REPLACE":"READY TO PLAY")+'</button>';
}
function captureCardLayout(selector,idAttribute,variables){
 const layout=new Map(),seen=new Map();
 screen.querySelectorAll(selector).forEach(card=>{
  const id=card.getAttribute(idAttribute)||"",occurrence=seen.get(id)||0;
  seen.set(id,occurrence+1);
  const values={};
  variables.forEach(variable=>values[variable]=card.style.getPropertyValue(variable));
  layout.set(id+"#"+occurrence,values);
 });
 return layout;
}
function applyAnimatedCardLayout(card,previous,values){
 const keys=Object.keys(values),changed=previous&&keys.some(key=>{
  const before=parseFloat(previous[key])||0,after=parseFloat(values[key])||0;
  return Math.abs(before-after)>1;
 });
 if(changed){
  card.style.transition="none";
  keys.forEach(key=>card.style.setProperty(key,previous[key]||values[key]));
  card.getBoundingClientRect();
  requestAnimationFrame(()=>{
   if(!card.isConnected)return;
   card.style.transition="";
   requestAnimationFrame(()=>{
    if(!card.isConnected)return;
    keys.forEach(key=>card.style.setProperty(key,values[key]));
   });
  });
 }else{
  keys.forEach(key=>card.style.setProperty(key,values[key]));
 }
}
function applyHandFanLayout(previousLayout){
 const grid=screen.querySelector(".hand-grid");if(!grid)return;
 const cards=Array.from(grid.querySelectorAll(".hand-card")),count=cards.length;
 if(!count){pendingVisualDeals=[];return;}
 const available=Math.max(280,grid.clientWidth||grid.getBoundingClientRect().width||600);
 const cardWidth=count===1?Math.min(218,available*.62):Math.min(count<=3?190:174,Math.max(116,available/(count*.76)));
 const step=count<=1?0:Math.min(cardWidth*(count<=3?.72:.68),(available-cardWidth*.82)/(count-1));
 const pendingCounts=new Map();pendingVisualDeals.forEach(id=>pendingCounts.set(id,(pendingCounts.get(id)||0)+1));
 const seen=new Map();
 cards.forEach((card,index)=>{
  const offset=index-(count-1)/2,id=card.dataset.card,occurrence=seen.get(id)||0;
  seen.set(id,occurrence+1);
  const key=id+"#"+occurrence;
  const values={
   "--fan-x":(offset*step).toFixed(1)+"px",
   "--fan-y":(Math.pow(Math.abs(offset),2)*7.5).toFixed(1)+"px",
   "--fan-rotate":(offset*5.25).toFixed(1)+"deg",
   "--fan-scale":String(count===1?1.15:count<=3?1.06:1),
   "--fan-width":cardWidth.toFixed(1)+"px"
  };
  applyAnimatedCardLayout(card,previousLayout&&previousLayout.get(key),values);
  card.style.setProperty("--fan-z",String(100-Math.round(Math.abs(offset)*2)));
  const remaining=pendingCounts.get(id)||0;
  if(remaining>0){card.classList.add("card-dealing");card.style.setProperty("--deal-delay",(index*76)+"ms");pendingCounts.set(id,remaining-1);}
  else{card.classList.remove("card-dealing");card.style.removeProperty("--deal-delay");}
 });
 grid.style.setProperty("--fan-count",String(count));pendingVisualDeals=[];
}
function applyBoardFormation(previousLayout){
 const stage=screen.querySelector(".playfield-slots");
 if(!stage)return;
 const cards=Array.from(stage.querySelectorAll(".field-card-visual"));
 const count=cards.length;
 const available=Math.max(280,stage.clientWidth||stage.getBoundingClientRect().width||680);
 const cardWidth=count?Math.min(190,Math.max(104,(available-24)/(count+(count-1)*.04))):0;
 const step=count<=1?0:Math.min(cardWidth*.9,(available-cardWidth-18)/(count-1));
 const cardHeight=count?Math.min(222,Math.max(148,(stage.clientHeight||230)-22)):0;
 const seen=new Map();
 cards.forEach((card,index)=>{
  const offset=index-(count-1)/2,id=card.dataset.cardId||"",occurrence=seen.get(id)||0;
  seen.set(id,occurrence+1);
  const values={
   "--board-x":(offset*step).toFixed(1)+"px",
   "--board-y":(Math.abs(offset)*8).toFixed(1)+"px",
   "--board-rotate":(offset*2.1).toFixed(1)+"deg",
   "--board-width":cardWidth.toFixed(1)+"px",
   "--board-height":cardHeight.toFixed(1)+"px"
  };
  applyAnimatedCardLayout(card,previousLayout&&previousLayout.get(id+"#"+occurrence),values);
  card.style.setProperty("--board-z",String(10+index));
 });
 stage.querySelectorAll(".field-drop-zone").forEach(zone=>{
  const slot=Number(zone.dataset.slot)||0;
  zone.style.setProperty("--drop-position",((slot+.5)/4*100).toFixed(2)+"%");
 });
 stage.dataset.cardCount=String(count);
}
function resolutionStatSnapshot(){
 return {cash:state.cash,reputation:state.stats.reputation,quality:state.stats.quality,reach:state.stats.reach,efficiency:state.stats.efficiency,capacity:state.stats.capacity};
}
function increasedResolutionStats(before){
 const after=resolutionStatSnapshot();
 return Object.keys(before).map(key=>({key,from:before[key],to:after[key],delta:after[key]-before[key]})).filter(item=>item.delta>0);
}
function formatResolutionStat(key,value){return key==="cash"?money(value):String(displayStat(value));}
function prepareResolutionCounters(changes){
 changes.forEach(change=>{
  const node=screen.querySelector('.stat-chip[data-stat="'+change.key+'"] [data-stat-value]');
  if(!node)return;
  node.textContent=formatResolutionStat(change.key,change.from);
  node.closest(".stat-chip").classList.add("stat-counting");
 });
}
let statCounterRun=0;
function animateResolutionCounters(changes,duration=980){
 const targets=changes.map(change=>({change,node:screen.querySelector('.stat-chip[data-stat="'+change.key+'"] [data-stat-value]')})).filter(item=>item.node);
 if(!targets.length)return Promise.resolve();
 const run=++statCounterRun;
 return new Promise(resolve=>{
  const start=performance.now();
  function frame(now){
   if(run!==statCounterRun){resolve();return;}
   const progress=Math.min(1,(now-start)/duration),eased=1-Math.pow(1-progress,4);
   targets.forEach(({change,node})=>node.textContent=formatResolutionStat(change.key,change.from+(change.to-change.from)*eased));
   if(progress<1)requestAnimationFrame(frame);
   else{
    targets.forEach(({change,node})=>{node.textContent=formatResolutionStat(change.key,change.to);node.closest(".stat-chip").classList.remove("stat-counting");});
    resolve();
   }
  }
  requestAnimationFrame(frame);
 });
}
function applyResolutionCamera(animate=false){
 const main=screen.querySelector(".game-main"),layout=screen.querySelector(".game-layout");
 if(!main||!layout)return;
 const setTransform=(x,y,scale)=>{
  main.style.setProperty("--camera-x",x+"px");
  main.style.setProperty("--camera-y",y+"px");
  main.style.setProperty("--camera-scale",String(scale));
 };
 if(!resolutionCameraTarget){
  screen.classList.remove("resolution-camera-active","resolution-camera-card","resolution-camera-stat");
  layout.classList.remove("resolution-camera-card","resolution-camera-stat");
  const wasFocused=layout.classList.contains("camera-focused");
  if(animate&&wasFocused){
   layout.classList.add("camera-focused");
   main.style.transition="transform .64s cubic-bezier(.2,.76,.2,1)";
   setTransform(0,0,1);
   if(resolutionCameraResetTimer)clearTimeout(resolutionCameraResetTimer);
   resolutionCameraResetTimer=setTimeout(()=>{
    if(resolutionCameraTarget||!main.isConnected)return;
    layout.classList.remove("camera-focused","resolution-camera-card","resolution-camera-stat");
    main.style.transition="";
    resolutionCameraResetTimer=null;
   },680);
  }else{
   layout.classList.remove("camera-focused","resolution-camera-card","resolution-camera-stat");
   main.style.transition="none";setTransform(0,0,1);main.getBoundingClientRect();
   requestAnimationFrame(()=>{if(main.isConnected)main.style.transition="";});
  }
  return;
 }
 if(resolutionCameraResetTimer){clearTimeout(resolutionCameraResetTimer);resolutionCameraResetTimer=null;}
 const target=screen.querySelector(resolutionCameraTarget.selector);
 if(!target)return;
 screen.classList.add("resolution-camera-active");
 layout.classList.add("camera-focused");
 screen.classList.toggle("resolution-camera-card",resolutionCameraTarget.kind==="card");
 screen.classList.toggle("resolution-camera-stat",resolutionCameraTarget.kind==="stat");
 layout.classList.toggle("resolution-camera-card",resolutionCameraTarget.kind==="card");
 layout.classList.toggle("resolution-camera-stat",resolutionCameraTarget.kind==="stat");
 const currentX=main.style.getPropertyValue("--camera-x")||"0px";
 const currentY=main.style.getPropertyValue("--camera-y")||"0px";
 const currentScale=main.style.getPropertyValue("--camera-scale")||"1";
 main.style.transition="none";setTransform(0,0,1);main.getBoundingClientRect();
 const mainRect=main.getBoundingClientRect(),targetRect=target.getBoundingClientRect(),viewRect=screen.getBoundingClientRect();
 const scale=resolutionCameraTarget.scale||1.28;
 const mainCenterX=mainRect.left+mainRect.width/2,mainCenterY=mainRect.top+mainRect.height/2;
 const targetCenterX=targetRect.left+targetRect.width/2,targetCenterY=targetRect.top+targetRect.height/2;
 const viewCenterX=viewRect.left+viewRect.width/2,viewCenterY=viewRect.top+viewRect.height/2;
 const x=viewCenterX-(mainCenterX+(targetCenterX-mainCenterX)*scale);
 const y=viewCenterY-(mainCenterY+(targetCenterY-mainCenterY)*scale);
 if(animate){
  setTransform(parseFloat(currentX)||0,parseFloat(currentY)||0,parseFloat(currentScale)||1);
  main.getBoundingClientRect();main.style.transition="transform .64s cubic-bezier(.2,.76,.2,1)";
  requestAnimationFrame(()=>{if(main.isConnected&&resolutionCameraTarget)setTransform(x,y,scale);});
 }else{
  setTransform(x,y,scale);main.getBoundingClientRect();
  requestAnimationFrame(()=>{if(main.isConnected)main.style.transition="";});
 }
}
function focusResolutionTarget(selector,kind,scale){
 resolutionCameraTarget=selector?{selector,kind,scale}:null;
 applyResolutionCamera(true);
}
function renderDeckCard(id){
  const card=getCard(id);if(!card)return "";
  const rarity=card.rarity||"common";
  return '<div class="deck-list-card '+cardRarityClass(card)+'">'+
    '<div class="deck-list-main"><span class="deck-card-cost">'+card.cost+'</span><div class="deck-card-art art-'+card.category.toLowerCase()+'"><span>'+categorySymbols[card.category]+'</span></div>'+
    '<div class="deck-list-info"><strong>'+escapeHtml(card.name)+'</strong><small>'+escapeHtml(card.category)+' · '+escapeHtml(rarityLabel(rarity))+'</small></div></div>'+
    '<p class="deck-card-summary">'+escapeHtml(card.summary||cardImpactText(card))+'</p><div class="deck-card-description">'+escapeHtml(card.description||"")+'</div></div>';
}
function renderDeckViewer(){
  if(!state.deckViewerOpen)return "";
  const stock=state.drawPile.map(renderDeckCard).join("")||'<p class="empty-zone">No cards waiting in the stockpile.</p>';
  const discarded=state.discardPile.map(renderDeckCard).join("")||'<p class="empty-zone">No discarded cards yet.</p>';
  const hand=state.hand.map(renderDeckCard).join("")||'<p class="empty-zone">No cards in hand.</p>';
  const planned=orderedFieldCards().map(renderDeckCard).join("")||'<p class="empty-zone">No cards on the board.</p>';
  return '<div class="deck-viewer-backdrop" data-action="close-deck"><section class="deck-viewer" role="dialog" aria-modal="true" aria-label="View deck">'+
  '<div class="deck-viewer-head"><div><span class="eyebrow">YOUR CARD COLLECTION</span><h2>View Deck</h2></div><button class="modal-close" data-action="close-deck">×</button></div>'+
  '<div class="deck-viewer-summary">'+state.deck.length+' total cards · '+activeCardCount()+'/5 active</div>'+
  '<div class="deck-zone"><h3>Stockpile <span>'+state.drawPile.length+'</span></h3><div class="deck-list">'+stock+'</div></div>'+
  '<div class="deck-zone"><h3>Discarded <span>'+state.discardPile.length+'</span></h3><div class="deck-list">'+discarded+'</div></div>'+
  '<div class="deck-zone"><h3>In hand <span>'+state.hand.length+'</span></h3><div class="deck-list">'+hand+'</div></div>'+
  '<div class="deck-zone"><h3>On board <span>'+orderedFieldCards().length+'</span></h3><div class="deck-list">'+planned+'</div></div></section></div>';
}
function renderSidebar(){
 const value=companyValue(state.stats,state.cash,state.recurring);
 const passives=state.passives.map(id=>PASSIVES.find(p=>p.id===id)).filter(Boolean);
 const passiveList=passives.length?passives.map(p=>'<div class="passive-mini">'+passiveMarkup(p)+'<strong>'+escapeHtml(p.name)+'</strong><p class="passive-mini-description">'+escapeHtml(p.description)+'</p></div>').join(""):'<div class="small muted">No passive upgrades yet.</div>';
 return '<aside class="sidebar">'+
 '<div class="panel side-panel"><div class="side-title"><h3>Your company</h3><span>LIVE VALUE</span></div><div class="company-value">'+money(value)+'</div><div class="value-caption">Cash plus the value of your business</div><div class="mini-stats">'+
 '<div class="mini-stat"><span>Daily recurring sales</span><strong>'+money(state.recurring)+'</strong></div><div class="mini-stat"><span>Daily cost savings</span><strong>'+money(state.discount)+'</strong></div><div class="mini-stat"><span>Active cards</span><strong>'+activeCardCount()+'/5</strong></div></div></div>'+
 '<div class="rival-card"><span class="eyebrow">'+(state.isFinalBoss?"FINAL BOSS":"THIS WEEK'S RIVAL")+'</span><h3>'+escapeHtml(state.rival.name)+'</h3><p>'+(state.isFinalBoss?"Every rival ability is working together.":escapeHtml(state.boss.title))+'</p><div class="rival-money"><div><span>Rival cash</span><strong>'+money(state.rival.cash)+'</strong></div><div style="text-align:right"><span>Company value</span><strong>'+money(companyValue(state.rival.stats,state.rival.cash,state.rival.recurring))+'</strong></div></div><div class="rival-action">'+escapeHtml(state.lastRivalMove)+'</div></div>'+
 '<div class="panel side-panel"><div class="side-title"><h3>Rival pressure</h3><span>ACTIVE</span></div><div class="small muted">'+escapeHtml(currentBossModifierText())+'</div></div>'+
 '<div class="panel side-panel deck-side-panel"><button class="soft-button deck-open-button" data-action="view-deck">View deck</button></div>'+
 '<div class="panel side-panel"><div class="side-title"><h3>Passive upgrades</h3><span>'+passives.length+'</span></div><div class="passive-list">'+passiveList+'</div></div></aside>';
}
function renderPlayfield(){
 const occupied=state.playfield.map((id,index)=>({id,index})).filter(x=>x.id),count=occupied.length;
 const cards=occupied.map(({id,index},order)=>{
  const card=getCard(id);if(!card)return "";
  let status="";
  if(state.phase==="resolving"){if(index===state.resolveIndex)status="resolving";else if(index<state.resolvedCount)status="resolved";else status="waiting";}
  return '<div class="field-slot occupied field-card-visual '+cardRarityClass(card)+' '+status+'" data-action="field-slot" data-slot="'+index+'" data-card-id="'+id+'" data-drag-kind="field" data-field-index="'+index+'" draggable="false" data-board-order="'+order+'">'+
   '<span class="slot-number">0'+(index+1)+'</span>'+
   renderCardFace(card,status==="resolving"?"RESOLVING":status==="resolved"?"DONE":"QUEUED")+
  '</div>';
 }).join("");
 const emptySlots="";
 const planned=occupied.reduce((sum,item)=>sum+getCard(item.id).cost,0);
 const canClose=state.phase==="game"&&!state.processing&&(!state.tutorialActive||state.tutorialStep===4);
 return '<div class="panel playfield-panel"><div class="playfield-heading"><div><span class="eyebrow">YOUR DAILY PLAN</span><h3>Playing field</h3></div><div class="planned-energy"><strong>'+planned+'</strong><span>energy committed</span></div></div>'+
  '<div class="playfield-slots '+(count?"has-played-cards":"empty-playfield")+'" data-card-count="'+count+'" data-action="field-board"><div class="board-empty-hint">'+(count?"":"SELECT A CARD TO BEGIN")+'</div>'+cards+'</div>'+
  '<div class="playfield-footer"><span>'+(state.phase==="resolving"?"Resolving moves":count+"/4 cards placed")+'</span>'+
  '<button class="primary-button close-day-button" data-action="end-day" '+(!canClose?'disabled':'')+'>'+(state.phase==="resolving"?"Resolving...":"Close the day")+'</button></div></div>';
}
function renderDailyDraft(){
  const offers=state.dailyOffer.map(id=>{
    const card=getCard(id);
    const fullTitle=card.name+". "+cardImpactText(card)+" "+(card.description||"");
    return '<button type="button" class="business-card card-visual daily-offer-card '+cardRarityClass(card)+'" data-action="choose-daily-card" data-card="'+id+'" title="'+escapeHtml(fullTitle)+'" aria-label="'+escapeHtml(fullTitle)+'">'+renderCardFace(card,"ADD TO DECK")+'</button>';
  }).join("");
  return renderTopline()+'<div class="daily-draft-wrap"><div class="section-head"><span class="eyebrow">DAILY CARD PICK · DAY '+state.day+'</span><h2>Choose one card.</h2></div><div class="daily-offer-grid">'+offers+'</div><div class="daily-skip"><button class="soft-button" data-action="skip-daily-card">Skip</button></div></div>';
}
function renderTutorial(){
 if(!state.tutorialActive)return "";
 const steps=[
  {kicker:"FIRST DAY · 1 / 5",title:"Place your first card",body:"Choose a card from your hand, then drop it anywhere on the playing field. Its position sets where it joins your plan."},
  {kicker:"FIRST DAY · 2 / 5",title:"Build a sequence",body:"Add a second card anywhere on the field. Drop it to the left or right of a card to choose the order. Cards resolve from left to right."},
  {kicker:"FIRST DAY · 3 / 5",title:"Understand your resources",body:"The resource panel explains every counter. Leads help Product cards make sales. Loyalty builds repeat customers. Work Orders lower one Product card's energy cost. Stock adds sales. Reserve returns with a bonus. Protection blocks rival pressure."},
  {kicker:"FIRST DAY · 4 / 5",title:"Stockpile and rival",body:"When five cards are active, swap a hand card for one from the stockpile. View Deck shows your cards. Your rival acts daily, new card offers start on Day 2, and events begin on Day 4."},
  {kicker:"FIRST DAY · 5 / 5",title:"Close the day",body:"Your cards resolve from left to right. The economy settles and your rival takes its turn. After Day 7, company values are compared. Winning gives a permanent passive upgrade."}
 ];
 const step=steps[state.tutorialStep]||steps[4],next=state.tutorialStep===1||state.tutorialStep===2||state.tutorialStep===3?'<button class="secondary-button" data-action="tutorial-next">Continue</button>':'';
 return '<div class="tutorial-shield" aria-hidden="true"></div><div class="tutorial-panel '+phaseEntryClass+'" data-tutorial-step="'+state.tutorialStep+'"><div class="tutorial-pointer-mark">›</div><div class="tutorial-copy"><span class="tutorial-kicker">'+step.kicker+'</span><h3>'+step.title+'</h3><p>'+step.body+'</p></div><div class="tutorial-actions">'+next+'</div></div>';
}
function applyTutorialSpotlight(){
 screen.classList.remove("tutorial-spotlight-hand","tutorial-spotlight-board");
 screen.querySelectorAll(".tutorial-focus").forEach(target=>target.classList.remove("tutorial-focus"));
 if(!state.tutorialActive)return;
 const panel=screen.querySelector(".tutorial-panel");
 if(state.tutorialStep===0||state.tutorialStep===1){
  const targets=[screen.querySelector(".hand-panel"),screen.querySelector(".playfield-panel")].filter(Boolean);
  if(!targets.length)return;
  targets.forEach(target=>target.classList.add("tutorial-focus"));
  screen.classList.add(state.tutorialStep===0?"tutorial-spotlight-hand":"tutorial-spotlight-board");
  if(panel){
   const rects=targets.map(target=>target.getBoundingClientRect());
   const bounds={
    left:Math.min(...rects.map(rect=>rect.left)),
    right:Math.max(...rects.map(rect=>rect.right)),
    top:Math.min(...rects.map(rect=>rect.top)),
    bottom:Math.max(...rects.map(rect=>rect.bottom))
   };
   const viewWidth=window.innerWidth||900,viewHeight=window.innerHeight||700;
   const panelWidth=Math.min(430,viewWidth-32);
   panel.style.width=panelWidth+"px";
   panel.style.position="fixed";
   panel.style.transform="none";
   const panelHeight=panel.getBoundingClientRect().height||112;
   if(viewWidth-bounds.right>panelWidth+24){
    panel.dataset.placement="right";
    panel.style.left=(bounds.right+14)+"px";
    panel.style.top=clamp(bounds.top+10,58,viewHeight-panelHeight-14)+"px";
   }else{
    panel.dataset.placement="above";
    panel.style.left=clamp(bounds.left+Math.min(22,bounds.width*.04),12,viewWidth-panelWidth-12)+"px";
    panel.style.top=clamp(bounds.top-panelHeight-14,58,viewHeight-panelHeight-14)+"px";
   }
  }
 }else if(panel){
  panel.style.position="";
  panel.style.left="";
  panel.style.top="";
  panel.style.width="";
  panel.style.transform="";
  panel.dataset.placement="top";
 }
}
function renderResourceBar(){
 const r=state.resources;
 const items=[
  ["LD","Leads",r.leads,"Potential customers. Product cards spend these to create sales."],
  ["LY","Loyalty",r.loyalty,"Repeat customers. Spend on subscriptions or turn into Leads."],
  ["WO","Work Orders",r.workOrders,"Lowers the next eligible Product card's energy cost by 1."],
  ["ST","Stock",r.stock,"The next Product card uses 1 Stock for $7 extra sales."],
  ["$","Reserve",money(r.reserve),"Returns at day close with a 20% bonus."],
  ["PR","Protection",state.shield,"Blocks rival cash or Reputation pressure."]
 ];
 if(!state.resourcesOpen)return '<button class="resource-reopen" data-action="toggle-resources" aria-label="Open business resources">‹ Resources</button>';
 return '<section class="resource-rail" aria-label="Business resources"><div class="resource-rail-head"><strong>Resources</strong><button data-action="toggle-resources" aria-label="Close business resources">×</button></div>'+items.map(([icon,name,value,detail])=>'<div class="resource-rail-item" title="'+escapeHtml(detail)+'"><span class="resource-rail-icon">'+icon+'</span><span>'+name+':</span><strong>'+value+'</strong><span class="resource-tooltip">'+escapeHtml(detail)+'</span></div>').join("")+'</section>';
}
function renderGame(){
 const previousHandLayout=captureCardLayout(".hand-card","data-card",["--fan-x","--fan-y","--fan-rotate","--fan-scale","--fan-width"]);
 const previousBoardLayout=captureCardLayout(".field-card-visual","data-card-id",["--board-x","--board-y","--board-rotate","--board-width","--board-height"]);
 const plannedCards=orderedFieldCards(),shownEnergy=projectedEnergyRemaining(state.playfield);
 const pips=Array.from({length:Math.max(5,Math.min(8,shownEnergy))},(_,i)=>'<span class="energy-pip '+(i<shownEnergy?'full':'')+'"></span>').join("");
 const firstTax=!state.energyTaxUsed?Math.ceil(getPressure().energyTax):0;
 const hand=state.hand.length?state.hand.map((id,index)=>renderHandCard(id,index)).join(""):'<div class="small muted" style="padding:25px">No cards in hand.</div>';
 const drawCost=state.extraDrawCount+1;
 const canDraw=state.phase==="game"&&!state.processing&&!state.tutorialActive&&activeCardCount()===5&&state.drawPile.length>0&&energyAvailableForDraw(state.playfield)>=drawCost;
 let drawButton="";
 if(state.drawSwapPending)drawButton='<span class="draw-instruction">Choose a hand card to replace</span><button class="soft-button" data-action="cancel-draw">Cancel</button>';
 else if(activeCardCount()===5&&state.drawPile.length>0)drawButton='<button class="draw-button" data-action="draw-card" '+(!canDraw?'disabled':'')+'><span>Draw</span><strong>'+drawCost+' energy</strong><small>'+state.drawPile.length+' in stockpile</small></button>';
 screen.innerHTML=renderTopline()+renderTutorial()+renderResourceBar()+'<div class="game-layout '+(state.phase==="game"?phaseEntryClass:"")+'"><section class="game-main">'+
 '<div class="panel day-panel"><div class="day-heading"><div><span class="eyebrow">'+escapeHtml(state.classDef.name)+' · DAY '+state.day+'</span></div><div class="energy-wrap"><div class="energy-number">'+shownEnergy+' ENERGY LEFT'+(firstTax?' · FIRST CARD TAX +'+firstTax:'')+'</div><div class="energy-pips">'+pips+'</div></div></div>'+renderStats()+'</div>'+
 renderPlayfield()+eventBanner()+
 '<div class="panel hand-panel"><div class="hand-title"><h3>Your hand</h3><span>'+activeCardCount()+'/5 active · '+state.deck.length+' in deck</span>'+drawButton+'</div><div class="hand-grid">'+hand+'</div></div>'+
 '</section>'+renderSidebar()+'</div>'+renderDeckViewer();
 applyHandFanLayout(previousHandLayout);
 applyBoardFormation(previousBoardLayout);
 applyTutorialSpotlight();
 applyResolutionCamera(false);
}
function renderDayResult() {
 const d=state.lastDay;
 screen.innerHTML='<div class="result-screen day-report-screen '+phaseEntryClass+'">'+
  '<div class="report-header"><span class="report-kicker">DAILY BUSINESS REPORT</span><span class="report-day-stamp">WEEK '+String(state.week).padStart(2,"0")+' · DAY '+d.day+'</span></div>'+
  '<div class="report-hero"><div><span class="eyebrow">DAY '+d.day+' CLOSED</span><h1>Here is how today went.</h1><p>Your company and your rival have both completed their daily operations.</p></div><div class="report-profit '+(d.profit>=0?"positive":"negative")+'"><small>NET CHANGE</small><strong>'+signedMoney(d.profit)+'</strong></div></div>'+
  '<div class="report-metrics-grid"><div class="report-metric"><small>REVENUE</small><strong>'+money(d.revenue)+'</strong><i>Sales and recurring income</i></div>'+
   '<div class="report-metric"><small>OPERATING COSTS</small><strong>'+money(d.expenses)+'</strong><i>Daily business expenses</i></div>'+
   '<div class="report-metric"><small>CASH BALANCE</small><strong>'+money(d.cash)+'</strong><i>Available capital</i></div>'+
   '<div class="report-metric"><small>COMPANY VALUE</small><strong>'+money(d.playerValue)+'</strong><i>Current business value</i></div></div>'+
  '<div class="report-duel-grid"><section class="report-company-card player-report"><div class="report-card-heading"><span>YOUR COMPANY</span><b>YOUR RESULT</b></div><strong class="report-company-name">'+escapeHtml(state.classDef.name)+'</strong><div class="report-card-total '+(d.profit>=0?"positive":"negative")+'">'+signedMoney(d.profit)+'</div><span class="report-card-caption">Daily net change</span></section>'+
   '<section class="report-company-card rival-report"><div class="report-card-heading"><span>RIVAL COMPANY</span><b>THEIR RESULT</b></div><strong class="report-company-name">'+escapeHtml(state.rival.name)+'</strong><div class="report-card-total">'+signedMoney(d.rivalRevenue-d.rivalExpenses)+'</div><span class="report-card-caption">Rival daily profit</span><p class="report-rival-move">'+escapeHtml(d.rivalMove)+'</p></section></div>'+
  '<section class="report-ledger"><div class="report-section-heading"><span>WEEKLY LEDGER</span><small>'+state.dayResults.length+' OF 7 DAYS</small></div><div class="report-ledger-track">'+renderLedger()+'</div></section>'+
  '<div class="report-footer"><span class="report-footnote">THE NEXT DAY BRINGS A NEW CHANCE TO GROW.</span><button class="report-continue-button" data-action="next-day">Open day '+(state.day+1)+' <b>↗</b></button></div></div>';
}
function renderLedger() {
  return state.dayResults.map(d=>'<div class="ledger-day"><span>DAY '+d.day+'</span><strong>'+signedMoney(d.profit)+'</strong><small>Rival '+money(d.rivalCash)+'</small></div>').join("");
}
function renderStatBattle() {
  const rows=statKeys.map(key=>{
    const player=displayStat(state.stats[key]),rival=displayStat(state.rival.stats[key]),max=Math.max(player,rival,10);
    return '<div class="stat-battle-row"><div class="stat-battle-label"><strong>'+statNames[key]+'</strong><span>You '+player+' · Rival '+rival+'</span></div>'+
      '<div class="battle-bar player-track"><span class="battle-fill player-fill" data-width="'+(player/max*100).toFixed(1)+'"></span></div>'+
      '<div class="battle-bar rival-track"><span class="battle-fill rival-fill" data-width="'+(rival/max*100).toFixed(1)+'"></span></div></div>';
  }).join("");
  return '<div class="panel stat-battle-panel"><div class="stat-battle-heading"><span class="eyebrow">THE WEEKLY SHOWDOWN</span><h3>Who built the stronger business?</h3><p>Compare the final stats after both companies complete their seventh day.</p></div>'+
    '<div class="stat-battle-legend"><span><i class="legend-player"></i>Your company</span><span><i class="legend-rival"></i>'+escapeHtml(state.rival.name)+'</span></div>'+rows+'</div>';
}
function animateStatBattle() {
  setTimeout(()=>{if(typeof document.querySelectorAll!=="function")return;document.querySelectorAll(".battle-fill").forEach(el=>{el.style.width=(el.dataset.width||"0")+"%";});},90);
}
function renderWeekResult() {
 const player=state.playerValue,rival=state.rivalValue,won=state.weekWon;
 const title=state.isFinalBoss?(won?"The Boardroom is beaten.":"The Boardroom won."):(won?"You outclassed the rival.":"The rival outclassed you.");
 const subtitle=state.isFinalBoss?"The final showdown is decided by company value after seven business days.":"Your company value is compared with the rival after seven business days.";
 const actionLabel=!won?"Start a new run":state.isFinalBoss?"Finish the run":"See passive upgrade";
 const ledger=state.dayResults.map(d=>'<div class="ledger-day"><span>DAY '+d.day+'</span><strong>'+money(d.playerValue)+'</strong><small>Rival '+money(d.rivalCash)+'</small></div>').join("");
 screen.innerHTML='<div class="result-screen week-report-screen '+phaseEntryClass+'">'+
  '<div class="report-header"><span class="report-kicker">WEEKLY BUSINESS REVIEW</span><span class="report-day-stamp">'+(state.isFinalBoss?"FINAL SHOWDOWN":"WEEK "+state.week+" · 7 DAYS")+'</span></div>'+
  '<div class="week-report-hero"><span class="eyebrow">'+(state.isFinalBoss?"FINAL SHOWDOWN RESULTS":"WEEK "+state.week+" RESULTS")+'</span><div class="week-result-stamp '+(won?"winner":"")+'">'+(won?"WEEKLY VICTORY":"RIVAL ADVANTAGE")+'</div><h1>'+title+'</h1><p>'+subtitle+'</p></div>'+
  '<div class="week-scoreboard"><section class="week-score-card player-score '+(won?"winning-score":"")+'"><span>YOUR COMPANY</span><strong>'+money(player)+'</strong><small>'+escapeHtml(state.classDef.name)+'</small><i>FINAL COMPANY VALUE</i></section><div class="week-score-divider"><span>VS</span></div>'+
   '<section class="week-score-card rival-score '+(!won?"winning-score":"")+'"><span>RIVAL COMPANY</span><strong>'+money(rival)+'</strong><small>'+escapeHtml(state.rival.name)+'</small><i>FINAL COMPANY VALUE</i></section></div>'+
  '<div class="week-report-details"><section class="week-detail-panel"><div class="report-section-heading"><span>YOUR WEEK</span><small>FINANCIAL SUMMARY</small></div>'+
   '<div class="week-detail-row"><span>Revenue earned</span><strong>'+money(state.weekRevenue)+'</strong></div><div class="week-detail-row"><span>Operating costs</span><strong>'+money(state.weekExpenses)+'</strong></div><div class="week-detail-row"><span>Card and event cash</span><strong>'+signedMoney(state.weekCardCash)+'</strong></div><div class="week-detail-row"><span>Cash at close</span><strong>'+money(state.cash)+'</strong></div></section>'+
   '<section class="week-detail-panel"><div class="report-section-heading"><span>RIVAL PROFILE</span><small>FINAL STATS</small></div><div class="week-detail-row"><span>Reputation</span><strong>'+displayStat(state.rival.stats.reputation)+'</strong></div><div class="week-detail-row"><span>Quality</span><strong>'+displayStat(state.rival.stats.quality)+'</strong></div><div class="week-detail-row"><span>Reach</span><strong>'+displayStat(state.rival.stats.reach)+'</strong></div><div class="week-detail-row"><span>Cash at close</span><strong>'+money(state.rival.cash)+'</strong></div></section></div>'+
  renderStatBattle()+'<section class="report-ledger"><div class="report-section-heading"><span>COMPANY VALUE THROUGH THE WEEK</span><small>DAILY CLOSE</small></div><div class="report-ledger-track">'+ledger+'</div></section>'+
  '<div class="report-footer"><span class="report-footnote">'+(won?(state.isFinalBoss?"THE FINAL RESULT IS DECIDED.":"YOUR NEXT ADVANTAGE AWAITS."):"EVERY RUN STARTS FRESH.")+'</span><button class="report-continue-button" data-action="'+(!won?"restart":state.isFinalBoss?"week-continue":"see-passive")+'">'+actionLabel+' <b>↗</b></button></div></div>';
 animateStatBattle();
}
function renderPassiveReward(){
 const passive=state.weekPassive;if(!passive)return "";
 screen.innerHTML='<div class="passive-reward-screen '+phaseEntryClass+'"><div class="passive-reward-backdrop" aria-hidden="true"><i></i><i></i><i></i></div>'+
  '<div class="passive-reward-header"><span>GOOD COMPANY · PERMANENT UPGRADES</span><b>WEEK '+state.week+' CLEARED</b></div>'+
  '<section class="passive-award-stage"><div class="passive-award-emblem"><i></i><b>✦</b></div><span class="passive-award-kicker">A NEW ADVANTAGE</span>'+
   '<h1>Permanent upgrade acquired.</h1><p>This passive stays active for the rest of your run.</p>'+
   '<div class="passive-award-card">'+passiveMarkup(passive)+'<span class="passive-type">PASSIVE UPGRADE</span><h2>'+escapeHtml(passive.name)+'</h2><p>'+escapeHtml(passive.description)+'</p></div>'+
   '<button class="passive-continue-button" data-action="passive-continue">Continue to week '+(state.week+1)+' <b>↗</b></button></section><div class="passive-reward-footer">BUILD SMARTER. GROW STRONGER.</div></div>';
}
function renderFinalIntro() {
 const list=state.defeatedModifiers.map(m=>'<span class="final-modifier-chip">'+escapeHtml(m.label)+'</span>').join("");
 screen.innerHTML='<div class="run-end-screen final-intro-screen '+phaseEntryClass+'">'+
  '<div class="run-end-kicker">WEEK 10 COMPLETE · THE LAST CHALLENGE</div>'+
  '<div class="run-end-emblem">XI</div>'+
  '<span class="eyebrow">THE FINAL RIVAL</span><h1>The Boardroom</h1>'+
  '<p>Ten companies have fallen. Their strategies now stand together against your business.</p>'+
  '<section class="final-modifier-panel"><div class="report-section-heading"><span>COLLECTED RIVAL STRATEGIES</span><small>'+state.defeatedModifiers.length+' MODIFIERS</small></div><div class="final-modifier-list">'+list+'</div></section>'+
  '<div class="run-end-footer"><span>Your deck, cash, and business stats carry into the final seven-day showdown.</span><button class="run-end-primary" data-action="start-final">Face The Boardroom <b>↗</b></button></div>'+
 '</div>';
}
function renderVictory() {
 screen.innerHTML='<div class="run-end-screen victory-screen '+phaseEntryClass+'">'+
  '<div class="run-end-kicker">THE FINAL SHOWDOWN IS OVER</div><div class="run-end-emblem">GC</div>'+
  '<span class="eyebrow">A BUSINESS THAT LASTED</span><h1>You built a company that stands.</h1>'+
  '<p>You beat The Boardroom after ten weeks. Your run is complete. You can stop here or continue in endless mode.</p>'+
  '<div class="run-end-score"><small>FINAL COMPANY VALUE</small><strong>'+money(state.playerValue)+'</strong></div>'+
  '<div class="run-end-footer"><button class="run-end-secondary" data-action="restart">Start over</button><button class="run-end-primary" data-action="endless">Continue in endless mode <b>↗</b></button></div>'+
 '</div>';
}
function renderGameOver() {
 screen.innerHTML='<div class="run-end-screen game-over-screen '+phaseEntryClass+'">'+
  '<div class="run-end-kicker">BUSINESS OPERATIONS SUSPENDED</div><div class="run-end-emblem">×</div>'+
  '<span class="eyebrow">RUN OVER</span><h1>Your company could not keep up.</h1>'+
  '<p>'+escapeHtml(state.gameOverReason)+' Every run starts from $0 with a fresh class, starter draw, rivals, and deck.</p>'+
  '<div class="run-end-footer"><button class="run-end-secondary" data-action="menu">Main menu</button><button class="run-end-primary" data-action="restart">Start a fresh run <b>↗</b></button></div>'+
 '</div>';
}
function render() {
  phaseEntryClass=state.phase!==lastRenderedPhase?"phase-enter":"";
  lastRenderedPhase=state.phase;
  if(state.phase==="menu")renderMenu();
  if(state.phase==="class")renderClassSelect();
  if(state.phase==="wheel")renderWheel();
  if(state.phase==="dailyDraft")screen.innerHTML=renderDailyDraft();
  if(state.phase==="game"||state.phase==="resolving")renderGame();
  if(state.phase==="dayResult")renderDayResult();
  if(state.phase==="weekResult")renderWeekResult();
  if(state.phase==="passiveReward")renderPassiveReward();
  if(state.phase==="finalIntro")renderFinalIntro();
  if(state.phase==="victory")renderVictory();
  if(state.phase==="gameOver")renderGameOver();
}function handleAction(event) {
  const target=event.target.closest("[data-action]");if(!target)return;
  const action=target.dataset.action;
  const draggableTarget=target.closest('[data-drag-kind]');
  if(suppressCardClickTarget&&draggableTarget===suppressCardClickTarget){suppressCardClickTarget=null;return;}
  if(state.tutorialActive){
    const allowed=state.tutorialStep<=1?["select-card","field-slot","field-board","remove-field-card","tutorial-next"]:
      state.tutorialStep===4?["end-day"]:["tutorial-next"];
    if(!allowed.includes(action))return;
  }
  if(action==="start"){selectedClassId=CLASSES[0].id;state.phase="class";render();return;}
 if(action==="back"){state.phase="menu";render();return;}
   if(action==="wheel-back"){if(wheelTimer)clearTimeout(wheelTimer);wheelTimer=null;state.wheelSpinning=false;state.wheelRevealing=false;state.phase="class";render();return;}
  if(action==="select-class"){selectedClassId=target.dataset.class;render();return;}
  if(action==="begin-wheel"){state.starterCards=[];state.wheelNoise=[];state.wheelSpinning=false;state.wheelRevealing=false;state.phase="wheel";render();return;}
  if(action==="spin-wheel"){state.wheelSpinning=true;state.wheelNoise=Array.from({length:3},()=>shuffle(CARDS).slice(0,7).map(card=>card.id));render();return;}
  if(action==="stop-wheel"){
    const c=CLASSES.find(x=>x.id===selectedClassId);state.starterCards=shuffle(c.starterPool).slice(0,3);
    state.wheelSpinning=false;state.wheelRevealing=true;render();
    if(wheelTimer)clearTimeout(wheelTimer);
    wheelTimer=setTimeout(()=>{state.wheelRevealing=false;render();},1050);return;
  }
  if(action==="take-starters"){if(state.starterCards.length===3&&!state.wheelRevealing)startRun();return;}
  if(action==="select-card"){if(state.phase!=="game"||state.processing)return;const id=target.dataset.card;if(state.drawSwapPending){replaceWithStockpileCard(id);return;}state.selectedCardId=state.selectedCardId===id?null:id;render();return;}
  if(action==="field-slot"||action==="field-board"){if(state.phase!=="game"||state.processing)return;if(state.selectedCardId)queueCard(state.selectedCardId,boardInsertionIndex(event.clientX));return;}
  if(action==="remove-field-card"){return;}
  if(action==="choose-daily-card"){completeDailyDraft(target.dataset.card);return;}
  if(action==="skip-daily-card"){completeDailyDraft(null);return;}
  if(action==="draw-card"){drawExtraCard();return;}
  if(action==="cancel-draw"){state.drawSwapPending=false;render();return;}
  if(action==="view-deck"){if(!state.tutorialActive){state.deckViewerOpen=true;render();}return;}
  if(action==="toggle-resources"){state.resourcesOpen=!state.resourcesOpen;render();return;}
  if(action==="close-deck"){if(event.target===target||event.target.classList.contains("modal-close")){state.deckViewerOpen=false;render();}return;}
  if(action==="tutorial-next"){if(state.tutorialStep>=4)return;state.tutorialStep+=1;render();return;}
  if(action==="end-day"){closeDay();return;}
  if(action==="next-day"){advanceDay();return;}
  if(action==="week-continue"){if(state.phase==="weekResult")continueWeek();return;}
  if(action==="see-passive"){if(state.phase==="weekResult"&&state.weekWon&&!state.isFinalBoss)continueWeek();return;}
  if(action==="passive-continue"){if(state.phase==="passiveReward")takePassiveReward();return;}
  if(action==="start-final"){setupFinalBoss();return;}
  if(action==="endless"){startEndless();return;}
  if(action==="restart"){restartRun();return;}
  if(action==="menu"){state.phase="menu";render();return;}
}function restartRun() {
  if (wheelTimer) clearTimeout(wheelTimer);
  if (resolutionCameraResetTimer) clearTimeout(resolutionCameraResetTimer);
  resolutionCameraResetTimer=null;resolutionCameraTarget=null;
  screen.classList.remove("resolution-camera-active","resolution-camera-card","resolution-camera-stat");
  state.phase="menu";
  state.week=1;state.day=1;state.classId=null;state.classDef=null;state.stats=null;state.cash=0;
  state.deck=[];state.hand=[];state.passives=[];state.weekPassive=null;state.playCounts={};state.starterCards=[];state.resources={leads:0,loyalty:0,workOrders:0,stock:0,reserve:0};state.resourcesOpen=true;state.flags={};state.dayPlayedCards=[];
  state.bosses=[];state.boss=null;state.rival=null;state.activeModifiers=[];state.defeatedModifiers=[];
  state.event=null;state.dayResults=[];state.weekResults=[];state.endless=false;state.isFinalBoss=false;
  state.recurring=0;state.discount=0;state.shield=0;state.extraDrawCount=0;state.drawSwapPending=false;state.deckViewerOpen=false;state.tutorialActive=false;state.tutorialStep=0;state.wheelSpinning=false;state.wheelRevealing=false;state.wheelNoise=[];state.playfield=[null,null,null,null];state.dailyOffer=[];state.selectedCardId=null;state.processing=false;state.resolveIndex=-1;state.resolvedCount=0;state.lastPlayedCardCategory=null;selectedClassId=CLASSES[0].id;
  render();
}
screen.addEventListener("click",handleAction);
screen.addEventListener("pointermove",event=>{
  if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const scene=screen.querySelector(".menu-parallax-root,.class-parallax-root");
  if(!scene||!scene.classList.contains("class-parallax-root"))return;
  const rect=scene.getBoundingClientRect();
  const x=clamp((event.clientX-rect.left)/Math.max(1,rect.width)-.5,-.5,.5)*2;
  const y=clamp((event.clientY-rect.top)/Math.max(1,rect.height)-.5,-.5,.5)*2;
  const classScene=scene.classList.contains("class-parallax-root");
  scene.style.setProperty(classScene?"--class-x":"--parallax-x",(-x*11).toFixed(1)+"px");
  scene.style.setProperty(classScene?"--class-y":"--parallax-y",(-y*8).toFixed(1)+"px");
});
screen.addEventListener("pointerleave",()=>{
  const scene=screen.querySelector(".menu-parallax-root,.class-parallax-root");
  if(!scene||!scene.classList.contains("class-parallax-root"))return;
  scene.style.setProperty(scene.classList.contains("class-parallax-root")?"--class-x":"--parallax-x","0px");
  scene.style.setProperty(scene.classList.contains("class-parallax-root")?"--class-y":"--parallax-y","0px");
});
function cardDragIndexFromCenters(clientX,centers){
 let index=0;for(const center of centers){if(clientX<center)return index;index++;}return index;
}
function cardDragCenters(selector,excludedIndex=-1,indexAttr){
 return Array.from(screen.querySelectorAll(selector))
  .filter(card=>excludedIndex<0||Number(card.dataset[indexAttr])!==excludedIndex)
  .sort((a,b)=>Number(a.dataset[indexAttr])-Number(b.dataset[indexAttr]))
  .map(card=>{const rect=card.getBoundingClientRect();return rect.left+rect.width/2;});
}
function previewBoardCardOrder(targetIndex,session){
 const stage=screen.querySelector(".playfield-slots");if(!stage)return;
 const cards=Array.from(stage.querySelectorAll(".field-card-visual"))
  .filter(card=>session.type!=="field"||Number(card.dataset.fieldIndex)!==session.fromIndex)
  .sort((a,b)=>Number(a.dataset.boardOrder)-Number(b.dataset.boardOrder));
 const count=cards.length+1,available=Math.max(280,stage.clientWidth||stage.getBoundingClientRect().width||680);
 const cardWidth=Math.min(190,Math.max(104,(available-24)/(count+(count-1)*.04)));
 const step=count<=1?0:Math.min(cardWidth*.9,(available-cardWidth-18)/(count-1));
 const cardHeight=Math.min(222,Math.max(148,(stage.clientHeight||230)-22));
 cards.forEach((card,index)=>{
  const visualIndex=index<targetIndex?index:index+1,offset=visualIndex-(count-1)/2;
  card.style.setProperty("--board-x",(offset*step).toFixed(1)+"px");
  card.style.setProperty("--board-y",(Math.abs(offset)*8).toFixed(1)+"px");
  card.style.setProperty("--board-rotate",(offset*2.1).toFixed(1)+"deg");
  card.style.setProperty("--board-width",cardWidth.toFixed(1)+"px");
  card.style.setProperty("--board-height",cardHeight.toFixed(1)+"px");
  card.style.setProperty("--board-z",String(10+visualIndex));
 });
 const rect=stage.getBoundingClientRect();
 stage.style.setProperty("--drop-x",(rect.width/2+(targetIndex-(count-1)/2)*step).toFixed(1)+"px");
}
function previewHandCardOrder(targetIndex,session){
 const grid=screen.querySelector(".hand-grid");if(!grid)return;
 const cards=Array.from(grid.querySelectorAll(".hand-card"))
  .filter(card=>session.type!=="hand"||Number(card.dataset.handIndex)!==session.fromIndex)
  .sort((a,b)=>Number(a.dataset.handIndex)-Number(b.dataset.handIndex));
 const count=cards.length+1,available=Math.max(280,grid.clientWidth||grid.getBoundingClientRect().width||600);
 const cardWidth=count===1?Math.min(218,available*.62):Math.min(count<=3?190:174,Math.max(116,available/(count*.76)));
 const step=count<=1?0:Math.min(cardWidth*(count<=3?.72:.68),(available-cardWidth*.82)/(count-1));
 cards.forEach((card,index)=>{
  const visualIndex=index<targetIndex?index:index+1,offset=visualIndex-(count-1)/2;
  card.style.setProperty("--fan-x",(offset*step).toFixed(1)+"px");
  card.style.setProperty("--fan-y",(Math.pow(Math.abs(offset),2)*7.5).toFixed(1)+"px");
  card.style.setProperty("--fan-rotate",(offset*5.25).toFixed(1)+"deg");
  card.style.setProperty("--fan-scale",String(count===1?1.15:count<=3?1.06:1));
  card.style.setProperty("--fan-width",cardWidth.toFixed(1)+"px");
  card.style.setProperty("--fan-z",String(100-Math.round(Math.abs(offset)*2)));
 });
}
function resetCardDragPreview(){
 const board=screen.querySelector(".playfield-slots");
 board?.classList.remove("board-drag-active");board?.style.removeProperty("--drop-x");
 screen.querySelector(".hand-panel")?.classList.remove("hand-drop-active");
 applyHandFanLayout();applyBoardFormation();
}
function clearCardDragVisuals(session){
 if(session?.ghost)session.ghost.remove();
 session?.source?.classList.remove("card-pointer-source");
 resetCardDragPreview();
}
function beginCardPointerDrag(session,event){
 session.active=true;
 const rect=session.source.getBoundingClientRect(),ghost=session.source.cloneNode(true);
 ghost.removeAttribute("data-action");ghost.removeAttribute("data-drag-kind");
 ghost.classList.remove("selected","dragging","card-pointer-source");
 ghost.classList.add("card-pointer-ghost");ghost.setAttribute("aria-hidden","true");
 Object.assign(ghost.style,{position:"fixed",left:rect.left+"px",top:rect.top+"px",width:rect.width+"px",height:rect.height+"px",margin:"0",pointerEvents:"none",zIndex:"99999",transition:"none",transform:"translate3d(0,0,0) scale(1.035)"});
 document.body.appendChild(ghost);session.ghost=ghost;session.source.classList.add("card-pointer-source");
 try{session.source.setPointerCapture(event.pointerId);}catch(error){}
}
function moveCardPointerDrag(event){
 const session=cardDragSession;if(!session||event.pointerId!==session.pointerId)return;
 const dx=event.clientX-session.startX,dy=event.clientY-session.startY;
 if(!session.active){if(Math.hypot(dx,dy)<7)return;beginCardPointerDrag(session,event);}
 event.preventDefault();session.ghost.style.transform="translate3d("+dx+"px,"+dy+"px,0) scale(1.035)";
 const under=document.elementFromPoint(event.clientX,event.clientY);
 const board=under?.closest(".playfield-slots"),hand=under?.closest(".hand-panel");
 if(board){
  const index=cardDragIndexFromCenters(event.clientX,session.boardCenters);
  board.classList.add("board-drag-active");screen.querySelector(".hand-panel")?.classList.remove("hand-drop-active");
  if(session.destination!=="board"||session.previewIndex!==index){
   session.destination="board";session.previewIndex=index;applyHandFanLayout();previewBoardCardOrder(index,session);
  }
  const rect=board.getBoundingClientRect();
  board.style.setProperty("--drop-x",(((index+.5)/(session.boardCenters.length+1))*rect.width).toFixed(1)+"px");
 }else if(hand){
  const index=cardDragIndexFromCenters(event.clientX,session.handCenters);
  hand.classList.add("hand-drop-active");screen.querySelector(".playfield-slots")?.classList.remove("board-drag-active");
  if(session.destination!=="hand"||session.previewIndex!==index){
   session.destination="hand";session.previewIndex=index;applyBoardFormation();previewHandCardOrder(index,session);
  }
 }else if(session.destination){
  session.destination=null;session.previewIndex=-1;resetCardDragPreview();
 }
}
function finishCardPointerDrag(event,cancelled=false){
 const session=cardDragSession;if(!session||event.pointerId!==session.pointerId)return;
 if(!session.active){cardDragSession=null;return;}
 if(!cancelled)moveCardPointerDrag(event);
 cardDragSession=null;suppressCardClickTarget=session.source;
 clearCardDragVisuals(session);
 if(cancelled){render();return;}
 if(session.destination==="board"){
  if(session.type==="hand")queueCard(session.cardId,session.previewIndex);
  else reorderFieldCard(session.fromIndex,session.previewIndex);
 }else if(session.destination==="hand"){
  if(session.type==="field")returnFieldCardToHand(session.fromIndex,session.previewIndex);
  else reorderHandCard(session.fromIndex,session.previewIndex);
 }else render();
}
screen.addEventListener("pointerdown",event=>{
 if((event.pointerType==="mouse"&&event.button!==0)||state.phase!=="game"||state.processing||state.drawSwapPending)return;
 if(state.tutorialActive&&state.tutorialStep>1)return;
 if(cardDragSession)return;
 const card=event.target.closest('[data-drag-kind="hand"],[data-drag-kind="field"]');if(!card)return;
 const type=card.dataset.dragKind;
 cardDragSession={type,source:card,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,
  fromIndex:Number(type==="hand"?card.dataset.handIndex:card.dataset.fieldIndex),cardId:card.dataset.card,
  destination:null,previewIndex:-1,active:false};
 cardDragSession.boardCenters=cardDragCenters(".field-card-visual",type==="field"?cardDragSession.fromIndex:-1,"fieldIndex");
 cardDragSession.handCenters=cardDragCenters(".hand-card",type==="hand"?cardDragSession.fromIndex:-1,"handIndex");
});
window.addEventListener("pointermove",moveCardPointerDrag,{passive:false});
window.addEventListener("pointerup",event=>finishCardPointerDrag(event,false));
window.addEventListener("pointercancel",event=>finishCardPointerDrag(event,true));
window.addEventListener("resize",()=>{if(state.tutorialActive)applyTutorialSpotlight();applyHandFanLayout();});
$("brand-home").addEventListener("click",event=>{event.preventDefault();if(state.phase==="menu"||state.tutorialActive)return;restartRun();});
render();
