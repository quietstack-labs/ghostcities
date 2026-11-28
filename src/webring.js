/**
 * src/webring.js — Webring navigation with 13 preset haunted sites.
 * No imports, no DOM.
 */

/**
 * The 13 preset haunted GhostCities ring members.
 * @type {Array<{description: string, neighborhood: string}>}
 */
export const RING = [
  { description: 'The official crypt keeper fan club of the internet', neighborhood: 'CryptValley' },
  { description: 'My collection of haunted Hollywood memorabilia', neighborhood: 'HauntedHollywood' },
  { description: 'Alien autopsy photos and Area 51 conspiracy theories', neighborhood: 'Area51-Graveyard' },
  { description: 'Sunset Cemetery ghost tours and local legends', neighborhood: 'SunsetCemetery' },
  { description: 'Ancient witch recipes and spell archives', neighborhood: 'WitchesHeartland' },
  { description: 'Vampire lore and gothic poetry corner', neighborhood: 'CryptValley' },
  { description: 'Old Hollywood monster movies tribute page', neighborhood: 'HauntedHollywood' },
  { description: 'UFO sighting reports and crop circle database', neighborhood: 'Area51-Graveyard' },
  { description: 'Moonlit graveyard photography and epitaphs', neighborhood: 'SunsetCemetery' },
  { description: 'Herbalism potions and midnight ritual guides', neighborhood: 'WitchesHeartland' },
  { description: 'Zombie apocalypse survival tips and undead lore', neighborhood: 'CryptValley' },
  { description: 'Haunted mansion tours and paranormal investigations', neighborhood: 'HauntedHollywood' },
  { description: 'Psychic hotline archives and tarot card readings', neighborhood: 'WitchesHeartland' },
];

/**
 * Given a webringSeed integer, return URLs for the previous and next pages
 * in the ring, plus the home URL.
 *
 * prev index = ((seed mod 13) - 1 + 13) mod 13
 * next index = ((seed mod 13) + 1 + 13) mod 13
 *
 * @param {number} seed
 * @param {string} baseUrl - e.g. 'https://user.github.io/ghostcities/'
 * @returns {{ prev: string, home: string, next: string }}
 */
export function getWebringSites(seed, baseUrl) {
  const ringSize = RING.length; // 13
  const current = ((seed % ringSize) + ringSize) % ringSize;
  const prevIndex = ((current - 1) + ringSize) % ringSize;
  const nextIndex = (current + 1) % ringSize;

  const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';

  return {
    prev: `${base}#ring/${prevIndex}`,
    home: baseUrl,
    next: `${base}#ring/${nextIndex}`,
  };
}

/**
 * Resolve a ring index to the preset site descriptor.
 * @param {number} index - 0-based ring index (wraps via modulo)
 * @returns {{ description: string, neighborhood: string }}
 */
export function resolveRing(index) {
  const ringSize = RING.length;
  const i = ((index % ringSize) + ringSize) % ringSize;
  return RING[i];
}
