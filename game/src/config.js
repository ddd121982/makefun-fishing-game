// Golden Hour Angler — configuration: spots, species, gear and shop.
// All names, species and places are original inventions for this game.

export const VIEW = { width: 1280, height: 720 };
export const WATER_TOP = 430; // y where the water surface begins
export const BANK_TOP = 396; // y where the grassy bank begins

export const DAY_START_MIN = 360; // 06:00
export const DAY_END_MIN = 1200; // 20:00
export const MINUTES_PER_SECOND = 0.5; // 1 game minute per 2 real seconds
export const CATCH_TIME_COST_MIN = 10; // extra minutes the clock jumps after a catch

// ---- Fishing spots ---------------------------------------------------------
export const SPOTS = [
  {
    id: 'reed',
    name: 'Reed Bank',
    blurb: 'Shallow and calm. Easy fish, gentle fights.',
    depth: 'shallow',
    castMax: 34,
    biteBase: 1.0,
  },
  {
    id: 'lily',
    name: 'Lily Pads',
    blurb: 'Still water under the pads. Trout cruise here.',
    depth: 'mid',
    castMax: 42,
    biteBase: 0.9,
  },
  {
    id: 'deep',
    name: 'Deep Pool',
    blurb: 'Dark water, big shadows. The old ones live here.',
    depth: 'deep',
    castMax: 52,
    biteBase: 0.75,
  },
];

// ---- Fish species ----------------------------------------------------------
// valuePerKg: coins per kilogram. rarity: 0 common .. 3 legendary.
// active: hours (0-23) the species will bite. pull: fight strength 0..1.
// pattern: how drawFish paints it. colour: main body colour.
export const SPECIES = [
  {
    id: 'sunperch', name: 'Sunperch', spot: 'reed', rarity: 0,
    minKg: 0.2, maxKg: 0.9, valuePerKg: 6, pull: 0.25,
    active: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
    colour: '#e8a13c', belly: '#f7dc9a', pattern: 'bars',
    blurb: 'A sunny little fighter, first catch of many mornings.',
  },
  {
    id: 'silver-dace', name: 'Silver Dace', spot: 'reed', rarity: 0,
    minKg: 0.1, maxKg: 0.5, valuePerKg: 5, pull: 0.2,
    active: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
    colour: '#c9d4dc', belly: '#eef3f6', pattern: 'plain',
    blurb: 'Quick as a wink, worth a few coins and a smile.',
  },
  {
    id: 'mud-cat', name: 'Mud Cat', spot: 'reed', rarity: 1,
    minKg: 0.5, maxKg: 2.1, valuePerKg: 9, pull: 0.5,
    active: [17, 18, 19],
    colour: '#6b5b45', belly: '#a08a68', pattern: 'whiskers',
    blurb: 'Comes out when the light goes soft. Grumbles all the way in.',
  },
  {
    id: 'skygill', name: 'Skygill', spot: 'lily', rarity: 0,
    minKg: 0.3, maxKg: 1.1, valuePerKg: 8, pull: 0.35,
    active: [10, 11, 12, 13, 14, 15, 16],
    colour: '#5b8fd6', belly: '#cfe0f4', pattern: 'spots',
    blurb: 'Blue as the noon sky, hides under the lily pads.',
  },
  {
    id: 'mossback-trout', name: 'Mossback Trout', spot: 'lily', rarity: 1,
    minKg: 0.8, maxKg: 2.6, valuePerKg: 14, pull: 0.6,
    active: [6, 7, 8, 17, 18, 19],
    colour: '#7a9a5b', belly: '#d9c98f', pattern: 'spots',
    blurb: 'Green-backed and stubborn. The creek’s honest prize.',
  },
  {
    id: 'ember-koi', name: 'Ember Koi', spot: 'lily', rarity: 2,
    minKg: 1.0, maxKg: 3.1, valuePerKg: 22, pull: 0.55,
    active: [17, 18, 19],
    colour: '#e05b2a', belly: '#f6c89a', pattern: 'patches',
    blurb: 'A coal of orange in the dusk water. Rare and proud.',
  },
  {
    id: 'lantern-catfish', name: 'Lantern Catfish', spot: 'deep', rarity: 2,
    minKg: 1.5, maxKg: 4.2, valuePerKg: 26, pull: 0.8,
    active: [17, 18, 19],
    colour: '#4a4a58', belly: '#8f8fa0', pattern: 'whiskers',
    blurb: 'Its pale belly glows in the deep. Pulls like a tractor.',
  },
  {
    id: 'golden-koi', name: 'Golden Koi', spot: 'deep', rarity: 2,
    minKg: 2.0, maxKg: 5.0, valuePerKg: 34, pull: 0.7,
    active: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
    colour: '#f2c230', belly: '#fbe89a', pattern: 'patches',
    blurb: 'The creek’s gold. Old anglers say it only bites the patient.',
  },
  {
    id: 'grandfather-carp', name: 'Grandfather Carp', spot: 'deep', rarity: 3,
    minKg: 4.0, maxKg: 8.0, valuePerKg: 45, pull: 1.0,
    active: [18, 19],
    colour: '#8a6d3b', belly: '#cbb37a', pattern: 'scales',
    blurb: 'The legend of the pool. Thirty years old, and it knows every trick.',
  },
];

// ---- Gear and shop ---------------------------------------------------------
// effect keys are read by the game logic: castBonus (m), lineBonus (tension
// headroom), biteBonus (multiplier on bite rate), rareBonus (extra chance a
// hooked fish is upgraded a rarity tier), duskBonus (bite rate at dusk).
export const GEAR = {
  rods: [
    { id: 'rod-bamboo', name: 'Bamboo Rod', cost: 0, castBonus: 0, lineBonus: 0, blurb: 'Your grandfather’s rod. Honest and bendy.' },
    { id: 'rod-willow', name: 'Willow Rod', cost: 120, castBonus: 10, lineBonus: 8, blurb: 'Longer cast, stiffer spine. +10m cast, +8 line.' },
    { id: 'rod-carbon', name: 'Carbon Rod', cost: 320, castBonus: 20, lineBonus: 18, blurb: 'Feather-light, iron-strong. +20m cast, +18 line.' },
  ],
  lines: [
    { id: 'line-twine', name: 'Twine Line', cost: 0, lineBonus: 0, blurb: 'Plain twine. Mind the tension.' },
    { id: 'line-braid', name: 'Braided Line', cost: 90, lineBonus: 12, blurb: 'Braided and true. +12 line strength.' },
    { id: 'line-steel', name: 'Steel Leader', cost: 210, lineBonus: 24, blurb: 'A steel heart. +24 line strength.' },
  ],
  baits: [
    { id: 'bait-bread', name: 'Bread Crumbs', cost: 0, biteBonus: 1.0, rareBonus: 0, blurb: 'Stale bread. The fish don’t mind.' },
    { id: 'bait-wrigglers', name: 'Wrigglers', cost: 40, biteBonus: 1.5, rareBonus: 0, blurb: 'Wiggly and tempting. Bites come 50% faster.' },
    { id: 'bait-glowgrubs', name: 'Glow Grubs', cost: 110, biteBonus: 1.4, rareBonus: 0.25, blurb: 'They glow. Dusk fish can’t resist. +rare chance.' },
    { id: 'bait-goldcorn', name: 'Golden Corn', cost: 190, biteBonus: 1.2, rareBonus: 0.6, blurb: 'Koi candy. Big rare chance, slower bites.' },
  ],
  extras: [
    { id: 'extra-lantern', name: 'Storm Lantern', cost: 60, duskBonus: 1.6, blurb: 'Light for the last hour. Dusk bites come much faster.' },
    { id: 'extra-tacklebox', name: 'Tackle Box', cost: 150, biteBonus: 1.25, rareBonus: 0.15, blurb: 'Everything in its place. Bites a little faster, a little rarer.' },
  ],
};

// ---- Fight tuning ----------------------------------------------------------
export const FIGHT = {
  snapTension: 100, // tension at which the line is in danger
  snapGraceSeconds: 0.6, // how long over the line before it snaps
  slackTension: 12, // below this while the fish runs, it may slip off
  slipSeconds: 2.2, // slack time before the hook slips free
  reelRate: 7.5, // metres per second reeled at full tension factor
  baseTensionRise: 16, // tension per second while reeling, before fish pull
  tensionFall: 30, // tension per second while not reeling
  staminaDrainReel: 9, // stamina lost per second while being reeled
  staminaRegen: 4, // stamina regained per second on slack
  biteWindowSeconds: 1.4, // time to hook after a real bite
};

// ---- Colours ---------------------------------------------------------------
export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Legendary'];
export const RARITY_COLOURS = ['#cfd8dc', '#8fd694', '#6db3f2', '#f2c230'];
