import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ACTIONS, TERRAIN, draw, rerollSlot, witcherPool, resultAllowed, terrainPool, SKELLIGE_TOKENS } from '../logic.mjs';

const counts = {witchers: 2, mages: 2, monster1: 2, monster2: 2, monster3: 2, attack: 1, forest: 1, mountain: 1, water: 1, carpeado: 2, harbor: 3, wild: 3};
test('12 sorteios e quantidade original de fichas', () => {
  assert.deepEqual(Object.keys(ACTIONS).sort(), Object.keys(counts).sort());
  for (const [id, count] of Object.entries(counts)) {
    for (let i = 0; i < 200; i++) {
      const options = { skellige: id === 'harbor' };
      const items = draw(id, Math.random, options);
      assert.equal(items.length, count);
      for (const item of items) assert.ok(existsSync(new URL('../' + item.src.slice(2), import.meta.url)), item.src);
      if (ACTIONS[id].unique) assert.equal(new Set(items.map(i => i.id)).size, count);
      for (let index = 0; index < items.length; index++) {
        const next = rerollSlot(id, items, index, Math.random, options);
        next.forEach((item, n) => { if (n !== index) assert.deepEqual(item, items[n]); });
        if (ACTIONS[id].unique) assert.equal(new Set(next.map(i => i.id)).size, count);
      }
    }
  }
});
test('terrenos e portos respeitam as listas permitidas pela configuração', () => {
  for (const skellige of [false,true]) {
    for (const id of ['forest', 'mountain', 'water', 'harbor']) {
      if (id === 'harbor' && !skellige) continue;
      const options = {skellige};
      for (let i=0;i<300;i++) assert.ok(draw(id,Math.random,options).every(item => terrainPool(id,options).includes(item.id)));
    }
  }
});
test('ataques e monstros respeitam os intervalos de origem', () => {
  for (const rng of [() => 0, () => 0.999999999]) {
    assert.ok([1,2].includes(draw('attack',rng)[0].id));
    for (const [level,max] of [[1,10],[2,12],[3,7]]) {
      const [location,monster] = draw('monster'+level,rng);
      assert.ok(TERRAIN.all.includes(location.id));
      assert.ok(monster.id>=1 && monster.id<=max);
    }
  }
});
test('Caçada Selvagem usa os personagens atribuídos e a Taverna e permite repetições', () => {
  const options = {players:[{name:'Ana',character:'witcher-4'},{name:'Beto',character:'mage-2'}]};
  assert.ok(draw('wild', () => 0,options).every(i => i.name === 'Ana' && i.src === './witchers/4.webp'));
  assert.ok(draw('wild', () => .5,options).every(i => i.name === 'Beto' && i.src === './mages/2.webp'));
  assert.ok(draw('wild', () => .99,options).every(i => i.name === 'Taverna'));
  assert.ok(draw('wild', () => 0).every(i => i.name === 'Taverna'));
});

test('As quatro combinações das fichas opcionais filtram somente Bruxos', () => {
  const cases = [
    [{ciri:false,manticore:false},[1,2,3,4,5],[5,4]],
    [{ciri:true,manticore:false},[1,2,3,4,5,6],[6,5]],
    [{ciri:false,manticore:true},[1,2,3,4,5,7],[7,5]],
    [{ciri:true,manticore:true},[1,2,3,4,5,6,7],[7,6]]
  ];
  for(const [options,pool,expected] of cases) {
    assert.deepEqual(witcherPool(options),pool);
    assert.deepEqual(draw('witchers',()=>.999999,options).map(i=>i.id),expected);
    let items = draw('witchers',()=>0,options);
    items = rerollSlot('witchers',items,1,()=>.999999,options);
    assert.equal(items[1].id,pool.at(-1));
    assert.ok(items.every(item=>resultAllowed(item,options)));
    // A expansão sozinha nunca inclui um personagem não escolhido na Caçada.
    assert.ok(draw('wild',()=>0,options).every(item=>item.name==='Taverna'));
    assert.ok(draw('mages',()=>.999999,options).every(item=>item.id<=5));
  }
});
test('Desativar Ciri e Mantícora não exclui os IDs 6 e 7 de terrenos ou monstros', () => {
  assert.equal(resultAllowed({src:'./witchers/6.webp'},{}),false);
  assert.equal(resultAllowed({src:'./witchers/7.webp'},{}),false);
  assert.equal(resultAllowed({src:'./witchers/6.webp'},{ciri:true}),true);
  assert.equal(resultAllowed({src:'./witchers/7.webp'},{manticore:true}),true);
  for(const src of ['./token/6.webp','./token/7.webp','./monster/1/6.webp','./monster/1/7.webp']) assert.equal(resultAllowed({src},{}),true);
});

test('Skellige acrescenta somente os locais 19, 20 e 21 nos respectivos terrenos, gerais e Portos', () => {
  assert.deepEqual(SKELLIGE_TOKENS,[19,20,21]);
  for (const [type,extra] of [['mountain',19],['water',20],['forest',21]]) {
    assert.ok(!terrainPool(type).includes(extra));
    assert.deepEqual(terrainPool(type,{skellige:true}),TERRAIN[type]);
    assert.equal(draw(type,()=>.999999,{skellige:true})[0].id,extra);
    assert.notEqual(draw(type,()=>.999999)[0].id,extra);
    assert.equal(rerollSlot(type,draw(type,()=>0),0,()=>.999999,{skellige:true})[0].id,extra);
  }
  assert.deepEqual(terrainPool('all'),Array.from({length:18},(_,i)=>i+1));
  assert.deepEqual(terrainPool('all',{skellige:true}),TERRAIN.all);
  assert.deepEqual(terrainPool('harbor'),[]);
  assert.deepEqual(terrainPool('harbor',{skellige:true}),[...TERRAIN.harbor,19,20,21]);
  assert.deepEqual(draw('harbor',()=>.999999,{skellige:true}).map(i=>i.id),[21,20,19]);
  const ports=draw('harbor',()=>0,{skellige:true});
  assert.equal(rerollSlot('harbor',ports,0,()=>.999999,{skellige:true})[0].id,21);
  assert.throws(()=>draw('harbor'),/Skellige/);
  assert.throws(()=>rerollSlot('harbor',ports,0),/Skellige/);
});
test('Skellige filtra os locais dos monstros e Carpeado, inclusive nas repetições', () => {
  for (const id of ['monster1','monster2','monster3','carpeado']) {
    const without=draw(id,()=>.999999,{skellige:false});
    assert.ok(without.filter(i=>i.type==='Local').every(i=>i.id<=18));
    const withExtra=draw(id,()=>.999999,{skellige:true});
    assert.equal(withExtra[0].id,21);
    assert.equal(rerollSlot(id,without,0,()=>.999999,{skellige:true})[0].id,21);
    assert.ok(rerollSlot(id,without,0,()=>.999999,{skellige:false})[0].id<=18);
  }
  for(const id of SKELLIGE_TOKENS) {
    assert.equal(resultAllowed({src:'./token/'+id+'.webp'},{}),false);
    assert.equal(resultAllowed({src:'./token/'+id+'.webp'},{skellige:true}),true);
  }
  assert.equal(resultAllowed({src:'./token/18.webp'},{}),true);
});
