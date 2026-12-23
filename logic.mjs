// Regras do Random TWOW, separadas da interface para facilitar testes.
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
export const TERRAIN = Object.freeze({
  forest: [6, 7, 8, 10, 16, 17, 21],
  mountain: [2, 3, 9, 11, 13, 18, 19],
  water: [1, 4, 5, 12, 14, 15, 20],
  harbor: [1, 5, 6, 9, 12, 13],
  all: range(21)
});
export const SKELLIGE_TOKENS = Object.freeze([19, 20, 21]);

// Os locais extras entram no respectivo terreno, nos sorteios gerais e nos Portos.
export function terrainPool(terrain, options = {}) {
  const pool = TERRAIN[terrain];
  if (!pool) throw new Error('Terreno desconhecido: ' + terrain);
  if (terrain === 'harbor') return options.skellige === true ? [...pool, ...SKELLIGE_TOKENS] : [];
  return options.skellige === true ? [...pool] : pool.filter(id => !SKELLIGE_TOKENS.includes(id));
}
const locations = [
  '', 'Kaer Seren', 'Hengfors', 'Kaer Morhen', 'Ban Ard', 'Cidaris',
  'Novigrad', 'Vizima', 'Vengerberg', 'Cintra', 'Haern Caduch',
  'Beauclair', 'Glenmore', 'Doldeth', 'Loc Ichaer', 'Gorthur Gvaed',
  'Dhuwood', 'Stygga', 'Ard Modron', 'Ard Skellig', 'Ilha das Brumas', 'Eyna'
];
const token = (id) => ({ id, src: './token/' + id + '.webp', name: locations[id], type: 'Local' });
export const WITCHER_EXTRAS = Object.freeze([
  Object.freeze({ key: 'ciri', id: 6, label: 'Ciri', src: './witchers/6.webp' }),
  Object.freeze({ key: 'manticore', id: 7, label: 'Mantícora', src: './witchers/7.webp' })
]);
const witcher = (id) => ({ id, src: './witchers/' + id + '.webp', name: WITCHER_EXTRAS.find(extra => extra.id === id)?.label || 'Bruxo', type: 'Personagem', detail: 'Ficha ' + id });

// A seleção das duas expansões nunca altera as fichas 1–5 nem os outros baralhos.
export function witcherPool(options = {}) {
  return [...range(5), ...WITCHER_EXTRAS.filter(extra => options[extra.key] === true).map(extra => extra.id)];
}
// A ficha do Troll de Pedra pertence exclusivamente ao baralho de nível III.
export const STONE_TROLL = Object.freeze({ id: 6, level: 3, key: 'stoneTroll', label: 'Troll de Pedra', src: './monster/3/6.webp' });
export function monsterPool(level, options = {}) {
  const pool = ACTIONS['monster' + level]?.pool;
  if (!pool) throw new Error('Nível de monstro desconhecido: ' + level);
  return level === STONE_TROLL.level && options.stoneTroll === false
    ? pool.filter(id => id !== STONE_TROLL.id) : [...pool];
}
export function resultAllowed(item, options = {}) {
  if (item.src === STONE_TROLL.src) return options.stoneTroll !== false;
  const extra = WITCHER_EXTRAS.find(entry => item.src === entry.src);
  if (extra) return options[extra.key] === true;
  if (SKELLIGE_TOKENS.some(id => item.src === './token/' + id + '.webp')) return options.skellige === true;
  return true;
}
const mage = (id) => ({ id, src: './mages/' + id + '.webp', name: 'Mago', type: 'Personagem', detail: 'Ficha ' + id });
const beast = (level, id) => ({ id, src: './monster/' + level + '/' + id + '.webp', name: level === STONE_TROLL.level && id === STONE_TROLL.id ? STONE_TROLL.label : 'Monstro', type: 'Nível ' + level, detail: 'Ficha ' + id });
const attack = (id) => ({ id, src: './monster/' + id + '.webp', name: 'Ataque', type: 'Combate', detail: 'Ficha ' + id });
const tavern = () => ({ id: 0, src: './token/tavern.webp', name: 'Taverna', type: 'Local' });

export const GROUPS = [
  { id: 'personagens', title: 'Personagens', subtitle: 'Seleção de bruxos e magos', actions: [
    { id: 'witchers', label: 'Bruxos', hint: 'Escolher personagem', image: './witchers/0.webp', slots: 2, pool: range(7), make: witcher, unique: true },
    { id: 'mages', label: 'Magos', hint: 'Escolher personagem', image: './mages/0.webp', slots: 2, pool: range(5), make: mage, unique: true },
  ] },
  { id: 'monstros', title: 'Monstros', subtitle: 'Caçadas e combate', actions: [
    ...[10, 12, 7].map((n, i) => ({ id: 'monster' + (i + 1), label: 'Nível ' + ['I','II','III'][i], hint: 'Escolher terreno', image: './monster/' + (i + 1) + '/level' + (i + 1) + 'Backside.webp', slots: 2, monsterLevel: i + 1, pool: range(n) })),
    { id: 'attack', label: 'Ataque', hint: '1 ficha', image: './monster/monster.webp', slots: 1, pool: range(2), make: attack },
  ] },
  { id: 'exploracao', title: 'Exploração', subtitle: 'Destinos por tipo de terreno', actions: [
    { id: 'forest', label: 'Floresta', hint: '1 local', image: './token/forest.webp', slots: 1, pool: TERRAIN.forest, make: token },
    { id: 'mountain', label: 'Montanha', hint: '1 local', image: './token/mountain.webp', slots: 1, pool: TERRAIN.mountain, make: token },
    { id: 'water', label: 'Água', hint: '1 local', image: './token/water.webp', slots: 1, pool: TERRAIN.water, make: token },
  ] },
  { id: 'eventos', title: 'Eventos e viagens', subtitle: 'Rotas e encontros especiais', actions: [
    { id: 'carpeado', label: 'Carpeado', hint: '2 locais', image: './token/carpeado.webp', slots: 2, pool: TERRAIN.all, make: token, unique: true },
    { id: 'harbor', label: 'Portos', hint: '3 locais', image: './token/boat.webp', slots: 3, pool: TERRAIN.harbor, make: token, unique: true },
    { id: 'wild', label: 'Caçada Selvagem', hint: '3 fichas · jogadores + Taverna', image: './token/wildhunt.webp', slots: 3, wild: true },
  ] }
];
export const ACTIONS = Object.fromEntries(GROUPS.flatMap(group => group.actions.map(action => [action.id, action])));
export const MONSTER_TERRAINS = Object.freeze(['forest', 'water', 'mountain']);

// O filtro vale exclusivamente para o local do sorteio de monstros.
export function monsterTerrainFor(actionId, terrain) {
  return ACTIONS[actionId]?.monsterLevel && MONSTER_TERRAINS.includes(terrain) ? terrain : 'all';
}
const pick = (pool, rng) => pool[Math.floor(rng() * pool.length)];
// Cada personagem efetivamente atribuído tem o mesmo peso da Taverna.
// As ofertas pendentes e as classes habilitadas não fazem parte deste sorteio.
export function wildPool(options = {}) {
  const pool = [];
  const used = new Set();
  const players = Array.isArray(options.players) ? options.players : [];
  players.forEach((player, index) => {
    if (!player || typeof player.character !== 'string' || used.has(player.character)) return;
    const match = /^(witcher-([1-7])|mage-([1-5]))$/.exec(player.character);
    if (!match) return;
    const character = match[2] ? witcher(Number(match[2])) : mage(Number(match[3]));
    const name = typeof player.name === 'string' ? player.name.trim() : '';
    used.add(player.character);
    pool.push({ ...character, characterId: player.character, name: name || 'Jogador ' + (index + 1), type: character.name, playerNumber: Object.hasOwn(player, 'playerNumber') ? player.playerNumber : name ? null : index + 1 });
  });
  return [...pool, tavern()];
}

// Atualiza rótulos quando nomes mudam e invalida resultados de quem saiu da mesa.
export function reconcileWildResults(items, options = {}) {
  const pool = new Map(wildPool(options).map(item => [item.src, item]));
  return items.every(item => pool.has(item.src)) ? items.map(item => pool.get(item.src)) : null;
}
function wildDraw(rng, options) {
  return pick(wildPool(options), rng);
}
function slotDraw(action, index, previous, rng, options) {
  if (action.wild) return wildDraw(rng, options);
  if (action.monsterLevel) {
    return index === 0 ? token(pick(terrainPool(monsterTerrainFor(action.id, options.monsterTerrain), options), rng)) : beast(action.monsterLevel, pick(monsterPool(action.monsterLevel, options), rng));
  }
  const excluded = action.unique ? previous.filter((_, i) => i !== index).map(item => item.id) : [];
  let sourcePool = action.pool;
  if (action.id === 'witchers') sourcePool = witcherPool(options);
  else if (action.id === 'carpeado') sourcePool = terrainPool('all', options);
  else if (Object.hasOwn(TERRAIN, action.id)) sourcePool = terrainPool(action.id, options);
  const pool = sourcePool.filter(id => !excluded.includes(id));
  return action.make(pick(pool, rng));
}
export function draw(actionId, rng = Math.random, options = {}) {
  const action = ACTIONS[actionId];
  if (!action) throw new Error('Sorteio desconhecido: ' + actionId);
  if (actionId === 'harbor' && options.skellige !== true) throw new Error('Ative Skellige para sortear Portos.');
  const items = [];
  for (let i = 0; i < action.slots; i++) items.push(slotDraw(action, i, items, rng, options));
  return items;
}
export function rerollSlot(actionId, items, index, rng = Math.random, options = {}) {
  const action = ACTIONS[actionId];
  if (!action || items.length !== action.slots || index < 0 || index >= items.length) throw new Error('Resultado inválido');
  if (actionId === 'harbor' && options.skellige !== true) throw new Error('Ative Skellige para sortear Portos.');
  return items.map((item, i) => i === index ? slotDraw(action, index, items, rng, options) : item);
}
