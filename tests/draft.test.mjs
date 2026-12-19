import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, normalizeSettings, readSettings, writeSettings, setFeature } from '../settings.mjs';
import { ensureDraftOffer, selectDraftCharacter, nextDraftPlayer, eligibleDraftCharacters, resetDraft } from '../draft.mjs';

const first = () => 0;
const last = () => .999;
const table = count => ({ ...defaultSettings(), players: Array.from({length: count}, (_, i) => ({ name: 'Pessoa ' + (i + 1), character: '' })) });

test('Primeira escolha distribui duas fichas distintas e repõe somente a escolhida', () => {
  const s = table(3);
  assert.equal(nextDraftPlayer(s), 0);
  assert.deepEqual(ensureDraftOffer(s, 'witchers', first), ['witcher-1', 'witcher-2']);
  assert.equal(selectDraftCharacter(s, 'witchers', 'witcher-1', first), true);
  assert.equal(s.players[0].character, 'witcher-1');
  assert.equal(nextDraftPlayer(s), 1);
  assert.deepEqual(ensureDraftOffer(s, 'witchers', last), ['witcher-3', 'witcher-2']);
  assert.equal(selectDraftCharacter(s, 'witchers', 'witcher-1', first), false);
  assert.equal(selectDraftCharacter(s, 'witchers', 'witcher-5', first), false);
});

test('Ofertas independentes: escolher Mago preserva os Bruxos anteriores, inclusive ao reabrir', () => {
  const s = table(4);
  ensureDraftOffer(s, 'witchers', first);
  selectDraftCharacter(s, 'witchers', 'witcher-2', first);
  const previous = [...s.draft.witchers];
  assert.deepEqual(ensureDraftOffer(s, 'mages', first), ['mage-1','mage-2']);
  assert.equal(selectDraftCharacter(s, 'mages', 'mage-2', first), true);
  assert.deepEqual(ensureDraftOffer(s, 'witchers', last), previous);
  assert.deepEqual(ensureDraftOffer(s, 'mages', last), ['mage-1','mage-3']);
  assert.equal(s.players[1].character, 'mage-2');
  assert.equal(nextDraftPlayer(s), 2);
});

test('Cinco jogadores da mesma categoria recebem fichas distintas; sobra só uma opção no quinto', () => {
  for (const type of ['witchers', 'mages']) {
    const s = table(5);
    for (let i=0; i<5; i++) {
      const offer = ensureDraftOffer(s, type, first);
      assert.equal(offer.length, i === 4 ? 1 : 2);
      assert.equal(selectDraftCharacter(s, type, offer[0], first), true);
    }
    assert.equal(new Set(s.players.map(p=>p.character)).size, 5);
    assert.equal(nextDraftPlayer(s), -1);
    assert.deepEqual(ensureDraftOffer(s, type, last), []);
    assert.equal(selectDraftCharacter(s, type, 'mage-5'), false);
  }
});

test('Alternar classe habilitada não recria ofertas; classe desativada não aceita seleção', () => {
  const s = table(2);
  const offer = ensureDraftOffer(s, 'witchers', first);
  ensureDraftOffer(s, 'mages', last);
  assert.deepEqual(ensureDraftOffer(s, 'witchers', last), offer);
  setFeature(s, 'witchers', false);
  assert.deepEqual(ensureDraftOffer(s, 'witchers', first), []);
  assert.equal(selectDraftCharacter(s, 'witchers', offer[0]), false);
  setFeature(s, 'witchers', true);
  assert.deepEqual(ensureDraftOffer(s, 'witchers', last), offer);
});

test('Ciri e Mantícora só entram com as caixas habilitadas; alteração mantém fichas ainda válidas', () => {
  const s = table(3);
  assert.equal(eligibleDraftCharacters(s,'witchers').length, 5);
  s.extras.ciri = true; s.extras.manticore = true;
  assert.deepEqual(ensureDraftOffer(s,'witchers',last), ['witcher-7','witcher-6']);
  s.extras.manticore = false;
  assert.deepEqual(ensureDraftOffer(s,'witchers',first), ['witcher-6','witcher-1']);
  selectDraftCharacter(s,'witchers','witcher-6',first);
  s.extras.ciri = false;
  assert.equal(s.players[0].character,'witcher-6');
  assert.ok(ensureDraftOffer(s,'witchers',last).every(id => id !== 'witcher-6' && id !== 'witcher-7'));
});

test('Atribuições e ofertas são restauradas após fechar o navegador', () => {
  const s = table(3);
  ensureDraftOffer(s,'witchers',first);
  selectDraftCharacter(s,'witchers','witcher-1',first);
  ensureDraftOffer(s,'mages',first);
  let value;
  const storage = {setItem: (_, data) => {value=data}, getItem: () => value};
  assert.equal(writeSettings(storage,s),true);
  const restored = readSettings(storage).settings;
  assert.deepEqual(restored,s);
  assert.equal(nextDraftPlayer(restored),1);
  assert.deepEqual(ensureDraftOffer(restored,'witchers',last),s.draft.witchers);
  assert.deepEqual(ensureDraftOffer(restored,'mages',last),s.draft.mages);
});

test('Migração preserva fichas atribuídas manualmente; ofertas inválidas são corrigidas', () => {
  const s = normalizeSettings({version:1, players:[{name:'Ana',character:'witcher-1'},{name:'Bia',character:''}],draft:{witchers:['witcher-1','witcher-2','witcher-2','mage-1','witcher-7'],mages:['mage-6','mage-2']}});
  assert.equal(nextDraftPlayer(s),1);
  assert.deepEqual(ensureDraftOffer(s,'witchers',first),['witcher-2','witcher-3']);
  assert.deepEqual(ensureDraftOffer(s,'mages',first),['mage-2','mage-1']);
  s.players[1].character = 'witcher-2';
  s.players.push({name:'Cris',character:''});
  assert.deepEqual(ensureDraftOffer(s,'witchers',first),['witcher-3','witcher-4']);
  s.players.splice(0,1);
  assert.ok(eligibleDraftCharacters(s,'witchers').includes('witcher-1'));
});

test('Reiniciar preserva nomes, expansões e classes habilitadas, mas limpa fichas e ofertas', () => {
  const s = table(2);
  s.extras.ciri = true;
  setFeature(s,'mages',false);
  ensureDraftOffer(s,'witchers',first);
  selectDraftCharacter(s,'witchers','witcher-1',first);
  resetDraft(s);
  assert.equal(nextDraftPlayer(s),0);
  assert.deepEqual(s.players,table(2).players);
  assert.deepEqual(s.draft,{witchers:[],mages:[]});
  assert.equal(s.extras.ciri,true);
  assert.equal(s.enabled.mages,false);
});
