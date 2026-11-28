/**
 * src/generator.js — Deterministic offline page-copy generator.
 * Imports only rng.js and model.js (no DOM, no browser APIs).
 */

import { createRng, hashString } from './rng.js';
import { NEIGHBORHOODS, deriveId, sanitise } from './model.js';

// ─── Word Lists ───────────────────────────────────────────────────────────────

const TITLE_ADJECTIVES = [
  'Haunted', 'Cursed', 'Mysterious', 'Spooky', 'Eerie', 'Ghastly',
  'Macabre', 'Sinister', 'Wicked', 'Creepy', 'Dreadful', 'Ominous',
  'Dark', 'Grim', 'Shadowy', 'Twisted', 'Infernal', 'Phantom',
];

const TITLE_NOUNS_BY_NEIGHBORHOOD = {
  'CryptValley': ['Crypt', 'Vault', 'Tomb', 'Coffin', 'Mausoleum', 'Catacomb', 'Ossuary'],
  'HauntedHollywood': ['Studio', 'Mansion', 'Bungalow', 'Soundstage', 'Theatre', 'Lot', 'Palace'],
  'Area51-Graveyard': ['Lab', 'Bunker', 'Sector', 'Zone', 'Station', 'Outpost', 'Hangar'],
  'SunsetCemetery': ['Gate', 'Garden', 'Plot', 'Ground', 'Row', 'Stone', 'Passage'],
  'WitchesHeartland': ['Cauldron', 'Grimoire', 'Circle', 'Coven', 'Hearth', 'Grove', 'Altar'],
};

const WELCOME_PHRASES = [
  'Welcome, brave soul, to my corner of the haunted web!',
  'Greetings, traveler! You have found my humble digital abode!',
  'Enter freely and of your own free will! 🦇',
  'Welcome to my spooky little slice of cyberspace!!!',
  'You have dared to venture into my web domain! BEWARE! 👻',
  'OMG HI!!! Welcome to my totally awesome page!!!',
  'You are visitor number [INSERT COUNTER HERE]! Welcome!!!',
  '*** WELCOME TO MY HOME PAGE *** Please sign my guestbook! ***',
  'Greetings and SALUTATIONS from beyond the veil!',
  'Enter if you dare! This page is under eternal construction! 🕷️',
];

const ABOUT_TEMPLATES = [
  'Hi! My name is WebMaster and I LOVE everything spooky! This page is dedicated to all things '
    + 'creepy, crawly, and supernatural. I have been a fan of the macabre since I was just a little '
    + 'kid watching horror movies on Saturday nights. Please explore all the cool stuff I have put '
    + 'together here and don\'t forget to sign my guestbook!!!',
  'Welcome to my corner of cyberspace!!! I am a huge fan of all things dark and mysterious. '
    + 'I spend my time collecting vintage horror memorabilia, writing spooky poetry, and '
    + 'maintaining this totally rad website. Check back often because I am always adding new stuff! '
    + 'Best viewed in 800x600 resolution with Netscape Navigator 4.0!!!',
  'Hey there! You have stumbled upon my personal home page! I am obsessed with the supernatural '
    + 'and have been researching paranormal phenomena for years. On this page you will find my '
    + 'research notes, links to other cool sites, and maybe even a few surprises. '
    + 'This site is a labour of love and always a work in progress!!!',
  'GREETINGS MORTAL!!! You have entered my digital domain of darkness! I am a proud citizen '
    + 'of the haunted web and have been online since the early days of the internet. '
    + 'I love meeting fellow enthusiasts of the dark arts. Drop me an email or sign my guestbook! '
    + 'Remember: the internet is FOREVER!!!',
  'Hello and welcome! I created this page to share my passion for all things eerie and '
    + 'otherworldly. I am a self-taught HTML wizard (mostly learned from "View Source"!) '
    + 'and I am very proud of this little corner of the web. '
    + 'Feel free to use any graphics you find here — just link back to me!!!',
];

const LINK_LABELS = [
  'The Haunted Webring', 'Ghost Story Archive', 'Spooky GIFs Collection',
  'Paranormal Research Database', 'Horror Movie Reviews', 'Dark Poetry Corner',
  'Vintage Halloween Postcards', 'Monster Fan Club', 'Creepy Pasta Index',
  'Supernatural Phenomena Wiki', 'Gothic Art Gallery', 'The Undead Zone',
  'Midnight Radio', 'Occult Reference Library', 'Cryptozoology HQ',
];

// Real, still-alive corners of web history (cycled across the labels above).
const REAL_URLS = [
  'https://gifcities.org/',
  'https://www.cameronsworld.net/',
  'https://neocities.org/',
  'https://www.oocities.org/',
  'https://wiby.me/',
  'https://www.spacejam.com/1996/',
  'https://web.archive.org/',
  'https://archive.org/details/geocities',
];
const LINK_URLS = LINK_LABELS.map((_, i) => REAL_URLS[i % REAL_URLS.length]);

const MARQUEE_PHRASES = [
  '★ Welcome to my page! ★ Sign my guestbook! ★ Come back soon! ★',
  '☠ BEWARE: THIS PAGE IS UNDER CONSTRUCTION ☠ Proceed at your own risk! ☠',
  '🦇 Enter freely... and leave a little of the happiness you bring! 🦇',
  '👻 BOO! Did I scare you?! 👻 Subscribe to my newsletter!!! 👻',
  '★ Best viewed in the dark ★ With the volume turned UP ★ MWAHAHA ★',
  '🕷️ The spider waits in its web 🕷️ And so do I 🕷️ Welcome... 🕷️',
  '⚡ THIS SITE USES CUTTING-EDGE HTML TECHNOLOGY ⚡ Requires Netscape 3+ ⚡',
  '🌙 Moonrise at midnight 🌙 The dead walk among us 🌙 Visit often! 🌙',
  '💀 You have entered the zone of the unknown 💀 Turn back now... or don\'t! 💀',
  '🔮 Peer into the crystal ball 🔮 Your future lies within these pages 🔮',
];

/**
 * Pull a short subject out of a free-text description, e.g.
 * "my page about my cat who is a vampire" -> "my cat who is a vampire".
 * Pure string work so the generator stays deterministic.
 * @param {string} description
 * @returns {string}
 */
export function extractSubject(description) {
  let s = String(description ?? '').trim().replace(/\s+/g, ' ');
  s = s.replace(/^(a|my|the)?\s*(home ?page|web ?page|page|site|website|shrine|fan ?site)\s+(about|for|on|dedicated to)\s+/i, '');
  s = s.replace(/^(about|for)\s+/i, '').replace(/[.!?]+$/, '');
  s = s.replace(/\s+(tribute\s+|fan\s+)?(page|site|homepage|website)$/i, '');
  if (s.length > 48) s = s.slice(0, 48).replace(/\s+\S*$/, '') + '...';
  return s || 'the unknown';
}

const titleCase = (s) => s.replace(/\b([a-z])/g, (m) => m.toUpperCase());

// ─── Generator ───────────────────────────────────────────────────────────────

/**
 * Generate a PageModel offline using only the description and neighborhood.
 * Always produces the same output for the same inputs.
 * @param {string} description - 1–280 chars
 * @param {string} neighborhood - one of the 5 neighborhood IDs
 * @returns {object}  PageModel
 */
export function generate(description, neighborhood) {
  const rng = createRng(hashString(description + neighborhood));

  // Resolve neighborhood noun list, fall back to CryptValley
  const nounList = TITLE_NOUNS_BY_NEIGHBORHOOD[neighborhood]
    ?? TITLE_NOUNS_BY_NEIGHBORHOOD['CryptValley'];

  const title = `${rng.pick(TITLE_ADJECTIVES)} ${rng.pick(nounList)} of ${
    rng.pick(['Doom', 'Terror', 'Darkness', 'Mystery', 'Despair', 'Eternity', 'Shadows'])
  }: ${titleCase(extractSubject(description))}`;

  const subject = extractSubject(description);
  const welcome = `${rng.pick(WELCOME_PHRASES)} This shrine is dedicated to ${subject}!!!`;
  const aboutMe = `${rng.pick(ABOUT_TEMPLATES)} P.S. This whole page is about ${subject}. You have been warned.`;
  const marqueeText = `☠ ${titleCase(subject)} ☠ ${rng.pick(MARQUEE_PHRASES)}`;

  // Pick 3–5 unique links
  const linkCount = rng.nextInt(3, 5);
  const usedIndices = new Set();
  const links = [];
  while (links.length < linkCount) {
    const idx = rng.nextInt(0, LINK_LABELS.length - 1);
    if (!usedIndices.has(idx)) {
      usedIndices.add(idx);
      links.push({ label: LINK_LABELS[idx], url: LINK_URLS[idx] });
    }
  }

  const webringSeed = rng.nextInt(0, 2147483647);

  const id = deriveId(description, neighborhood);

  const model = {
    id,
    neighborhood,
    title,
    welcome,
    aboutMe,
    links,
    marqueeText,
    webringSeed,
    widgets: {
      guestbook: true,
      hitCounter: true,
      webring: true,
      marquee: true,
      blink: true,
      chiptune: false,
    },
  };

  return sanitise(model);
}
