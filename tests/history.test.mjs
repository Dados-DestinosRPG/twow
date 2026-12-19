import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTIONS, draw, rerollSlot } from '../logic.mjs';
import { defaultSettings, normalizeSettings, readSettings, writeSettings, STORAGE_KEY, resetAllSettings, setSkellige, setFeature, drawOptions } from '../settings.mjs';
import { HISTORY_LIMIT, appendHistory, appendOfferHistory, normalizeHistory } from '../history.mjs';
import { ensureDraftOffer, selectDraftCharacter, draftResult, resetDraft } from '../draft.mjs';

const epoch = 1797690000000;
const first=()=>0, last=()=>.999999;
const storage = () => {
  const map = new Map();
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
};

test('Histórico registra todos os 12 sorteios e seus resultados completos, incluindo a Caçada Selvagem',()=>{
  const s=defaultSettings();
  s.players=[{name:'Pedro',character:'witcher-6'},{name:'Ana',character:'mage-4'}];
  s.extras.ciri=true; s.extras.manticore=true; setSkellige(s,true);
  const opts=drawOptions(s);
  for(const action of Object.keys(ACTIONS)) {
    for(const rng of [first,last,()=>.33,()=>.67]){
      const items=draw(action,rng,opts);
      assert.equal(appendHistory(s,{actionId:action,kind:'draw',items},epoch),true,action);
      assert.deepEqual(s.history[0].items.map(x=>x.src),items.map(x=>x.src));
    }
  }
  assert.equal(s.history.length,48);
  const wild=draw('wild',first,opts);
  appendHistory(s,{actionId:'wild',kind:'draw',items:wild},epoch);
  assert.equal(s.history[0].items[0].name,'Pedro');
  assert.equal(s.history[0].items[0].type,'Ciri');
});

test('Novo sorteio e repetição de ficha registram snapshots; eventos mais recentes aparecem primeiro',()=>{
  const s=defaultSettings();
  const items=draw('monster1',first);
  appendHistory(s,{actionId:'monster1',kind:'draw',items},epoch);
  const next=rerollSlot('monster1',items,1,last);
  appendHistory(s,{actionId:'monster1',kind:'slot',items:next,slot:1},epoch+1);
  appendHistory(s,{actionId:'monster1',kind:'reroll',items:draw('monster1',last)},epoch+2);
  assert.deepEqual(s.history.map(x=>x.kind),['reroll','slot','draw']);
  assert.equal(s.history[1].slot,1);
  assert.equal(s.history[1].items[0].src,s.history[2].items[0].src);
  assert.notEqual(s.history[1].items[1].src,s.history[2].items[1].src);
  // Edições externas aos resultados não modificam os registros antigos.
  items[0].name='Alterado';
  assert.notEqual(s.history[2].items[0].name,'Alterado');
});

test('Ofertas novas entram no histórico; reabrir oferta idêntica não duplica registros',()=>{
  const s=defaultSettings();
  s.players=[{name:'Ana',character:''},{name:'Beto',character:''}];
  const offer=ensureDraftOffer(s,'witchers',first);
  const asItems=ids=>ids.map(id=>draftResult('witchers',id));
  assert.equal(appendOfferHistory(s,'witchers',[],asItems(offer),'Ana',epoch),true);
  assert.equal(appendOfferHistory(s,'witchers',offer,asItems(ensureDraftOffer(s,'witchers',last)),'Ana',epoch),false);
  selectDraftCharacter(s,'witchers',offer[0],first);
  appendHistory(s,{actionId:'witchers',kind:'choice',items:asItems([offer[0]]),player:'Ana'},epoch+1);
  assert.equal(appendOfferHistory(s,'witchers',offer,asItems(s.draft.witchers),'Beto',epoch+2),true);
  assert.deepEqual(s.history.map(entry=>[entry.kind,entry.player]),[['offer','Beto'],['choice','Ana'],['offer','Ana']]);
  resetDraft(s);
  assert.equal(s.history.length,3);
});

test('Persistência restaura histórico e configurações no mesmo dispositivo sem revalidar o elenco passado',()=>{
  const s=defaultSettings(), store=storage();
  s.players=[{name:'Ana',character:'mage-1'}];
  appendHistory(s,{actionId:'wild',kind:'draw',items:draw('wild',first,drawOptions(s))},epoch);
  s.players[0].name='Beto'; s.players[0].character='witcher-2';
  assert.equal(writeSettings(store,s),true);
  const loaded=readSettings(store).settings;
  assert.deepEqual(loaded,s);
  assert.equal(loaded.history[0].items[0].name,'Ana');
  assert.equal(loaded.history[0].items[0].src,'./mages/1.webp');
  assert.deepEqual(normalizeSettings({version:1}).history,[]);
});

test('Limite de histórico preserva os 1000 eventos mais recentes e descarta entradas inválidas',()=>{
  const s=defaultSettings(), event={actionId:'attack',kind:'draw',items:draw('attack',first)};
  for(let i=0;i<HISTORY_LIMIT+7;i++) appendHistory(s,event,epoch+i);
  assert.equal(s.history.length,HISTORY_LIMIT);
  assert.equal(s.history[0].at,epoch+HISTORY_LIMIT+6);
  assert.equal(s.history.at(-1).at,epoch+7);
  const bad=[
    {...s.history[0],actionId:'inexistente'},
    {...s.history[0],at:Infinity},
    {...s.history[0],kind:'slot',slot:3},
    {...s.history[0],items:[{src:'https://example.com/hostile.webp',name:'Inválido'}]},
    {...s.history[0],items:[{src:'./token/22.webp',name:'Inválido'}]}
  ];
  assert.deepEqual(normalizeHistory(bad),[]);
  assert.equal(normalizeHistory([...bad,s.history[0]]).length,1);
});

test('Reinício geral restaura tudo ao padrão sem afetar dados de outros aplicativos',()=>{
  const s=defaultSettings(), store=storage();
  s.players=[{name:'Ana',character:'mage-1'},{name:'Beto',character:''}];
  ensureDraftOffer(s,'witchers',first);
  setSkellige(s,true); s.extras.ciri=true; s.extras.manticore=true;
  setFeature(s,'mages',false); setFeature(s,'wild',false);
  appendHistory(s,{actionId:'wild',kind:'draw',items:draw('wild',first,drawOptions(s))},epoch);
  store.setItem('outro-aplicativo','manter');
  assert.equal(writeSettings(store,s),true);
  assert.deepEqual(resetAllSettings(store),{settings:defaultSettings(),available:true});
  assert.deepEqual(readSettings(store).settings,defaultSettings());
  assert.equal(store.getItem('outro-aplicativo'),'manter');
  assert.equal(JSON.parse(store.getItem(STORAGE_KEY)).history.length,0);
  assert.deepEqual(resetAllSettings(null),{settings:defaultSettings(),available:false});
  assert.equal(resetAllSettings({setItem(){throw Error('bloqueado')}}).available,false);
});
