/**
 * src/ai.js — Chrome Prompt API (window.LanguageModel) wrapper.
 * Node-safe: guards all browser globals behind typeof / globalThis checks.
 */

import { validate, sanitise, NEIGHBORHOODS, deriveId } from './model.js';

// ─── Prompts ──────────────────────────────────────────────────────────────────

const SYSTEM_PROMPT =
  'You are a 1990s GeoCities page author. You write in an enthusiastic, campy, ' +
  'era-authentic style. Reply ONLY with valid JSON matching the schema below. ' +
  'Do not include markdown fences, comments, or any text outside the JSON object.';

/**
 * Build the user prompt from description and neighborhood.
 * @param {string} description
 * @param {string} neighborhood
 * @returns {string}
 */
function buildUserPrompt(description, neighborhood) {
  return `Neighborhood: ${neighborhood}
Page description: ${description}

Generate the following fields as a JSON object:
{
  "title":       string (max 80 chars, spooky GeoCities title),
  "welcome":     string (max 280 chars, enthusiastic welcome message),
  "aboutMe":     string (max 500 chars, first-person about-me section),
  "links":       array of 3-5 objects { "label": string, "url": "https://..." },
  "marqueeText": string (max 140 chars, scrolling marquee message)
}`;
}

/**
 * JSON schema object used as responseConstraint for the Chrome Prompt API.
 */
const RESPONSE_SCHEMA = {
  type: 'object',
  required: ['title', 'welcome', 'aboutMe', 'links', 'marqueeText'],
  additionalProperties: false,
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 80 },
    welcome: { type: 'string', minLength: 1, maxLength: 280 },
    aboutMe: { type: 'string', minLength: 1, maxLength: 500 },
    marqueeText: { type: 'string', minLength: 1, maxLength: 140 },
    links: {
      type: 'array',
      minItems: 3,
      maxItems: 8,
      items: {
        type: 'object',
        required: ['label', 'url'],
        properties: {
          label: { type: 'string', minLength: 1, maxLength: 80 },
          url: { type: 'string', pattern: '^https?://' },
        },
      },
    },
  },
};

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Check whether the Chrome built-in Prompt API is available and ready.
 * Returns false in Node.js or when the API is absent.
 * @returns {Promise<boolean>}
 */
export async function isAIAvailable() {
  const LM = globalThis.LanguageModel;
  if (!LM || typeof LM.availability !== 'function') {
    return false;
  }
  try {
    const avail = await LM.availability();
    // Accept both 'readily' (older Chrome) and 'available' (current Chrome)
    return avail === 'readily' || avail === 'available';
  } catch {
    return false;
  }
}

/**
 * Attempt to generate a PageModel using the Chrome built-in Prompt API.
 * Returns null if the API is unavailable; also returns null on internal
 * API errors (parse failure, schema mismatch) so the caller can fall back.
 * @param {string} description
 * @param {string} neighborhood
 * @returns {Promise<object | null>}  PageModel or null
 */
export async function generateWithAI(description, neighborhood) {
  const LM = globalThis.LanguageModel;
  if (!LM || typeof LM.availability !== 'function') {
    return null;
  }

  // Step 1: availability check
  let avail;
  try {
    avail = await LM.availability();
  } catch {
    return null;
  }
  if (avail !== 'readily' && avail !== 'available') {
    return null;
  }

  // Step 2: create session with system prompt
  let session;
  try {
    session = await LM.create({
      initialPrompts: [
        { role: 'system', content: SYSTEM_PROMPT },
      ],
    });
  } catch {
    return null;
  }

  // Step 3: prompt with response constraint
  let responseText;
  try {
    responseText = await session.prompt(
      buildUserPrompt(description, neighborhood),
      { responseConstraint: RESPONSE_SCHEMA },
    );
  } catch {
    return null;
  } finally {
    // Clean up the session if it has a destroy method
    try { session.destroy?.(); } catch { /* ignore */ }
  }

  // Step 4: parse JSON
  let parsed;
  try {
    parsed = JSON.parse(responseText);
  } catch {
    return null;
  }

  // Step 5: graft the AI partial response into a full PageModel
  const id = deriveId(description, neighborhood);
  const raw = {
    id,
    neighborhood,
    title: parsed.title ?? '',
    welcome: parsed.welcome ?? '',
    aboutMe: parsed.aboutMe ?? '',
    links: parsed.links ?? [],
    marqueeText: parsed.marqueeText ?? '',
    webringSeed: Math.abs(id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)),
    widgets: {
      guestbook: true,
      hitCounter: true,
      webring: true,
      marquee: true,
      blink: true,
      chiptune: false,
    },
  };

  // Step 6: validate
  const result = validate(raw);
  if (!result.ok) {
    return null;
  }

  // Step 7: sanitise and return
  return sanitise(result.model);
}
