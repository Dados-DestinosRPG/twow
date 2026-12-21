import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {STONE_TROLL, monsterPool, draw, rerollSlot, resultAllowed} from '../logic.mjs';
import {defaultSettings, normalizeSettings, readSettings, writeSettings, resetAllSettings, drawOptions, isFeatureEnabled} from '../settings.mjs';
import {displayResult,translate} from '../i18n.mjs';

test('Troll de Pedra aparece apenas no baralho de monstros III e somente se permitido',()=>{
  assert.equal(STONE_TROLL.src,'./monster/3/6.webp');
  assert.ok(existsSync(new URL('../monster/3/6.webp',import.meta.url)));
  assert.deepEqual(monsterPool(3,{stoneTroll:true}),[1,2,3,4,5,6,7]);
  assert.deepEqual(monsterPool(3,{stoneTroll:false}),[1,2,3,4,5,7]);
  assert.deepEqual(monsterPool(3),[1,2,3,4,5,6,7]);
  for(const level of [1,2]) assert.deepEqual(monsterPool(level,{stoneTroll:false}),monsterPool(level,{stoneTroll:true}));
  for (const enabled of [true,false]) {
    const pool=monsterPool(3,{stoneTroll:enabled});
    for(let i=0;i<pool.length;i++){
      const rng=()=> (i+.5)/pool.length;
      const items=draw('monster3',rng,{stoneTroll:enabled});
      assert.equal(items[1].id,pool[i]);
      assert.equal(rerollSlot('monster3',items,1,rng,{stoneTroll:enabled})[1].id,pool[i]);
    }
    assert.equal(pool.includes(6),enabled);
  }
});

test('A permissão valida a pasta correta, preserva demais fichas de número 6 e traduz o nome',()=>{
  const result=draw('monster3',()=>5.5/7,{stoneTroll:true})[1];
  assert.equal(result.name,'Troll de Pedra');
  assert.equal(resultAllowed(result,{stoneTroll:false}),false);
  assert.equal(resultAllowed(result,{stoneTroll:true}),true);
  for (const src of ['./monster/1/6.webp','./monster/2/6.webp','./token/6.webp']) {
    assert.equal(resultAllowed({src},{stoneTroll:false}),true);
  }
  assert.equal(displayResult(result,'en-US','monster3').name,'Rock Troll');
  assert.equal(translate('en-US','Habilitar Troll de Pedra'),'Enable Rock Troll');
});

test('A configuração migra habilitada, persiste desabilitada e é independente de expansões e funções',()=>{
  const s=defaultSettings();
  assert.equal(s.extras.stoneTroll,true);
  assert.equal(normalizeSettings({version:1,extras:{skellige:true}}).extras.stoneTroll,true);
  s.extras.stoneTroll=false;
  s.extras.skellige=true;
  const memory=new Map();
  const storage={setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)};
  assert.equal(writeSettings(storage,s),true);
  const loaded=readSettings(storage).settings;
  assert.equal(loaded.extras.stoneTroll,false);
  assert.equal(loaded.extras.skellige,true);
  assert.equal(drawOptions(loaded).stoneTroll,false);
  assert.equal(isFeatureEnabled(loaded,'monster3'),true);
  assert.equal(resetAllSettings(storage).settings.extras.stoneTroll,true);
});
