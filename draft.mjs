// Seleção de personagens por jogador. Cada classe tem sua própria oferta.
import { ACTIONS, witcherPool } from './logic.mjs';

export const DRAFT_TYPES = Object.freeze(['witchers', 'mages']);
export const isDraftType = type => DRAFT_TYPES.includes(type);
export const emptyDraft = () => ({ witchers: [], mages: [] });
export const nextDraftPlayer = settings => settings.players.findIndex(player => !player.character);
const draftPrefix = type => type === 'witchers' ? 'witcher-' : 'mage-';

export function eligibleDraftCharacters(settings, type) {
  if (!isDraftType(type)) return [];
  const assigned = new Set(settings.players.map(player => player.character));
  const ids = type === 'witchers' ? witcherPool(settings.extras) : ACTIONS.mages.pool;
  return ids.map(id => draftPrefix(type) + id).filter(id => !assigned.has(id));
}

export function normalizeDraft(settings, value) {
  const draft = emptyDraft();
  for (const type of DRAFT_TYPES) {
    const allowed = eligibleDraftCharacters(settings, type);
    if (Array.isArray(value?.[type])) {
      draft[type] = [...new Set(value[type].filter(id => allowed.includes(id)))].slice(0, 2);
    }
  }
  return draft;
}

export function ensureDraftOffer(settings, type, rng = Math.random) {
  if (!isDraftType(type) || !settings.enabled[type] || nextDraftPlayer(settings) === -1) return [];
  settings.draft = normalizeDraft(settings, settings.draft);
  const offer = settings.draft[type];
  const pool = eligibleDraftCharacters(settings, type).filter(id => !offer.includes(id));
  while (offer.length < 2 && pool.length) {
    offer.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return [...offer];
}

export function selectDraftCharacter(settings, type, id, rng = Math.random) {
  const index = nextDraftPlayer(settings);
  if (!isDraftType(type) || !settings.enabled[type] || index === -1) return false;
  settings.draft = normalizeDraft(settings, settings.draft);
  const offer = settings.draft[type];
  const slot = offer.indexOf(id);
  if (slot === -1) return false;
  settings.players[index].character = id;
  offer.splice(slot, 1);
  // Preserve a posição da ficha que sobrou e reponha apenas a escolhida.
  if (nextDraftPlayer(settings) !== -1) {
    const pool = eligibleDraftCharacters(settings, type).filter(candidate => !offer.includes(candidate));
    if (pool.length) offer.splice(slot, 0, pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    ensureDraftOffer(settings, type, rng);
  }
  return true;
}

export function draftResult(type, id) {
  return { ...ACTIONS[type].make(Number(id.split('-')[1])), characterId: id };
}

export function resetDraft(settings) {
  settings.players.forEach(player => { player.character = ''; });
  settings.draft = emptyDraft();
}
