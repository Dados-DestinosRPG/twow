import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {ACTIONS,draw} from '../logic.mjs';

const root = new URL('../', import.meta.url);
const script = readFileSync(new URL('service-worker.js',root),'utf8');
const handlers = {};
const added = [];
const deleted = [];
const fakeCache = {
  addAll: async files => added.push(...files),
  match: async req => req === './index.html' || req?.url?.endsWith('/app.js') ? 'cached-result' : undefined
};
const ctx = vm.createContext({
  URL, caches:{open:async()=>fakeCache, keys:async()=>['pwa-monstro-v1.9.1','unrelated-app','pwa-monstro-v2.0.0-r2','pwa-monstro-v2.1.0','pwa-monstro-v2.2.0','pwa-monstro-v2.2.1','pwa-monstro-v2.3.0','pwa-monstro-v2.4.0','pwa-monstro-v2.5.0','pwa-monstro-v2.6.0','pwa-monstro-v2.7.0','pwa-monstro-v2.8.0','pwa-monstro-v2.9.0'],delete:async key=>deleted.push(key)},
  fetch: async()=> 'network-result',
  self:{registration:{scope:'https://example.test/twow/'},location:{origin:'https://example.test'},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:async()=>{},clients:{claim:async()=>{}}}
});
vm.runInContext(script,ctx);
test('Service Worker prepara todos os recursos locais, inclusive ícones e código', async () => {
  let job; handlers.install({waitUntil:p=>job=p}); await job;
  assert.ok(added.includes('./app.js'));
  assert.ok(added.includes('./monster-chooser.mjs'));
  assert.ok(added.includes('./logic.mjs'));
  assert.ok(added.includes('./draft.mjs'));
  assert.ok(added.includes('./history.mjs'));
  assert.ok(added.includes('./i18n.mjs'));
  assert.ok(added.includes('./manifest.en-us.json'));
  assert.ok(added.includes('./settings.mjs'));
  assert.ok(added.includes('./settings-ui.mjs'));
  assert.ok(added.includes('./style.css'));
  assert.ok(added.includes('./wallpaper.webp'));
  for (const file of added) assert.ok(existsSync(new URL(file,root)),file);
  for (const folder of ['witchers','mages','monster','token']) {
    for (const file of readdirSync(new URL(folder+'/',root),{recursive:true}).filter(f=>f.endsWith('.webp'))) {
      assert.ok(added.includes('./'+folder+'/'+file),file);
    }
  }
});
test('Migração remove apenas o cache legado do próprio PWA',async()=>{
  let job;handlers.activate({waitUntil:p=>job=p});await job;
  assert.deepEqual(deleted,['pwa-monstro-v1.9.1','pwa-monstro-v2.0.0-r2','pwa-monstro-v2.1.0','pwa-monstro-v2.2.0','pwa-monstro-v2.2.1','pwa-monstro-v2.3.0','pwa-monstro-v2.4.0','pwa-monstro-v2.5.0','pwa-monstro-v2.6.0','pwa-monstro-v2.7.0','pwa-monstro-v2.8.0','pwa-monstro-v2.9.0']);
});
test('Navegação raiz e arquivos estáticos usam cache, outras rotas ficam intactas',async()=>{
  const result=async (url,mode='cors')=>{let job;handlers.fetch({request:{url,mode,method:'GET'},respondWith:p=>job=p});return await job};
  assert.equal(await result('https://example.test/twow/','navigate'),'cached-result');
  assert.equal(await result('https://example.test/twow/app.js'),'cached-result');
  assert.equal(await result('https://example.test/twow/other.html','navigate'),'network-result');
  assert.equal(await result('https://example.test/other/','navigate'),undefined);
});
