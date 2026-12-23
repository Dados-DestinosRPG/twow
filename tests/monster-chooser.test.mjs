import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeMonsterChooser } from '../monster-chooser.mjs';
import { ACTIONS, draw, terrainPool } from '../logic.mjs';
import { appendHistory } from '../history.mjs';

function harness() {
  let focused = null, locale = 'pt-BR';
  const history = {history:[]};
  const calls = [];
  function element(tag = '') {
    const events = new Map();
    return {
      tag, children:[], dataset:{}, attributes:{}, open:false, textContent:'',
      append(...children) { this.children.push(...children); },
      setAttribute(key,value) { this.attributes[key] = value; },
      addEventListener(name,callback) { events.set(name,callback); },
      emit(name, extra = {}) {
        const event = { target:this, defaultPrevented:false, preventDefault(){this.defaultPrevented=true;}, ...extra };
        events.get(name)?.(event);
        return event;
      },
      showModal(){ this.open = true; },
      close(){ this.open = false; this.emit('close'); },
      focus(){ focused = this; },
      getBoundingClientRect(){ return {left:100,right:500,top:200,bottom:600}; },
      querySelectorAll(selector) {
        assert.equal(selector,'[data-i18n]');
        return this.children.flatMap(child=>[...(child.dataset.i18n ? [child] : []),...child.querySelectorAll(selector)]);
      }
    };
  }
  const ids = ['monster-chooser','monster-chooser-title','monster-chooser-level-icon','monster-terrain-grid','monster-chooser-cancel'];
  const nodes = Object.fromEntries(ids.map(id=>[id,element()]));
  const classes = new Set();
  const root = { createElement:element, getElementById:id=>nodes[id], body:{classList:{add:key=>classes.add(key),remove:key=>classes.delete(key)}} };
  const chooser = initializeMonsterChooser({
    root,
    getLocale:()=>locale,
    resolveAsset:src=>'resolved:'+src,
    onChoose(actionId,monsterTerrain) {
      calls.push([actionId,monsterTerrain,nodes['monster-chooser'].open]);
      const items = draw(actionId,()=>.99999,{monsterTerrain,skellige:true,stoneTroll:false});
      appendHistory(history,{actionId,kind:'draw',items,monsterTerrain});
    }
  });
  const dialog = nodes['monster-chooser'];
  const grid = nodes['monster-terrain-grid'];
  return {chooser,nodes,dialog,grid,classes,calls,history,element, focused:()=>focused, setLocale:value=>locale=value};
}

test('Cada nível abre quatro opções ilustradas, sem registrar sorteio até tocar em uma delas',()=>{
  const h = harness();
  assert.deepEqual(h.grid.children.map(button=>button.dataset.terrain),['all','forest','water','mountain']);
  for (const actionId of ['monster1','monster2','monster3']) {
    for (const option of h.grid.children) {
      const opener=h.element('button');
      assert.equal(h.chooser.open(actionId,opener),true);
      assert.equal(h.dialog.open,true);
      assert.equal(h.classes.has('monster-chooser-open'),true);
      assert.equal(h.focused(),h.grid.children[0]);
      assert.equal(h.nodes['monster-chooser-title'].textContent,'Monstros · '+ACTIONS[actionId].label);
      assert.equal(h.nodes['monster-chooser-level-icon'].src,'resolved:'+ACTIONS[actionId].image);
      const before=h.history.history.length;
      option.emit('click');
      assert.equal(h.dialog.open,false);
      assert.equal(h.classes.has('monster-chooser-open'),false);
      assert.equal(h.history.history.length,before+1);
      const terrain=option.dataset.terrain;
      assert.deepEqual(h.calls.at(-1),[actionId,terrain,false]);
      const entry=h.history.history[0];
      assert.equal(entry.monsterTerrain,terrain==='all'?undefined:terrain);
      assert.equal(entry.items[0].src,'./token/'+terrainPool(terrain,{skellige:true}).at(-1)+'.webp');
      option.emit('click');
      assert.equal(h.history.history.length,before+1,'um segundo clique com o modal fechado não repete o sorteio');
    }
  }
  assert.equal(h.calls.length,12);
});

test('Cancelar, Escape e toque fora restauram foco, sem sorteio nem alteração histórica',()=>{
  const h=harness(), opener=h.element('button');
  h.chooser.open('monster1',opener);
  h.nodes['monster-chooser-cancel'].emit('click');
  assert.equal(h.dialog.open,false);
  assert.equal(h.focused(),opener);
  h.chooser.open('monster2',opener);
  const event=h.dialog.emit('cancel');
  assert.equal(event.defaultPrevented,true);
  assert.equal(h.dialog.open,false);
  assert.equal(h.focused(),opener);
  h.chooser.open('monster3',opener);
  h.dialog.emit('pointerdown',{clientX:150,clientY:250});
  h.dialog.emit('click',{clientX:150,clientY:250});
  assert.equal(h.dialog.open,true,'padding interno não cancela');
  h.dialog.emit('pointerdown',{clientX:20,clientY:20});
  h.dialog.emit('click',{clientX:20,clientY:20});
  assert.equal(h.dialog.open,false);
  assert.equal(h.focused(),opener);
  assert.equal(h.classes.has('monster-chooser-open'),false);
  assert.equal(h.history.history.length,0);
});

test('Escolha de terreno traduz título e opções; não aceita o botão Ataque',()=>{
  const h=harness();
  assert.equal(h.chooser.open('attack',h.element()),false);
  assert.equal(h.chooser.open('forest',h.element()),false);
  assert.equal(h.dialog.open,false);
  h.setLocale('en-US');
  h.chooser.open('monster2',h.element());
  assert.equal(h.nodes['monster-chooser-title'].textContent,'Monsters · Level II');
  assert.deepEqual(h.grid.children.map(button=>button.children[1].textContent),['All locations','Forest','Water','Mountain']);
  h.setLocale('pt-BR');
  h.chooser.refreshLanguage();
  assert.equal(h.nodes['monster-chooser-title'].textContent,'Monstros · Nível II');
  assert.deepEqual(h.grid.children.map(button=>button.children[1].textContent),['Todos os locais','Floresta','Água','Montanha']);
  h.chooser.close();
  assert.equal(h.calls.length,0);
});

test('A central usa seletor apenas nos botões de nível, com diálogo acessível e sem formulário duplicado',()=>{
  const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const style=readFileSync(new URL('../style.css',import.meta.url),'utf8');
  assert.match(app,/if \(action\.monsterLevel\)[\s\S]*?monsterChooser\.open\(action\.id, button\)\);\s*\} else button\.addEventListener\('click', \(\) => run\(action\.id\)\)/);
  assert.match(app,/onChoose: \(id, terrain\) => \{\s*run\(id, 'draw', terrain\);/);
  assert.match(html,/<dialog class="monster-chooser" id="monster-chooser" aria-labelledby="monster-chooser-title" aria-describedby="monster-chooser-description">/);
  assert.doesNotMatch(app+html+style,/monster-filter/);
});
