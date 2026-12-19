import test from 'node:test';
import assert from 'node:assert/strict';
import { draw, rerollSlot, wildPool, reconcileWildResults } from '../logic.mjs';
import { defaultSettings, drawOptions, normalizeSettings, readSettings, writeSettings, setFeature } from '../settings.mjs';
import { ensureDraftOffer, selectDraftCharacter, resetDraft } from '../draft.mjs';

const first = () => 0;
const last = () => .999999;
const tavernSrc = './token/tavern.webp';

test('De 1 a 5 jogadores: uma possibilidade equiprovável por ficha atribuída, mais a Taverna', () => {
  for (let count=1;count<=5;count++) {
    const settings = defaultSettings();
    settings.players = Array.from({length:count},(_,i)=>({name:'Pessoa '+(i+1), character:i%2===0?'witcher-'+(i+1):'mage-'+(i+1)}));
    const options = drawOptions(settings);
    const pool = wildPool(options);
    assert.equal(pool.length,count+1);
    assert.equal(pool.at(-1).src,tavernSrc);
    for(let i=0;i<pool.length;i++) {
      // Cada intervalo de tamanho 1/(n+1) produz exatamente o respectivo token.
      for(const offset of [.001,.5,.999]) {
        const items=draw('wild',()=> (i+offset)/pool.length,options);
        assert.equal(items.length,3);
        assert.ok(items.every(item=>item.src===pool[i].src));
      }
    }
  }
});

test('Jogadores sem ficha, ofertas pendentes e expansões não acrescentam opções',()=>{
  const settings=defaultSettings();
  settings.players=[{name:'Ana',character:''},{name:'Beto',character:''}];
  settings.extras.ciri=true; settings.extras.manticore=true;
  const offers = ensureDraftOffer(settings,'witchers',last);
  ensureDraftOffer(settings,'mages',first);
  assert.deepEqual(wildPool(drawOptions(settings)).map(x=>x.src),[tavernSrc]);
  selectDraftCharacter(settings,'witchers',offers[0],first);
  const pool=wildPool(drawOptions(settings));
  assert.equal(pool.length,2);
  assert.equal(pool[0].characterId,offers[0]);
  assert.equal(pool[0].name,'Ana');
  assert.ok(draw('wild',last,drawOptions(settings)).every(x=>x.src===tavernSrc));
});

test('Fichas atribuídas continuam válidas se suas categorias ou expansões forem desligadas',()=>{
  const settings=defaultSettings();
  settings.players=[{name:'Cris',character:'witcher-6'},{name:'Dani',character:'mage-5'},{name:'Eli',character:'witcher-7'}];
  setFeature(settings,'witchers',false);
  settings.extras.ciri=false; settings.extras.manticore=false;
  assert.deepEqual(wildPool(drawOptions(settings)).map(x=>[x.name,x.type]),[['Cris','Ciri'],['Dani','Mago'],['Eli','Mantícora'],['Taverna','Local']]);
});

test('Repetição individual usa somente o elenco atualizado, sem modificar as outras fichas',()=>{
  const settings=defaultSettings();
  settings.players=[{name:'A',character:'witcher-2'},{name:'B',character:'mage-4'}];
  const opts=drawOptions(settings);
  const original=draw('wild',first,opts);
  const result=rerollSlot('wild',original,1,()=>.5,opts);
  assert.deepEqual(result.map(x=>x.src),['./witchers/2.webp','./mages/4.webp','./witchers/2.webp']);
  assert.deepEqual(rerollSlot('wild',result,2,last,opts).map(x=>x.src),['./witchers/2.webp','./mages/4.webp',tavernSrc]);
});

test('Remoção ou troca de personagem invalida resultado antigo; renomear atualiza rótulo',()=>{
  const settings=defaultSettings();
  settings.players=[{name:'A',character:'witcher-1'},{name:'B',character:'mage-1'}];
  const results=draw('wild',first,drawOptions(settings));
  settings.players[0].name='Ana';
  assert.ok(reconcileWildResults(results,drawOptions(settings)).every(x=>x.name==='Ana'));
  settings.players[0].character='witcher-3';
  assert.equal(reconcileWildResults(results,drawOptions(settings)),null);
  const next=draw('wild',first,drawOptions(settings));
  settings.players.shift();
  assert.equal(reconcileWildResults(next,drawOptions(settings)),null);
  assert.deepEqual(wildPool(drawOptions(settings)).map(x=>x.src),['./mages/1.webp',tavernSrc]);
});

test('Reabertura usa as escolhas persistidas; reinício esvazia o elenco até nova seleção',()=>{
  const settings=defaultSettings();
  settings.players=[{name:'',character:'mage-2'},{name:'Pessoa 2',character:'witcher-4'}];
  let saved;
  const storage={setItem:(_,data)=>saved=data,getItem:()=>saved};
  assert.equal(writeSettings(storage,settings),true);
  const restored=readSettings(storage).settings;
  assert.deepEqual(wildPool(drawOptions(restored)).map(x=>x.name),['Jogador 1','Pessoa 2','Taverna']);
  resetDraft(restored);
  assert.deepEqual(wildPool(drawOptions(restored)).map(x=>x.src),[tavernSrc]);
});

test('Entradas inválidas e duplicadas nunca geram fichas inexistentes ou pesos duplicados',()=>{
  const players=[null,{name:'Inválido',character:'mage-8'},{name:'Ana',character:'witcher-1'},{name:'Beto',character:'witcher-1'},{name:'Cris',character:'mage-1'}];
  assert.deepEqual(wildPool({players}).map(x=>x.src),['./witchers/1.webp','./mages/1.webp',tavernSrc]);
  const s=normalizeSettings({version:1,players});
  assert.deepEqual(wildPool(drawOptions(s)).map(x=>x.src),['./witchers/1.webp','./mages/1.webp',tavernSrc]);
});
