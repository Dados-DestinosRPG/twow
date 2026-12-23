import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, MONSTER_TERRAINS, monsterTerrainFor, terrainPool, monsterPool, draw, rerollSlot } from '../logic.mjs';
import { displayActionLabel, translate } from '../i18n.mjs';
import { defaultSettings, readSettings, writeSettings } from '../settings.mjs';
import { appendHistory, normalizeHistory } from '../history.mjs';

const levels = ['monster1','monster2','monster3'];
const atPosition = (i,length) => () => (i + .5) / length;

test('Nove combinações de nível e terreno usam exatamente os locais e monstros permitidos', () => {
  for (const skellige of [false,true]) for (const stoneTroll of [false,true]) {
    for (const actionId of levels) for (const terrain of MONSTER_TERRAINS) {
      const options = {skellige,stoneTroll,monsterTerrain:terrain};
      const locations = terrainPool(terrain,options);
      const monsters = monsterPool(ACTIONS[actionId].monsterLevel,options);
      const level = ACTIONS[actionId].monsterLevel;
      const source = draw(actionId,()=>0,options);
      for (const [i,id] of locations.entries()) {
        const rng = atPosition(i,locations.length);
        assert.equal(draw(actionId,rng,options)[0].src,'./token/'+id+'.webp');
        const repeated = rerollSlot(actionId,source,0,rng,options);
        assert.equal(repeated[0].id,id);
        assert.deepEqual(repeated[1],source[1]);
      }
      for (const [i,id] of monsters.entries()) {
        const rng = atPosition(i,monsters.length);
        assert.equal(draw(actionId,rng,options)[1].src,'./monster/'+level+'/'+id+'.webp');
        const repeated = rerollSlot(actionId,source,1,rng,options);
        assert.equal(repeated[1].id,id);
        assert.deepEqual(repeated[0],source[0]);
      }
    }
  }
});

test('Atalhos gerais mantêm todos os locais, sem herdar o filtro', () => {
  for (const skellige of [false,true]) for (const actionId of levels) {
    const locations = terrainPool('all',{skellige});
    for (const [i,id] of locations.entries()) {
      const rng = atPosition(i,locations.length);
      assert.equal(draw(actionId,rng,{skellige})[0].id,id);
      assert.equal(draw(actionId,rng,{skellige,monsterTerrain:'all'})[0].id,id);
      assert.equal(rerollSlot(actionId,draw(actionId,()=>0,{skellige}),0,rng,{skellige})[0].id,id);
    }
  }
});

test('Filtro não altera outras ações e valores desconhecidos retornam ao sorteio geral', () => {
  for (const id of Object.keys(ACTIONS).filter(id => !levels.includes(id))) {
    const options = {skellige:true};
    assert.equal(monsterTerrainFor(id,'forest'),'all');
    assert.deepEqual(draw(id,()=>.7,{...options,monsterTerrain:'forest'}),draw(id,()=>.7,options));
  }
  for (const terrain of [undefined,null,'harbor','inexistente',19]) {
    assert.equal(monsterTerrainFor('monster1',terrain),'all');
    assert.deepEqual(draw('monster1',()=>0,{monsterTerrain:terrain}),draw('monster1',()=>0));
  }
});

test('Histórico conserva filtro de terreno, nível e tipo de repetição após reabrir o app', () => {
  const s = defaultSettings();
  const actionId = 'monster3', monsterTerrain = 'water';
  const options = {monsterTerrain,skellige:true,stoneTroll:false};
  const items = draw(actionId,()=>0,options);
  appendHistory(s,{actionId,monsterTerrain,kind:'draw',items},100);
  appendHistory(s,{actionId,monsterTerrain,kind:'slot',items:rerollSlot(actionId,items,0,()=>.99,options),slot:0},101);
  appendHistory(s,{actionId,monsterTerrain,kind:'reroll',items:draw(actionId,()=>.99,options)},102);
  appendHistory(s,{actionId,kind:'draw',items:draw(actionId,()=>0)},103);
  let raw;
  const storage = {setItem:(_,value)=>raw=value,getItem:()=>raw};
  assert.equal(writeSettings(storage,s),true);
  const history = readSettings(storage).settings.history;
  assert.deepEqual(history,s.history);
  assert.deepEqual(history.map(entry=>entry.monsterTerrain),[undefined,'water','water','water']);
  assert.equal(history[2].slot,0);
  assert.equal(history[2].items[0].src,'./token/20.webp');
  assert.equal(history[2].items[1].src,history[3].items[1].src);
  assert.equal(normalizeHistory([{...history[1],monsterTerrain:'port'}])[0].monsterTerrain,undefined);
  assert.equal(normalizeHistory([{...history[1],actionId:'forest',monsterTerrain:'forest'}])[0].monsterTerrain,undefined);
});

test('Títulos de resultado e histórico indicam nível e terreno em ambos os idiomas', () => {
  assert.equal(displayActionLabel('monster1','pt-BR','forest'),'Nível I · Floresta');
  assert.equal(displayActionLabel('monster2','en-US','water'),'Level II · Water');
  assert.equal(displayActionLabel('monster3','en-US','mountain'),'Level III · Mountain');
  assert.equal(displayActionLabel('monster3','en-US','all'),'Level III');
  assert.equal(displayActionLabel(null,'en-US','forest'),'Result');
  assert.equal(translate('en-US','Escolher terreno'),'Choose terrain');
  assert.equal(translate('en-US','Escolher terreno para {label}',{label:'Level I'}),'Choose terrain for Level I');
  assert.equal(translate('en-US','Monstros · {level}',{level:'Level II'}),'Monsters · Level II');
  assert.equal(translate('en-US','Todos os locais'),'All locations');
});
