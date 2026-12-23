// Registro imutável dos resultados exibidos, salvo junto com as preferências.
import { ACTIONS, monsterTerrainFor } from './logic.mjs';

export const HISTORY_LIMIT = 1000;
const HISTORY_KINDS = new Set(['draw', 'reroll', 'slot', 'offer', 'choice']);
const historyText = value => typeof value === 'string' ? value.slice(0, 80) : '';
const historyAsset = /^\.\/(?:witchers\/[1-7]|mages\/[1-5]|token\/(?:[1-9]|1[0-9]|2[01]|tavern)|monster\/[12]|monster\/1\/(?:[1-9]|10)|monster\/2\/(?:[1-9]|1[012])|monster\/3\/[1-7])\.webp$/;

function historyItem(item) {
  if (!item || typeof item.src !== 'string' || !historyAsset.test(item.src) || !historyText(item.name)) return null;
  return { src: item.src, name: historyText(item.name), type: historyText(item.type), detail: historyText(item.detail), ...(item.playerNumber === null || (Number.isInteger(item.playerNumber) && item.playerNumber >= 1 && item.playerNumber <= 5) ? { playerNumber: item.playerNumber } : {}) };
}

function normalizeHistoryEntry(entry) {
  if (!entry || typeof entry.actionId !== 'string' || !Object.hasOwn(ACTIONS, entry.actionId) || !HISTORY_KINDS.has(entry.kind) ||
      !Number.isFinite(entry.at) || entry.at < 0 || entry.at > 8640000000000000 || !Array.isArray(entry.items)) return null;
  const items = entry.items.slice(0, 3).map(historyItem);
  if (!items.length || items.some(item => !item)) return null;
  if (entry.kind === 'slot' && (!Number.isInteger(entry.slot) || entry.slot < 0 || entry.slot >= items.length)) return null;
  const terrain = monsterTerrainFor(entry.actionId, entry.monsterTerrain);
  return {
    actionId: entry.actionId, kind: entry.kind, at: entry.at, items,
    ...(terrain !== 'all' ? { monsterTerrain: terrain } : {}),
    ...(entry.kind === 'slot' ? { slot: entry.slot } : {}),
    ...(['offer', 'choice'].includes(entry.kind) && historyText(entry.player) ? { player: historyText(entry.player), ...(entry.playerNumber === null || (Number.isInteger(entry.playerNumber) && entry.playerNumber >= 1 && entry.playerNumber <= 5) ? {playerNumber:entry.playerNumber} : {}) } : {})
  };
}

export function normalizeHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, HISTORY_LIMIT).map(normalizeHistoryEntry).filter(Boolean);
}

export function appendHistory(settings, event, at = Date.now()) {
  const entry = normalizeHistoryEntry({ ...event, at });
  if (!entry) return false;
  settings.history = [entry, ...(settings.history || [])].slice(0, HISTORY_LIMIT);
  return true;
}

// Uma oferta já apresentada não vira novo evento apenas por ser reaberta.
export function appendOfferHistory(settings, actionId, previous, offer, player, at = Date.now(), playerNumber) {
  if (!offer.some(item => !previous.includes(item.characterId))) return false;
  return appendHistory(settings, { actionId, kind: 'offer', items: offer, player, playerNumber }, at);
}
