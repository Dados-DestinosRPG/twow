import { DEFAULT_LOCALE, translate, displayResult, displayActionLabel } from './i18n.mjs';
import { GROUPS, ACTIONS, monsterTerrainFor, draw, rerollSlot, resultAllowed, wildPool, reconcileWildResults } from './logic.mjs';
import { initializeMonsterChooser } from './monster-chooser.mjs';
import { initializeSettings } from './settings-ui.mjs';
import { isFeatureEnabled, drawOptions } from './settings.mjs';
import { isDraftType } from './draft.mjs';

const $ = (id) => document.getElementById(id);
const catalog = $('catalog');
const panel = $('result-panel');
const results = $('results');
const announce = $('announcement');
const mobile = matchMedia('(max-width: 860px)');
let active = null;
let activeTerrain = 'all';
let items = [];
let expanded = false;
let settingsController;
let locale = DEFAULT_LOCALE;
const tr = (key, params) => translate(locale, key, params);
const assetURL = src => src;
const monsterChooser = initializeMonsterChooser({
  resolveAsset: assetURL,
  getLocale: () => locale,
  onChoose: (id, terrain) => {
    run(id, 'draw', terrain);
    $('result-title').focus({ preventScroll: true });
  }
});

function actionAccessibilityLabel(action) {
  return action.monsterLevel
    ? tr('Escolher terreno para {label}', {label:tr(action.label)})
    : tr('Sortear {label} — {hint}',{label:tr(action.label),hint:tr(action.hint)});
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function makeLocalized(tag, className, key) {
  const node = make(tag, className, tr(key));
  node.dataset.i18n = key;
  return node;
}
for (const group of GROUPS) {
  const section = make('section', 'category');
  section.id = group.id;
  const title = makeLocalized('h2', '', group.title);
  title.id = group.id + '-title';
  section.setAttribute('aria-labelledby', title.id);
  const head = make('div', 'category-heading');
  head.append(title, makeLocalized('p', '', group.subtitle));
  const grid = make('div', 'action-grid');
  for (const action of group.actions) {
    const button = make('button', 'action-card');
    button.type = 'button';
    button.dataset.action = action.id;
    button.setAttribute('aria-label', actionAccessibilityLabel(action));
    if (action.monsterLevel) {
      button.classList.add('monster-level-card');
      button.setAttribute('aria-haspopup', 'dialog');
      button.setAttribute('aria-controls', 'monster-chooser');
    }
    const img = make('img', 'action-icon');
    img.src = assetURL(action.image);
    img.width = 72; img.height = 72; img.alt = '';
    const info = make('span', 'action-info');
    info.append(makeLocalized('span', 'action-label', action.label), makeLocalized('span', 'action-hint', action.hint));
    button.append(img, info);
    if (action.monsterLevel) {
      const chevron = make('span', 'monster-card-chevron', '›');
      chevron.setAttribute('aria-hidden', 'true');
      button.append(chevron);
      button.addEventListener('click', () => monsterChooser.open(action.id, button));
    } else button.addEventListener('click', () => run(action.id));
    grid.append(button);
  }
  section.append(head, grid);
  catalog.append(section);
}

function currentDrawOptions() {
  return { ...settingsController?.drawOptions(), monsterTerrain: activeTerrain };
}

function syncDrawer() {
  panel.classList.toggle('is-expanded', expanded);
  $('drawer-toggle').setAttribute('aria-expanded', String(mobile.matches ? expanded : true));
  $('drawer-toggle').textContent = tr(expanded ? 'Recolher' : 'Expandir');
  $('drawer-toggle').setAttribute('aria-label', tr(expanded ? 'Recolher resultado' : 'Expandir resultado'));
  $('result-body').inert = mobile.matches && !expanded;
  // Keep the last controls reachable above the fixed mobile drawer.
  if (mobile.matches) document.documentElement.style.setProperty('--drawer-height', panel.offsetHeight + 'px');
  else document.documentElement.style.removeProperty('--drawer-height');
}

function wildHint(options) {
  return wildPool(options).length === 1
    ? tr('Nenhum personagem escolhido. Somente a Taverna está disponível.')
    : tr('Personagens da partida e Taverna. Toque em uma ficha para sortear novamente.');
}

function updateResult(changedIndex = null) {
  const action = active ? ACTIONS[active] : null;
  const any = Boolean(action);
  const draft = any && isDraftType(active) ? settingsController.draftState(active) : null;
  if (draft) items = draft.items;
  $('result-title').textContent = draft ? tr('Escolha de personagens') : displayActionLabel(active, locale, activeTerrain);
  $('result-summary').textContent = draft ? tr('{count} de {total} personagens escolhidos',{count:draft.assigned,total:draft.total}) : any ? tr(items.length === 1 ? '{count} ficha sorteada' : '{count} fichas sorteadas',{count:items.length}) : tr('Escolha um sorteio.');
  $('draft-controls').hidden = !draft || draft.index === -1;
  if (draft) {
    $('draft-turn').textContent = draft.index !== -1 ? tr('Vez de {name}',{name:draft.name}) : '';
    for (const category of draft.categories) {
      const button = $('draft-' + category.id);
      button.hidden = !category.enabled;
      button.disabled = category.remaining === 0;
      button.setAttribute('aria-pressed', String(category.id === active));
      button.textContent = tr(ACTIONS[category.id].label);
    }
  }
  $('result-empty').hidden = any && items.length > 0;
  $('result-empty-title').textContent = tr(draft ? (draft.index === -1 ? 'Grupo completo!' : 'Nenhuma ficha disponível') : 'Nenhum resultado ainda');
  $('result-empty-detail').textContent = tr(draft ? (draft.index === -1 ? 'Todos os jogadores escolheram seu personagem. Confira a mesa ou reinicie a seleção nas configurações.' : 'Escolha a outra categoria, se estiver disponível.') : 'Selecione uma opção para lançar a sorte.');
  results.hidden = !any || items.length === 0;
  $('result-actions').hidden = !any;
  $('reroll').hidden = Boolean(draft);
  $('clear').textContent = tr(draft ? 'Fechar seleção' : 'Limpar');
  $('result-hint').hidden = !any || items.length === 0;
  $('result-hint').textContent = draft ? tr(items.length === 1 ? 'Última ficha disponível nesta categoria. Toque para confirmar.' : 'Escolha uma das fichas. A outra fica para o próximo jogador.') : active === 'wild' ? wildHint(settingsController.drawOptions()) : tr('Toque em uma ficha para sortear apenas ela novamente.');
  results.dataset.count = String(items.length);
  const wasFocused = document.activeElement?.dataset?.slot;
  results.replaceChildren();
  for (const [index, item] of items.entries()) {
    const shown = displayResult(item, locale, active);
    const card = make('button', 'result-card');
    card.type = 'button';
    card.dataset.slot = String(index);
    card.setAttribute('aria-label', tr(draft ? 'Escolher' : 'Sortear novamente') + ' ' + shown.name + (shown.detail ? ', ' + shown.detail : '') + ', ' + tr('posição {count}',{count:index+1}));
    const image = make('img', 'result-token');
    image.src = assetURL(item.src);
    image.alt = shown.name + (shown.detail ? ' — ' + shown.detail : '');
    image.width = 200; image.height = 200;
    if (changedIndex === null || changedIndex === index) image.classList.add('reveal');
    const label = make('span', 'result-name', shown.name);
    const type = make('span', 'result-type', shown.type + (shown.detail ? ' · ' + shown.detail : ''));
    card.append(image, label, type);
    if (draft) {
      card.classList.add('draft-card');
      card.append(make('span', 'draft-choose', tr('Escolher')));
      const category = active;
      card.addEventListener('click', () => {
        if (!settingsController.chooseCharacter(category, item.characterId)) return;
        updateResult(index);
        // Move o foco para o seletor de classe, evitando confirmação pelo teclado
        // sobre a ficha que acabou de ser reposta.
        const next = $('draft-' + category);
        if (!next.closest('[hidden]') && !next.disabled) next.focus({ preventScroll: true });
        else {
          const other = $('draft-' + (category === 'witchers' ? 'mages' : 'witchers'));
          if (!other.closest('[hidden]') && !other.disabled) other.focus({ preventScroll: true });
          else $('clear').focus({ preventScroll: true });
        }
      });
    } else {
      card.addEventListener('click', () => {
        items = rerollSlot(active, items, index, Math.random, currentDrawOptions());
        settingsController?.recordDraw(active, 'slot', items, index, activeTerrain);
        updateResult(index);
      });
    }
    results.append(card);
  }
  if (wasFocused !== undefined) results.querySelector('[data-slot="' + wasFocused + '"]')?.focus({ preventScroll: true });
  for (const button of catalog.querySelectorAll('.action-card')) button.classList.toggle('is-active', button.dataset.action === active);
  syncDrawer();
  announce.textContent = draft ? (draft.index === -1 ? tr('Seleção concluída. Todos os jogadores possuem personagens.') : tr('{turn}. {label}: {count} opções.',{turn:tr('Vez de {name}',{name:draft.name}),label:tr(action.label),count:items.length})) : any ? displayActionLabel(active, locale, activeTerrain) + ': ' + items.map(item => { const shown = displayResult(item, locale, active); return shown.name + (shown.detail ? ' ' + shown.detail : ''); }).join(', ') : tr('Resultado limpo.');
}

function run(actionId, kind = 'draw', terrain = 'all') {
  if (settingsController && !settingsController.isEnabled(actionId)) return;
  active = actionId;
  activeTerrain = monsterTerrainFor(actionId, terrain);
  items = isDraftType(active) ? [] : draw(active, Math.random, currentDrawOptions());
  if (!isDraftType(active)) settingsController?.recordDraw(active, kind, items, undefined, activeTerrain);
  expanded = true;
  updateResult();
}
$('drawer-toggle').addEventListener('click', () => {
  expanded = !expanded;
  syncDrawer();
});
$('reroll').addEventListener('click', () => { if (active && !isDraftType(active)) run(active, 'reroll', activeTerrain); });
for (const type of ['witchers', 'mages']) $('draft-' + type).addEventListener('click', () => run(type));
$('clear').addEventListener('click', () => {
  active = null; activeTerrain = 'all'; items = []; expanded = false; updateResult();
  if (mobile.matches) $('drawer-toggle').focus({ preventScroll: true });
  else catalog.querySelector('.category:not([hidden]) .action-card:not([hidden])')?.focus({ preventScroll: true });
});
mobile.addEventListener('change', syncDrawer);
if ('ResizeObserver' in window) new ResizeObserver(syncDrawer).observe(panel);
else window.addEventListener('resize', syncDrawer);
syncDrawer();

function refreshWildResults(options) {
  const updated = reconcileWildResults(items, options);
  if (!updated) {
    active = null; activeTerrain = 'all'; items = []; expanded = false;
    updateResult();
    announce.textContent = tr('Caçada Selvagem: resultado limpo porque os personagens da mesa mudaram.');
  } else if (JSON.stringify(updated) !== JSON.stringify(items)) {
    items = updated;
    updateResult();
  } else {
    // O conjunto de possibilidades pode ter mudado mesmo sem alterar as fichas.
    $('result-hint').textContent = wildHint(options);
  }
}

function updateFeatureVisibility(settings) {
  let visibleCount = 0;
  for (const group of GROUPS) {
    let groupVisible = false;
    for (const action of group.actions) {
      const enabled = isFeatureEnabled(settings, action.id);
      const button = catalog.querySelector('[data-action="' + action.id + '"]');
      button.hidden = !enabled;
      if (enabled) { groupVisible = true; visibleCount++; }
    }
    $(group.id).hidden = !groupVisible;
    document.querySelector('.category-nav a[href="#' + group.id + '"]').hidden = !groupVisible;
  }
  document.querySelector('.category-nav').hidden = visibleCount === 0;
  $('catalog-empty').hidden = visibleCount > 0;
  if (active && isDraftType(active)) {
    if (!isFeatureEnabled(settings, active)) {
      active = isFeatureEnabled(settings, 'witchers') ? 'witchers' : 'mages';
    }
    updateResult();
  } else if (active && !isFeatureEnabled(settings, active)) {
    active = null; activeTerrain = 'all'; items = []; expanded = false; updateResult();
  } else if (active === 'wild') {
    refreshWildResults(drawOptions(settings));
  } else if (active && items.some(item => !resultAllowed(item, settings.extras))) {
    active = null; activeTerrain = 'all'; items = []; expanded = false; updateResult();
  }
}
settingsController = initializeSettings({
  onFeaturesChange: updateFeatureVisibility,
  onPlayersChange: () => {
    if (isDraftType(active)) updateResult();
    else if (active === 'wild') refreshWildResults(settingsController.drawOptions());
  },
  onDraftReset: () => { if (isDraftType(active) || active === 'wild') { active = null; activeTerrain = 'all'; items = []; expanded = false; updateResult(); } },
  onGeneralReset: () => { monsterChooser.close(); active = null; activeTerrain = 'all'; items = []; expanded = false; updateResult(); },
  onLanguageChange: selected => {
    locale = selected;
    for (const action of Object.values(ACTIONS)) {
      catalog.querySelector('[data-action="' + action.id + '"]').setAttribute('aria-label', actionAccessibilityLabel(action));
    }
    monsterChooser.refreshLanguage();
    if (typeof updateConnection === 'function') updateConnection();
    else $('connection-label').textContent = tr('Prévia');
    updateResult();
  },
  resolveAsset: assetURL
});

function updateConnection() {
  $('connection-label').textContent = navigator.onLine ? 'Online' : 'Offline';
  $('connection').classList.toggle('is-offline', !navigator.onLine);
}
window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
updateConnection();

let installPrompt;
const installButton = $('install');
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});
installButton.addEventListener('click', async () => {
  if (!installPrompt) return;
  try { await installPrompt.prompt(); await installPrompt.userChoice; }
  finally { installPrompt = null; installButton.hidden = true; }
});
window.addEventListener('appinstalled', () => { installPrompt = null; installButton.hidden = true; });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(error => {
    console.warn('Não foi possível preparar o modo offline:', error);
  });
}
