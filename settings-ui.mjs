import { translate, normalizeLocale, applyTranslations, displayPlayerName, displaySavedPlayer, displayCharacterLabel, displayResult, displayActionLabel } from './i18n.mjs';
import { HISTORY_LIMIT, appendHistory, appendOfferHistory } from './history.mjs';
import { DRAFT_TYPES, normalizeDraft, ensureDraftOffer, selectDraftCharacter, resetDraft, nextDraftPlayer, eligibleDraftCharacters, draftResult } from './draft.mjs';
import { ACTIONS, WITCHER_EXTRAS, STONE_TROLL } from './logic.mjs';
import { STORAGE_KEY, MIN_PLAYERS, MAX_PLAYERS, MAX_NAME, CHARACTERS, CHARACTER_BY_ID, readSettings, writeSettings, defaultSettings, resetAllSettings, playerName, drawOptions, availableCharacter, CONFIGURABLE_GROUPS, CONFIGURABLE_ACTION_IDS, isFeatureEnabled, groupState, setGroup, canSetFeature, setFeature, setSkellige, disableOptionalFeatures } from './settings.mjs';

export function initializeSettings({ onFeaturesChange, onPlayersChange, onDraftReset, onGeneralReset, onLanguageChange, resolveAsset = src => src } = {}) {
  const $ = id => document.getElementById(id);
  const dialog = $('settings-dialog');
  let storage;
  try { storage = window.localStorage; } catch { storage = null; }
  let { settings, available } = readSettings(storage);
  let opener = null;
  let activeTab = 'players';
  let historyVisible = 25;
  const tr = (key, params) => translate(settings.locale, key, params);
  const playerNumber = index => settings.players[index].name.trim() ? null : index + 1;
  const historyKinds = { draw: 'Sorteio', reroll: 'Novo sorteio', slot: 'Nova ficha', offer: 'Opções sorteadas', choice: 'Personagem escolhido' };
  const create = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  function createLocalized(tag, className, key) {
    const element = create(tag,className,tr(key));
    element.dataset.i18n = key;
    return element;
  }

  function renderStorageStatus(saved = available, changed = false) {
    const status = $('storage-status');
    status.classList.toggle('is-error', !saved);
    status.textContent = saved
      ? tr(changed ? 'Alterações salvas neste dispositivo.' : 'Salvamento automático neste dispositivo.')
      : tr('Armazenamento indisponível. As alterações podem ser perdidas ao fechar.');
  }

  function persist() {
    settings.draft = normalizeDraft(settings, settings.draft);
    available = writeSettings(storage, settings);
    renderStorageStatus(available, true);
  }

  function updateDraftReset() {
    $('reset-draft').disabled = !settings.players.some(player => player.character) && !DRAFT_TYPES.some(type => settings.draft[type].length);
    $('reset-draft-confirmation').hidden = true;
  }

  function playerChanges() {
    persist(); renderPlayers(); renderRoster(); onPlayersChange?.();
  }

  function renderHistory() {
    $('tab-history-count').textContent = String(settings.history.length);
    if (activeTab !== 'history') return;
    const filter = $('history-filter').value;
    const filtered = settings.history.filter(entry => !filter || entry.actionId === filter);
    const countLabel = tr(settings.history.length === 1 ? '{count} registro' : '{count} registros',{count:settings.history.length});
    $('history-summary').textContent = countLabel + ' · ' + tr(available ? 'mais recentes primeiro' : 'armazenamento indisponível');
    $('history-empty').hidden = filtered.length > 0;
    $('history-empty-message').textContent = tr(settings.history.length ? 'Nenhum registro para este filtro.' : 'Nenhum sorteio registrado.');
    $('history-limit').textContent = tr('São mantidos os {count} registros mais recentes neste dispositivo.', {count:HISTORY_LIMIT.toLocaleString(settings.locale)});
    const historyDate = new Intl.DateTimeFormat(settings.locale, {dateStyle:'short',timeStyle:'medium'});
    const list = $('history-list');
    list.replaceChildren();
    for (const entry of filtered.slice(0, historyVisible)) {
      const row = create('li', 'history-entry');
      const head = create('div', 'history-entry-head');
      const title = create('h4', '', displayActionLabel(entry.actionId, settings.locale, entry.monsterTerrain));
      const time = create('time', 'history-time', historyDate.format(new Date(entry.at)));
      time.dateTime = new Date(entry.at).toISOString();
      head.append(title, time);
      const label = tr(historyKinds[entry.kind]) + (entry.kind === 'slot' ? ' · ' + tr('posição {count}',{count:entry.slot + 1}) : '') + (entry.player ? ' · ' + displaySavedPlayer(entry.player, entry.playerNumber, settings.locale) : '');
      const event = create('p', 'history-event', label);
      const fiches = create('div', 'history-fiches');
      entry.items.forEach((savedItem,index) => {
        const item = displayResult(savedItem, settings.locale, entry.actionId);
        const fiche = create('div', 'history-fiche' + (entry.kind === 'slot' && entry.slot === index ? ' changed' : ''));
        const image = create('img', '');
        image.src = resolveAsset(item.src); image.alt = ''; image.width = 42; image.height = 42; image.loading = 'lazy';
        const description = create('div', 'history-fiche-text');
        description.append(create('span', 'history-fiche-name', item.name), create('span', 'history-fiche-detail', [item.type, item.detail].filter(Boolean).join(' · ')));
        fiche.append(image, description); fiches.append(fiche);
      });
      row.append(head, event, fiches); list.append(row);
    }
    $('history-more').hidden = filtered.length <= historyVisible;
  }

  function setTab(tab, focus = false) {
    activeTab = tab;
    for (const button of dialog.querySelectorAll('[data-settings-tab]')) {
      const selected = button.dataset.settingsTab === tab;
      button.setAttribute('aria-pressed', String(selected));
      if (selected && focus) button.focus({ preventScroll: true });
    }
    for (const id of ['players','features','history','data']) $('settings-' + id).hidden = tab !== id;
    if (tab === 'history') { historyVisible = 25; renderHistory(); }
    $('reset-all-confirmation').hidden = true;
    $('settings-content').scrollTop = 0;
    $('reset-draft-confirmation').hidden = true;
  }

  function open(tab = 'players', button = document.activeElement) {
    if (dialog.open) { setTab(tab, true); return; }
    opener = button;
    setTab(tab);
    dialog.showModal();
    document.body.classList.add('dialog-open');
    dialog.querySelector('[data-settings-tab="' + tab + '"]').focus({ preventScroll: true });
  }

  function close() {
    if (dialog.open) dialog.close();
  }
  dialog.addEventListener('close', () => {
    document.body.classList.remove('dialog-open');
    if (opener && opener.isConnected && !opener.closest('[hidden]')) opener.focus({ preventScroll: true });
    else $('open-settings').focus({ preventScroll: true });
    opener = null;
  });
  $('open-settings').addEventListener('click', event => open(activeTab, event.currentTarget));
  $('open-history').addEventListener('click', event => open('history', event.currentTarget));
  for (const action of Object.values(ACTIONS)) {
    const option = createLocalized('option', '', action.label);
    option.value = action.id; $('history-filter').append(option);
  }
  $('history-filter').addEventListener('change', () => { historyVisible = 25; renderHistory(); });
  $('history-more').addEventListener('click', () => {
    historyVisible += 25; renderHistory();
    if ($('history-more').hidden) $('history-filter').focus({preventScroll:true});
  });
  $('open-players').addEventListener('click', event => open('players', event.currentTarget));
  $('open-features').addEventListener('click', event => open('features', event.currentTarget));
  $('close-settings').addEventListener('click', close);
  $('done-settings').addEventListener('click', close);
  for (const button of dialog.querySelectorAll('[data-settings-tab]')) {
    button.addEventListener('click', () => setTab(button.dataset.settingsTab));
  }

  function renderRoster() {
    const count = settings.players.length;
    $('roster-summary').textContent = count === 0 ? tr('Nenhum jogador cadastrado') : tr(count === 1 ? '{count} jogador na mesa' : '{count} jogadores na mesa',{count});
    $('open-players').textContent = tr(count ? 'Gerenciar jogadores' : 'Configurar jogadores');
    $('tab-player-count').textContent = String(count);
    const list = $('roster-list');
    list.hidden = count === 0;
    list.replaceChildren();
    settings.players.forEach((player, index) => {
      const name = displayPlayerName(player, index, settings.locale);
      const character = CHARACTER_BY_ID[player.character];
      const row = create('li', 'roster-player');
      if (character) {
        const image = create('img', 'roster-icon');
        image.src = resolveAsset(character.src);
        image.alt = displayCharacterLabel(character.label, settings.locale);
        image.width = 29; image.height = 29;
        row.append(image);
        row.title = name + ' — ' + displayCharacterLabel(character.label, settings.locale);
      } else {
        const placeholder = create('span', 'roster-icon', name[0]?.toUpperCase() || String(index + 1));
        placeholder.setAttribute('aria-hidden', 'true');
        row.append(placeholder);
        row.title = name;
      }
      row.append(create('span', 'roster-player-name', name));
      list.append(row);
    });
  }

  function characterPreview(container, player, index) {
    container.replaceChildren();
    const character = CHARACTER_BY_ID[player.character];
    if (character) {
      const image = create('img', 'character-preview');
      image.src = resolveAsset(character.src);
      image.width = 40; image.height = 40;
      image.alt = '';
      container.append(image);
    } else {
      const avatar = create('span', 'character-preview-placeholder', String(index + 1));
      avatar.setAttribute('aria-hidden', 'true');
      container.append(avatar);
    }
  }

  function refreshCharacterOptions() {
    for (const select of $('player-list').querySelectorAll('[data-character-index]')) {
      const index = Number(select.dataset.characterIndex);
      for (const option of select.options) option.disabled = !availableCharacter(settings, index, option.value);
    }
  }

  function renderPlayers() {
    const list = $('player-list');
    list.replaceChildren();
    $('player-empty').hidden = settings.players.length > 0;
    $('add-player').disabled = settings.players.length >= MAX_PLAYERS;
    $('players-note').textContent = tr('Cadastre os nomes e escolha Bruxos ou Magos na central para iniciar a seleção. A atribuição manual também retira a ficha das opções dos demais.');
    updateDraftReset();
    settings.players.forEach((player, index) => {
      const card = create('article', 'player-config-card');
      const header = create('div', 'player-config-head');
      const title = create('h4', '', tr('Jogador {count}',{count:index+1}));
      const remove = create('button', 'small-button player-remove', tr('Remover'));
      remove.type = 'button';
      remove.disabled = settings.players.length <= MIN_PLAYERS;
      remove.title = tr(remove.disabled ? 'É necessário pelo menos um jogador' : 'Remover jogador');
      remove.setAttribute('aria-label', tr('Remover jogador {count}',{count:index+1}));
      remove.addEventListener('click', () => {
        if (settings.players.length <= MIN_PLAYERS) return;
        settings.players.splice(index, 1);
        playerChanges();
        ($('player-list').querySelector('[data-player-index="' + Math.min(index, settings.players.length - 1) + '"]') || $('add-player')).focus();
      });
      header.append(title, remove);
      const grid = create('div', 'player-config-grid');
      const nameField = create('label', 'player-field');
      nameField.append(create('span', 'player-field-label', tr('Nome')));
      const input = create('input', '');
      input.type = 'text'; input.maxLength = MAX_NAME;
      input.value = player.name; input.placeholder = tr('Jogador {count}',{count:index+1});
      input.autocomplete = 'off'; input.dataset.playerIndex = String(index);
      input.setAttribute('aria-label', tr('Nome do jogador {count}',{count:index+1}));
      input.addEventListener('input', () => {
        settings.players[index].name = input.value;
        persist(); renderRoster(); onPlayersChange?.();
      });
      nameField.append(input);
      const charField = create('label', 'player-field');
      charField.append(create('span', 'player-field-label', tr('Personagem')));
      const selection = create('span', 'character-field');
      const preview = create('span', 'character-preview-wrap');
      characterPreview(preview, player, index);
      const select = create('select', '');
      select.dataset.characterIndex = String(index);
      select.setAttribute('aria-label', tr('Personagem do jogador {count}',{count:index+1}));
      const empty = create('option', '', tr('Sem personagem')); empty.value = '';
      select.append(empty);
      for (const character of CHARACTERS) {
        const option = create('option', '', displayCharacterLabel(character.label,settings.locale));
        option.value = character.id;
        select.append(option);
      }
      select.value = player.character;
      select.addEventListener('change', () => {
        if (!availableCharacter(settings, index, select.value)) { select.value = player.character; return; }
        player.character = select.value;
        characterPreview(preview, player, index);
        refreshCharacterOptions();
        persist(); renderRoster(); updateDraftReset(); onPlayersChange?.();
      });
      selection.append(preview, select);
      charField.append(selection);
      grid.append(nameField, charField);
      card.append(header, grid);
      list.append(card);
    });
    refreshCharacterOptions();
  }

  $('add-player').addEventListener('click', () => {
    if (settings.players.length >= MAX_PLAYERS) return;
    settings.players.push({ name: '', character: '' });
    playerChanges();
    $('player-list').querySelector('[data-player-index="' + (settings.players.length - 1) + '"]')?.focus();
  });

  $('reset-draft').addEventListener('click', () => {
    $('reset-draft-confirmation').hidden = false;
    $('cancel-draft-reset').focus();
  });
  $('cancel-draft-reset').addEventListener('click', () => {
    $('reset-draft-confirmation').hidden = true;
    $('reset-draft').focus();
  });
  $('confirm-draft-reset').addEventListener('click', () => {
    resetDraft(settings);
    persist(); renderPlayers(); renderRoster(); onDraftReset?.();
    $('done-settings').focus();
  });

  $('reset-all').addEventListener('click', () => {
    $('reset-all-confirmation').hidden = false;
    $('cancel-all-reset').focus();
  });
  $('cancel-all-reset').addEventListener('click', () => {
    $('reset-all-confirmation').hidden = true;
    $('reset-all').focus();
  });
  $('confirm-all-reset').addEventListener('click', () => {
    const reset = resetAllSettings(storage);
    settings = reset.settings; available = reset.available;
    // Limpa o painel antes de atualizar as funções, sem iniciar um novo sorteio.
    onGeneralReset?.();
    $('reset-all-confirmation').hidden = true;
    $('history-filter').value = '';
    historyVisible = 25;
    refreshLanguage();
    renderStorageStatus(available, true);
    $('storage-status').textContent = available
      ? tr('Reinício geral concluído. Dados restaurados ao padrão.')
      : tr('Reinício nesta sessão. Não foi possível gravar a redefinição no dispositivo.');
    $('done-settings').focus();
  });

  const groupInputs = new Map();
  const featureInputs = new Map();
  const extraInputs = new Map();
  function updateFeatures() {
    const count = CONFIGURABLE_ACTION_IDS.filter(id => isFeatureEnabled(settings, id)).length;
    const total = CONFIGURABLE_ACTION_IDS.length;
    $('feature-counter').textContent = tr('{count} de {total} ativas',{count,total});
    $('tab-feature-count').textContent = count + '/' + total;
    $('enable-all').disabled = count === total;
    $('disable-all').disabled = !CONFIGURABLE_ACTION_IDS.some(id => id !== 'witchers' && id !== 'mages' && settings.enabled[id]);
    for (const group of CONFIGURABLE_GROUPS) {
      const state = groupState(settings, group);
      const input = groupInputs.get(group.id);
      if (input) { input.checked = state.checked; input.indeterminate = state.mixed; }
      $('group-count-' + group.id).textContent = tr('{count}/{total} ativas',{count:state.count,total:state.total});
      for (const action of group.actions) {
        const control = featureInputs.get(action.id);
        control.checked = settings.enabled[action.id];
        control.setAttribute('aria-label', tr('Ativar {label} ({group})',{label:tr(action.label),group:tr(group.title)}));
        control.disabled = !canSetFeature(settings, action.id, false);
        control.closest('.feature-toggle').classList.toggle('is-required', control.disabled);
      }
    }
    for (const extra of WITCHER_EXTRAS) {
      const input = extraInputs.get(extra.key); input.checked = settings.extras[extra.key];
      input.setAttribute('aria-label', tr('Incluir {label} nos sorteios',{label:tr(extra.label)}));
    }
    $('skellige-checkbox').checked = settings.extras.skellige;
    $('stone-troll-checkbox').checked = settings.extras.stoneTroll;
    onFeaturesChange?.(settings);
  }

  function changeFeatures() {
    persist(); updateFeatures(); updateDraftReset();
  }

  for (const group of CONFIGURABLE_GROUPS) {
    const section = create('section', 'feature-group');
    const header = create('div', 'feature-group-head');
    const heading = create('div', '');
    const title = createLocalized('h4', '', group.title);
    title.id = 'feature-title-' + group.id;
    section.setAttribute('aria-labelledby', title.id);
    const count = create('p', ''); count.id = 'group-count-' + group.id;
    heading.append(title, count);
    header.append(heading);
    if (group.id === 'personagens') {
      const note = createLocalized('span', 'required-category-note', 'Ao menos uma opção');
      note.id = 'required-character-note';
      header.append(note);
    } else {
      const groupLabel = create('label', 'feature-group-toggle');
      const groupInput = create('input', ''); groupInput.type = 'checkbox';
      groupInput.dataset.i18nAria = 'Ativar todos os eventos configuráveis';
      groupInput.addEventListener('change', () => { setGroup(settings, group.id, groupInput.checked); changeFeatures(); });
      groupInputs.set(group.id, groupInput);
      groupLabel.append(createLocalized('span', '', 'Todas'), groupInput);
      header.append(groupLabel);
    }
    section.append(header);
    for (const action of group.actions) {
      const label = create('label', 'feature-toggle');
      const image = create('img', 'feature-icon' + (action.id === 'attack' ? ' attack' : ''));
      image.src = resolveAsset(action.image); image.alt = ''; image.width = 38; image.height = 38;
      const information = create('span', 'feature-info');
      information.append(createLocalized('span', 'feature-label', action.label), createLocalized('span', 'feature-hint', action.hint));
      const switchWrap = create('span', 'switch');
      const input = create('input', ''); input.type = 'checkbox'; input.setAttribute('role', 'switch');
      input.dataset.feature = action.id;
      if (group.id === 'personagens') input.setAttribute('aria-describedby', 'required-character-note');
      input.addEventListener('change', () => { setFeature(settings, action.id, input.checked); changeFeatures(); });
      featureInputs.set(action.id, input);
      switchWrap.append(input, create('span', 'switch-track'));
      label.append(image, information, switchWrap);
      section.append(label);
    }
    if (group.id === 'personagens') {
      const extras = create('div', 'extra-options');
      const heading = create('div', 'extra-heading');
      heading.append(createLocalized('h5', '', 'Fichas opcionais'), createLocalized('p', '', 'Habilite estas fichas na seleção de bruxos. A Caçada Selvagem usa apenas personagens já escolhidos e a Taverna.'));
      extras.append(heading);
      for (const extra of WITCHER_EXTRAS) {
        const label = create('label', 'extra-row');
        const image = create('img', 'extra-icon');
        image.src = resolveAsset(extra.src); image.alt = ''; image.width = 42; image.height = 42;
        const info = create('span', 'feature-info');
        info.append(createLocalized('span', 'feature-label', extra.label));
        const checkbox = create('input', 'extra-checkbox');
        checkbox.type = 'checkbox';
        checkbox.dataset.extra = extra.key;
        checkbox.addEventListener('change', () => { settings.extras[extra.key] = checkbox.checked; changeFeatures(); });
        extraInputs.set(extra.key, checkbox);
        label.append(image, info, checkbox);
        extras.append(label);
      }
      section.append(extras);
    }
    $('feature-groups').append(section);
  }

  // Monstros seguem obrigatórios. Apenas esta ficha pode ser excluída.
  const monsterSection = create('section', 'feature-group');
  const monsterHeader = create('div', 'feature-group-head');
  const monsterTitle = createLocalized('h4', '', 'Monstros');
  monsterTitle.id = 'feature-title-monster-options';
  monsterSection.setAttribute('aria-labelledby', monsterTitle.id);
  monsterHeader.append(monsterTitle);
  const trollLabel = create('label', 'feature-toggle');
  const trollImage = create('img', 'feature-icon');
  trollImage.src = resolveAsset(STONE_TROLL.src);
  trollImage.alt = ''; trollImage.width = 38; trollImage.height = 38;
  const trollInfo = create('span', 'feature-info');
  trollInfo.append(createLocalized('span', 'feature-label', STONE_TROLL.label),
    createLocalized('span', 'feature-hint', 'Inclui esta ficha no sorteio de monstros de nível III.'));
  const trollCheckbox = create('input', 'extra-checkbox');
  trollCheckbox.id = 'stone-troll-checkbox';
  trollCheckbox.type = 'checkbox';
  trollCheckbox.dataset.i18nAria = 'Habilitar Troll de Pedra';
  trollCheckbox.addEventListener('change', () => { settings.extras.stoneTroll = trollCheckbox.checked; changeFeatures(); });
  trollLabel.append(trollImage, trollInfo, trollCheckbox);
  monsterSection.append(monsterHeader, trollLabel);
  $('feature-groups').append(monsterSection);

  // Skellige é uma expansão, não um sorteio independente. Os Portos aparecem
  // automaticamente na central quando a expansão está habilitada.
  const expansionSection = create('section', 'feature-group');
  const expansionHeader = create('div', 'feature-group-head');
  const expansionTitle = createLocalized('h4', '', 'Expansões');
  expansionTitle.id = 'feature-title-expansoes';
  expansionSection.setAttribute('aria-labelledby', expansionTitle.id);
  expansionHeader.append(expansionTitle);
  const expansionLabel = create('label', 'feature-toggle');
  const expansionImage = create('img', 'feature-icon');
  expansionImage.src = resolveAsset('./token/boat.webp');
  expansionImage.alt = ''; expansionImage.width = 38; expansionImage.height = 38;
  const expansionInfo = create('span', 'feature-info');
  expansionInfo.append(create('span', 'feature-label', 'Skellige'), createLocalized('span', 'feature-hint', 'Ativa Portos e acrescenta 3 locais aos sorteios.'));
  const expansionCheckbox = create('input', 'extra-checkbox');
  expansionCheckbox.id = 'skellige-checkbox';
  expansionCheckbox.type = 'checkbox';
  expansionCheckbox.dataset.i18nAria = 'Habilitar Skellige';
  expansionCheckbox.addEventListener('change', () => { setSkellige(settings, expansionCheckbox.checked); changeFeatures(); });
  expansionLabel.append(expansionImage, expansionInfo, expansionCheckbox);
  expansionSection.append(expansionHeader, expansionLabel);
  $('feature-groups').append(expansionSection);

  $('enable-all').addEventListener('click', () => {
    for (const group of CONFIGURABLE_GROUPS) setGroup(settings, group.id, true);
    changeFeatures();
  });
  $('disable-all').addEventListener('click', () => {
    disableOptionalFeatures(settings);
    changeFeatures();
  });

  function refreshLanguage() {
    applyTranslations(document, settings.locale);
    $('language-select').value = settings.locale;
    onLanguageChange?.(settings.locale);
    renderPlayers(); renderRoster(); renderHistory(); updateFeatures();
  }

  $('language-select').addEventListener('change', event => {
    settings.locale = normalizeLocale(event.currentTarget.value);
    persist(); refreshLanguage(); renderStorageStatus(available, true);
  });

  // Sincroniza preferências alteradas em outra aba do mesmo navegador.
  window.addEventListener('storage', event => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    const loaded = readSettings(storage);
    settings = loaded.settings; available = loaded.available;
    if (event.newValue === null || JSON.stringify(settings) === JSON.stringify(defaultSettings())) {
      onGeneralReset?.();
      $('history-filter').value = '';
      $('reset-all-confirmation').hidden = true;
      historyVisible = 25;
    }
    refreshLanguage(); renderStorageStatus();
  });

  refreshLanguage(); renderStorageStatus();
  return {
    isEnabled: id => isFeatureEnabled(settings, id),
    drawOptions: () => drawOptions(settings),
    open,
    recordDraw(actionId, kind, items, slot, monsterTerrain) {
      if (appendHistory(settings, {actionId,kind,items,slot,monsterTerrain})) { persist(); renderHistory(); }
    },
    draftState(type) {
      const before = JSON.stringify(settings.draft);
      const previous = [...settings.draft[type]];
      const index = nextDraftPlayer(settings);
      const offer = ensureDraftOffer(settings, type);
      const offerItems = offer.map(id => draftResult(type, id));
      if (JSON.stringify(settings.draft) !== before) {
        if (index !== -1) appendOfferHistory(settings, type, previous, offerItems, playerName(settings.players[index], index), Date.now(), playerNumber(index));
        persist(); updateDraftReset(); renderHistory();
      }
      return {
        index, total: settings.players.length,
        name: index !== -1 ? displayPlayerName(settings.players[index], index, settings.locale) : '',
        items: offerItems,
        categories: DRAFT_TYPES.map(id => ({
          id, enabled: isFeatureEnabled(settings, id),
          remaining: eligibleDraftCharacters(settings, id).length
        })),
        assigned: settings.players.filter(player => player.character).length
      };
    },
    chooseCharacter(type, id) {
      const index = nextDraftPlayer(settings);
      const previous = [...settings.draft[type]];
      if (!selectDraftCharacter(settings, type, id)) return false;
      appendHistory(settings, { actionId: type, kind: 'choice', items: [draftResult(type, id)], player: playerName(settings.players[index], index), playerNumber:playerNumber(index) });
      const next = nextDraftPlayer(settings);
      if (next !== -1) appendOfferHistory(settings, type, previous, settings.draft[type].map(id => draftResult(type, id)), playerName(settings.players[next], next), Date.now(), playerNumber(next));
      persist(); renderPlayers(); renderRoster(); renderHistory();
      return true;
    }
  };
}
