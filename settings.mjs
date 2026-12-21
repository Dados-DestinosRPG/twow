// Preferências locais, versionadas e independentes do cache do PWA.
import { ACTIONS, GROUPS, WITCHER_EXTRAS } from './logic.mjs';
import { emptyDraft, normalizeDraft } from './draft.mjs';
import { normalizeHistory } from './history.mjs';
import { DEFAULT_LOCALE, normalizeLocale } from './i18n.mjs';

export const STORAGE_KEY = 'random-twow.settings.v1';
export const MIN_PLAYERS = 1;
export const MAX_PLAYERS = 5;
export const MAX_NAME = 40;

// A central continua com todos os doze sorteios. Apenas personagens e eventos
// fazem parte da configuração; combate e exploração são permanentes.
export const CONFIGURABLE_GROUPS = GROUPS
  .filter(group => group.id === 'personagens' || group.id === 'eventos')
  .map(group => ({ ...group, actions: group.actions.filter(action => action.id !== 'harbor') }));
export const CONFIGURABLE_ACTION_IDS = CONFIGURABLE_GROUPS.flatMap(group => group.actions.map(action => action.id));
export const REQUIRED_ACTION_IDS = Object.keys(ACTIONS).filter(id => id !== 'harbor' && !CONFIGURABLE_ACTION_IDS.includes(id));

export function isFeatureEnabled(settings, id) {
  if (id === 'harbor') return settings.extras.skellige === true;
  return REQUIRED_ACTION_IDS.includes(id) || Boolean(settings.enabled[id]);
}

const characterSet = [
  ...Array.from({ length: 7 }, (_, i) => ({ id: 'witcher-' + (i + 1), label: WITCHER_EXTRAS.find(extra => extra.id === i + 1)?.label || 'Bruxo · Ficha ' + (i + 1), src: './witchers/' + (i + 1) + '.webp' })),
  ...Array.from({ length: 5 }, (_, i) => ({ id: 'mage-' + (i + 1), label: 'Mago · Ficha ' + (i + 1), src: './mages/' + (i + 1) + '.webp' }))
];
export const CHARACTERS = characterSet;
export const CHARACTER_BY_ID = Object.fromEntries(characterSet.map(character => [character.id, character]));

export function defaultSettings() {
  return { version: 1, players: [{ name: '', character: '' }], enabled: Object.fromEntries(Object.keys(ACTIONS).map(id => [id, id !== 'harbor'])), extras: { ciri: false, manticore: false, skellige: false, stoneTroll: true }, draft: emptyDraft(), history: [], locale: DEFAULT_LOCALE };
}

export function normalizeSettings(value) {
  const fresh = defaultSettings();
  if (!value || typeof value !== 'object' || value.version !== 1) return fresh;
  if (Array.isArray(value.players)) {
    const used = new Set();
    fresh.players = value.players.filter(player => player && typeof player === 'object').slice(0, MAX_PLAYERS).map(player => {
      const name = typeof player.name === 'string' ? player.name.slice(0, MAX_NAME) : '';
      let character = typeof player.character === 'string' && Object.hasOwn(CHARACTER_BY_ID, player.character) ? player.character : '';
      if (character && used.has(character)) character = '';
      if (character) used.add(character);
      return { name, character };
    });
  }
  for (const id of CONFIGURABLE_ACTION_IDS) {
    if (typeof value.enabled?.[id] === 'boolean') fresh.enabled[id] = value.enabled[id];
  }
  if (fresh.players.length < MIN_PLAYERS) fresh.players = [{ name: '', character: '' }];
  if (!fresh.enabled.witchers && !fresh.enabled.mages) fresh.enabled.witchers = true;
  for (const extra of WITCHER_EXTRAS) {
    if (typeof value.extras?.[extra.key] === 'boolean') fresh.extras[extra.key] = value.extras[extra.key];
  }
  setSkellige(fresh, value.extras?.skellige === true);
  // Versões anteriores já incluíam o Troll: mantenha a ficha até optar por excluí-la.
  if (typeof value.extras?.stoneTroll === 'boolean') fresh.extras.stoneTroll = value.extras.stoneTroll;
  fresh.draft = normalizeDraft(fresh, value.draft);
  fresh.history = normalizeHistory(value.history);
  fresh.locale = normalizeLocale(value.locale);
  return fresh;
}

export function setSkellige(settings, enabled) {
  settings.extras.skellige = Boolean(enabled);
  // Compatibilidade com as configurações salvas anteriormente.
  settings.enabled.harbor = settings.extras.skellige;
}

export function readSettings(storage) {
  if (!storage) return { settings: defaultSettings(), available: false };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) return { settings: defaultSettings(), available: true };
    try { return { settings: normalizeSettings(JSON.parse(raw)), available: true }; }
    catch { return { settings: defaultSettings(), available: true }; }
  } catch { return { settings: defaultSettings(), available: false }; }
}

export function writeSettings(storage, settings) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalizeSettings(settings)));
    return true;
  } catch { return false; }
}

// Sobrescreve somente a chave deste aplicativo; mantém o cache do PWA.
export function resetAllSettings(storage) {
  const settings = defaultSettings();
  return { settings, available: writeSettings(storage, settings) };
}

export function playerName(player, index) {
  return player.name.trim() || 'Jogador ' + (index + 1);
}

// O sorteio recebe o elenco atual, não as fichas ainda não escolhidas.
export function drawOptions(settings) {
  return { ...settings.extras, players: settings.players.map((player, index) => ({
    character: player.character, name: playerName(player, index), playerNumber: player.name.trim() ? null : index + 1
  })) };
}

export function availableCharacter(settings, index, id) {
  return id === '' || (Object.hasOwn(CHARACTER_BY_ID, id) && !settings.players.some((p, i) => i !== index && p.character === id));
}

export function enabledCount(settings) {
  return Object.keys(ACTIONS).filter(id => isFeatureEnabled(settings, id)).length;
}

export function groupState(settings, group) {
  const count = group.actions.filter(action => isFeatureEnabled(settings, action.id)).length;
  return { count, total: group.actions.length, checked: count === group.actions.length, mixed: count > 0 && count < group.actions.length };
}

export function canSetFeature(settings, id, enabled) {
  if (!Object.hasOwn(ACTIONS, id) || id === 'harbor') return false;
  if (enabled) return true;
  if (REQUIRED_ACTION_IDS.includes(id)) return false;
  if (id === 'witchers') return Boolean(settings.enabled.mages);
  if (id === 'mages') return Boolean(settings.enabled.witchers);
  return true;
}

export function setFeature(settings, id, enabled) {
  if (!canSetFeature(settings, id, enabled)) return false;
  settings.enabled[id] = Boolean(enabled);
  return true;
}

export function disableOptionalFeatures(settings) {
  setGroup(settings, 'eventos', false);
}

export function setGroup(settings, groupId, enabled) {
  const group = GROUPS.find(item => item.id === groupId);
  if (!group) return;
  // A categoria obrigatória não pode ser desativada em bloco.
  if (groupId === 'personagens' && !enabled) return;
  for (const action of group.actions) setFeature(settings, action.id, enabled);
}
