import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EN, LOCALES, DEFAULT_LOCALE, normalizeLocale, translate, applyTranslations, displayResult, displayPlayerName, displaySavedPlayer, displayCharacterLabel } from '../i18n.mjs';
import { ACTIONS,GROUPS,draw, wildPool } from '../logic.mjs';
import { defaultSettings,normalizeSettings,readSettings,writeSettings,resetAllSettings,drawOptions } from '../settings.mjs';
import { appendHistory,appendOfferHistory } from '../history.mjs';
import { draftResult,ensureDraftOffer } from '../draft.mjs';

test('Idiomas válidos e migração de configurações antigas preservam português como padrão',()=>{
  assert.deepEqual(LOCALES,['pt-BR','en-US']);
  assert.equal(DEFAULT_LOCALE,'pt-BR');
  assert.equal(normalizeLocale('EN-us'),'en-US');
  assert.equal(normalizeLocale('pt-br'),'pt-BR');
  assert.equal(normalizeLocale('es-ES'),'pt-BR');
  assert.equal(normalizeLocale(null),'pt-BR');
  assert.equal(normalizeSettings({version:1,players:[{name:'Ana',character:'mage-3'}]}).locale,'pt-BR');
  assert.equal(normalizeSettings({version:1,locale:'en-us'}).locale,'en-US');
});

test('Chaves estáticas e textos dinâmicos dos grupos estão cobertos pelo dicionário',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  for(const [,key] of html.matchAll(/data-i18n(?:-aria|-content)?="([^"]+)"/g)) {
    assert.ok(Object.hasOwn(EN,key),key);
  }
  const intentionalNames=new Set(['Carpeado','Ciri','Skellige']);
  for(const group of GROUPS) {
    for(const text of [group.title,group.subtitle,...group.actions.flatMap(a=>[a.label,a.hint])]) {
      assert.ok(Object.hasOwn(EN,text)||intentionalNames.has(text),text);
    }
  }
  assert.equal(translate('pt-BR','{count} de {total} personagens escolhidos',{count:1,total:5}),'1 de 5 personagens escolhidos');
  assert.equal(translate('en-US','{count} de {total} personagens escolhidos',{count:1,total:5}),'1 of 5 characters selected');
  assert.equal(translate('en-US','Vez de {name}',{name:'Floresta'}),'Floresta’s turn');
});

test('Fichas exibidas em inglês não modificam seus IDs, imagens, fontes ou resultados originais',()=>{
  for(const actionId of Object.keys(ACTIONS)) {
    const opts={skellige:true,ciri:true,manticore:true,players:[{name:'Ana',character:'witcher-6'}]};
    for(const rng of [()=>0,()=>.999999]) {
      const items=draw(actionId,rng,opts);
      const copy=JSON.stringify(items);
      for(const item of items){
        const pt=displayResult(item,'pt-BR',actionId);
        const en=displayResult(item,'en-US',actionId);
        assert.equal(en.src,item.src);
        assert.equal(en.id,item.id);
        assert.equal(pt.name,item.name);
        assert.equal(en.characterId,item.characterId);
        assert.doesNotMatch(en.type,/^(Nível|Personagem|Local|Combate|Bruxo|Mago|Mantícora)$/);
        assert.doesNotMatch(en.detail,/Ficha/);
      }
      assert.equal(JSON.stringify(items),copy);
    }
  }
  assert.equal(displayResult(draftResult('witchers','witcher-7'),'en-US','witchers').name,'Manticore');
  assert.equal(displayResult({src:'./token/20.webp',name:'Ilha das Brumas',type:'Local'},'en-US','forest').name,'Isle of Mists');
  assert.equal(displayCharacterLabel('Bruxo · Ficha 4','en-US'),'Witcher · Token 4');
});

test('Nomes personalizados, mesmo quando coincidem com palavras traduzíveis, permanecem intactos',()=>{
  const s=defaultSettings();
  s.players=[{name:'Bruxo',character:'witcher-1'},{name:'Jogador 2',character:'mage-1'},{name:'',character:'witcher-2'}];
  const pool=wildPool(drawOptions(s));
  assert.equal(displayResult(pool[0],'en-US','wild').name,'Bruxo');
  assert.equal(displayResult(pool[1],'en-US','wild').name,'Jogador 2');
  assert.equal(displayResult(pool[2],'en-US','wild').name,'Player 3');
  assert.equal(displayResult(pool[3],'en-US','wild').name,'Tavern');
  assert.equal(displayPlayerName(s.players[2],2,'en-US'),'Player 3');
  assert.equal(displaySavedPlayer('Jogador 2',undefined,'en-US'),'Player 2');
  assert.equal(displaySavedPlayer('Jogador 2',null,'en-US'),'Jogador 2');
});

test('Preferência do idioma persiste; trocar idioma não altera personagens, ofertas ou histórico',()=>{
  const s=defaultSettings();
  s.players=[{name:'Ana',character:'mage-1'},{name:'',character:''}];
  const offer=ensureDraftOffer(s,'witchers',()=>0);
  appendOfferHistory(s,'witchers',[],offer.map(id=>draftResult('witchers',id)),'Jogador 2',123,2);
  appendHistory(s,{actionId:'wild',kind:'draw',items:draw('wild',()=>0,drawOptions(s))},124);
  s.locale='en-US';
  let saved;
  const storage={setItem:(_,data)=>saved=data,getItem:()=>saved};
  assert.equal(writeSettings(storage,s),true);
  const restored=readSettings(storage).settings;
  assert.deepEqual(restored,s);
  assert.equal(restored.history[1].playerNumber,2);
  assert.equal(displaySavedPlayer(restored.history[1].player,restored.history[1].playerNumber,'en-US'),'Player 2');
  assert.equal(restored.history[0].items[0].playerNumber,null);
  assert.equal(resetAllSettings(storage).settings.locale,'pt-BR');
});

test('Tradução de elementos estáticos, atributos de acessibilidade e manifesto pode ser alternada sem remover filhos',()=>{
  const element=(dataset)=>({dataset,attrs:{},textContent:'',setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]}});
  const title=element({i18n:'Central de sorteios'}), aria=element({i18nAria:'Fechar configurações'}), meta=element({i18nContent:'Auxiliar de sorteios para as partidas de The Witcher: The Old World.'});
  const doc=element({}),manifest=element({});
  const root={documentElement:doc,querySelector:()=>manifest,querySelectorAll:selector=>({ '[data-i18n]':[title], '[data-i18n-aria]':[aria], '[data-i18n-content]':[meta] }[selector])};
  applyTranslations(root,'en-US');
  assert.equal(title.textContent,'Draw center');
  assert.equal(aria.attrs['aria-label'],'Close settings');
  assert.equal(doc.attrs.lang,'en-US');
  assert.equal(manifest.attrs.href,'./manifest.en-us.json');
  assert.match(meta.attrs.content,/Random draw/);
  applyTranslations(root,'pt-BR');
  assert.equal(title.textContent,'Central de sorteios');
  assert.equal(aria.attrs['aria-label'],'Fechar configurações');
  assert.equal(doc.attrs.lang,'pt-BR');
  assert.equal(manifest.attrs.href,'./manifest.json');
  const pt=JSON.parse(readFileSync(new URL('../manifest.json',import.meta.url),'utf8'));
  const en=JSON.parse(readFileSync(new URL('../manifest.en-us.json',import.meta.url),'utf8'));
  assert.equal(pt.id,en.id);
  assert.equal(pt.scope,en.scope);
  assert.equal(en.lang,'en-US');
});
