import test from 'node:test';
import assert from 'node:assert/strict';
import { STORAGE_KEY, MIN_PLAYERS, MAX_PLAYERS, defaultSettings, normalizeSettings, readSettings, writeSettings, playerName, availableCharacter, enabledCount, groupState, setGroup, setFeature, canSetFeature, disableOptionalFeatures, CHARACTERS, CONFIGURABLE_GROUPS, CONFIGURABLE_ACTION_IDS, REQUIRED_ACTION_IDS, isFeatureEnabled, setSkellige } from '../settings.mjs';
import { GROUPS, ACTIONS } from '../logic.mjs';
import { existsSync } from 'node:fs';

function fakeStorage() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
}

test('Novas instalações mantêm Portos desabilitado até ativar Skellige', () => {
  const settings = defaultSettings();
  assert.equal(enabledCount(settings), Object.keys(ACTIONS).length-1);
  assert.equal(isFeatureEnabled(settings,'harbor'),false);
  assert.deepEqual(settings.players, [{name:"",character:""}]);
  assert.deepEqual(settings.extras, {ciri:false,manticore:false,skellige:false,stoneTroll:true});
});

test('Jogadores, nomes, personagens e funções são restaurados após reabertura', () => {
  const storage = fakeStorage();
  const settings = defaultSettings();
  settings.players = [{ name: 'Pedro', character: 'witcher-1' }, { name: 'Ana', character: 'mage-4' }];
  settings.enabled.mages = false;
  settings.extras.ciri = true;
  settings.extras.manticore = false;
  setSkellige(settings,true);
  setGroup(settings, 'eventos', false);
  assert.equal(writeSettings(storage, settings), true);
  assert.deepEqual(readSettings(storage), { settings, available: true });
  assert.ok(storage.getItem(STORAGE_KEY).includes('Pedro'));
});

test('Configurações antigas ou inválidas recebem padrões seguros', () => {
  const storage = fakeStorage();
  storage.setItem(STORAGE_KEY, '{dados quebrados');
  assert.deepEqual(readSettings(storage).settings, defaultSettings());
  assert.deepEqual(normalizeSettings({ version: 99, players: ['intruso'] }), defaultSettings());
  const normalized = normalizeSettings({ version: 1, players: [
    { name: 'X'.repeat(100), character: 'witcher-1' },
    { name: 'Outro', character: 'witcher-1' },
    { name: 123, character: 'inexistente' }, null
  ], enabled: { witchers: false, mages: 'false', attack: true, invenção: false } });
  assert.equal(normalized.players[0].name.length, 40);
  assert.equal(normalized.players[1].character, '');
  assert.deepEqual(normalized.players[2], {name: '', character: ''});
  assert.equal(normalized.enabled.witchers, false);
  assert.equal(normalized.enabled.mages, true);
  assert.ok(!Object.hasOwn(normalized.enabled, 'invenção'));
  assert.equal(normalizeSettings({ version:1, players:Array.from({length:MAX_PLAYERS+1},()=>({name:'',character:''})) }).players.length, MAX_PLAYERS);
});

test('Armazenamento bloqueado não impede o uso do aplicativo', () => {
  const storage = {getItem(){throw Error('bloqueado')},setItem(){throw Error('cheio')}};
  assert.equal(readSettings(storage).available,false);
  assert.equal(writeSettings(storage,defaultSettings()),false);
  assert.equal(readSettings(null).available,false);
});

test('Categoria parcial, toda ativada, toda desativada e todas as funções', () => {
  const s = defaultSettings();
  const g = CONFIGURABLE_GROUPS.find(g => g.id === 'eventos');
  assert.deepEqual(groupState(s,g), {count:2,total:2,checked:true,mixed:false});
  setFeature(s,'wild',false);
  assert.deepEqual(groupState(s,g), {count:1,total:2,checked:false,mixed:true});
  setGroup(s,g.id,false);
  assert.deepEqual(groupState(s,g), {count:0,total:2,checked:false,mixed:false});
  for(const group of GROUPS) setGroup(s,group.id,false);
  assert.equal(enabledCount(s),9);
  assert.equal(s.enabled.witchers,true);
  assert.equal(s.enabled.mages,true);
  for(const group of GROUPS) setGroup(s,group.id,true);
  assert.equal(enabledCount(s),11);
});

test('Fichas existentes não podem ser atribuídas em duplicidade', () => {
  const s = defaultSettings();
  s.players = [{name:'',character:'mage-1'},{name:'Ana',character:''}];
  assert.equal(playerName(s.players[0],0),'Jogador 1');
  assert.equal(availableCharacter(s,1,'mage-1'),false);
  assert.equal(availableCharacter(s,0,'mage-1'),true);
  assert.equal(availableCharacter(s,1,'witcher-7'),true);
  assert.equal(availableCharacter(s,1,''),true);
  assert.equal(availableCharacter(s,1,'foo'),false);
  assert.equal(CHARACTERS.length,12);
  for(const character of CHARACTERS) assert.ok(existsSync(new URL('../'+character.src.slice(2),import.meta.url)));
});

test('É impossível desativar simultaneamente Bruxos e Magos', () => {
  const s = defaultSettings();
  assert.equal(setFeature(s,'witchers',false),true);
  assert.equal(canSetFeature(s,'mages',false),false);
  assert.equal(setFeature(s,'mages',false),false);
  assert.equal(s.enabled.mages,true);
  disableOptionalFeatures(s);
  assert.equal(enabledCount(s),8);
  assert.equal(s.enabled.mages,true);
  setGroup(s,'personagens',false);
  assert.equal(s.enabled.mages,true);
  setFeature(s,'witchers',true);
  setFeature(s,'mages',false);
  assert.equal(setFeature(s,'witchers',false),false);
});

test('Preferências antigas respeitam o limite de 1 a 5 e mantêm ao menos um grupo de personagens', () => {
  const legacy = normalizeSettings({version:1,players: [],enabled:{witchers:false,mages:false}});
  assert.equal(legacy.players.length, MIN_PLAYERS);
  assert.equal(legacy.enabled.witchers,true);
  assert.equal(legacy.enabled.mages,false);
  assert.deepEqual(legacy.extras, {ciri:false,manticore:false,skellige:false,stoneTroll:true});
  const players=Array.from({length:8},(_,i)=>({name:'Jogador '+(i+1),character:''}));
  const capped=normalizeSettings({version:1,players,enabled:{witchers:false,mages:true},extras:{ciri:true,manticore:true}});
  assert.equal(capped.players.length,5);
  assert.deepEqual(capped.players,players.slice(0,5));
  assert.equal(capped.enabled.witchers,false);
  assert.equal(capped.enabled.mages,true);
  assert.deepEqual(capped.extras,{ciri:true,manticore:true,skellige:false,stoneTroll:true});
  assert.equal(MAX_PLAYERS,5);
  assert.equal(MIN_PLAYERS,1);
});

test('Combate e exploração permanecem ativos e não integram as opções do menu', () => {
  assert.deepEqual(CONFIGURABLE_GROUPS.map(g=>g.id),['personagens','eventos']);
  assert.deepEqual(CONFIGURABLE_ACTION_IDS,['witchers','mages','carpeado','wild']);
  assert.deepEqual(REQUIRED_ACTION_IDS,['monster1','monster2','monster3','attack','forest','mountain','water']);
  const s=defaultSettings();
  for (const id of REQUIRED_ACTION_IDS) {
    assert.equal(setFeature(s,id,false),false);
    assert.equal(s.enabled[id],true);
    // Mesmo uma preferência bruta inválida não oculta os sorteios fixos.
    s.enabled[id]=false;
    assert.equal(isFeatureEnabled(s,id),true);
  }
  setGroup(s,'monstros',false);
  setGroup(s,'exploracao',false);
  disableOptionalFeatures(s);
  const migrated=normalizeSettings(s);
  for(const id of REQUIRED_ACTION_IDS) assert.equal(migrated.enabled[id],true);
  assert.equal(migrated.enabled.wild,false);
  assert.equal(migrated.enabled.harbor,false);
  assert.equal(migrated.enabled.carpeado,false);
  assert.equal(enabledCount(migrated),9);
});

test('Preferências de versões anteriores reativam as sete funções fixas e conservam jogadores e extras', () => {
  const storage=fakeStorage();
  const settings=defaultSettings();
  settings.players=[{name:'Jogador teste',character:'witcher-6'}];
  settings.extras.ciri=true;
  settings.enabled.mages=false;
  settings.enabled.wild=false;
  for(const id of REQUIRED_ACTION_IDS) settings.enabled[id]=false;
  storage.setItem(STORAGE_KEY,JSON.stringify(settings));
  const {settings: restored}=readSettings(storage);
  for(const id of REQUIRED_ACTION_IDS) assert.equal(restored.enabled[id],true);
  assert.deepEqual(restored.players,settings.players);
  assert.deepEqual(restored.extras,settings.extras);
  assert.equal(restored.enabled.mages,false);
  assert.equal(restored.enabled.wild,false);
});

test('Skellige é o único controle de Portos, permanece independente das outras funções e persiste', () => {
  const storage=fakeStorage();
  const s=defaultSettings();
  assert.equal(isFeatureEnabled(s,'harbor'),false);
  assert.equal(setFeature(s,'harbor',true),false);
  assert.equal(isFeatureEnabled(s,'harbor'),false);
  setGroup(s,'eventos',true);
  assert.equal(isFeatureEnabled(s,'harbor'),false);
  setSkellige(s,true);
  assert.equal(isFeatureEnabled(s,'harbor'),true);
  disableOptionalFeatures(s);
  assert.equal(isFeatureEnabled(s,'harbor'),true);
  assert.equal(isFeatureEnabled(s,'wild'),false);
  assert.equal(writeSettings(storage,s),true);
  const restored=readSettings(storage).settings;
  assert.equal(restored.extras.skellige,true);
  assert.equal(isFeatureEnabled(restored,'harbor'),true);
  setSkellige(restored,false);
  assert.equal(isFeatureEnabled(restored,'harbor'),false);
  assert.equal(restored.enabled.harbor,false);
  // A preferência antiga de Portos não pode ativar a expansão sem opt-in.
  const legacy=normalizeSettings({version:1,players:[],enabled:{harbor:true}});
  assert.equal(legacy.extras.skellige,false);
  assert.equal(isFeatureEnabled(legacy,'harbor'),false);
});
