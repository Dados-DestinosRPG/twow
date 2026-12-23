// A escolha do terreno é uma etapa do botão de nível, não um sorteio separado.
import { ACTIONS, MONSTER_TERRAINS } from './logic.mjs';
import { translate } from './i18n.mjs';

export function initializeMonsterChooser({ root = document, onChoose, getLocale, resolveAsset = src => src }) {
  const dialog = root.getElementById('monster-chooser');
  const title = root.getElementById('monster-chooser-title');
  const levelIcon = root.getElementById('monster-chooser-level-icon');
  const grid = root.getElementById('monster-terrain-grid');
  const cancel = root.getElementById('monster-chooser-cancel');
  const choices = [];
  let pending = null;
  let opener = null;
  let downOutside = false;
  const tr = key => translate(getLocale(), key);
  function create(tag, className) {
    const element = root.createElement(tag);
    if (className) element.className = className;
    return element;
  }
  function icon(terrain) {
    const img = create('img');
    img.src = resolveAsset(ACTIONS[terrain].image);
    img.alt = '';
    img.width = 51;
    img.height = 51;
    return img;
  }
  function label(key, className) {
    const span = create('span', className);
    span.dataset.i18n = key;
    span.textContent = tr(key);
    return span;
  }
  function close(restoreFocus = true) {
    if (!dialog.open) return;
    const previous = opener;
    pending = null;
    opener = null;
    downOutside = false;
    dialog.close();
    root.body.classList.remove('monster-chooser-open');
    if (restoreFocus) previous?.focus({ preventScroll: true });
  }
  for (const terrain of ['all', ...MONSTER_TERRAINS]) {
    const button = create('button', 'monster-terrain-choice');
    button.type = 'button';
    button.dataset.terrain = terrain;
    if (terrain === 'all') {
      const icons = create('span', 'monster-terrain-all-icons');
      icons.setAttribute('aria-hidden', 'true');
      icons.append(...MONSTER_TERRAINS.map(icon));
      button.append(icons, label('Todos os locais', 'monster-terrain-choice-label'), label('Sorteio geral', 'monster-terrain-choice-hint'));
    } else {
      button.append(icon(terrain), label(ACTIONS[terrain].label, 'monster-terrain-choice-label'));
    }
    button.addEventListener('click', () => {
      if (!dialog.open || !pending) return;
      const action = pending;
      close(false);
      onChoose(action, terrain);
    });
    choices.push(button);
    grid.append(button);
  }

  function refreshLanguage() {
    if (pending) title.textContent = translate(getLocale(), 'Monstros · {level}', {level:tr(ACTIONS[pending].label)});
    for (const element of grid.querySelectorAll('[data-i18n]')) element.textContent = tr(element.dataset.i18n);
  }
  function open(actionId, button) {
    if (!ACTIONS[actionId]?.monsterLevel || dialog.open) return false;
    pending = actionId;
    opener = button;
    downOutside = false;
    levelIcon.src = resolveAsset(ACTIONS[actionId].image);
    refreshLanguage();
    dialog.showModal();
    root.body.classList.add('monster-chooser-open');
    choices[0].focus({ preventScroll: true });
    return true;
  }
  function outside(event) {
    if (event.target !== dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  }
  cancel.addEventListener('click', () => close());
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('pointerdown', event => { downOutside = outside(event); });
  dialog.addEventListener('click', event => {
    const dismiss = downOutside && outside(event);
    downOutside = false;
    if (dismiss) close();
  });
  dialog.addEventListener('close', () => {
    if (!dialog.open) {
      pending = null;
      opener = null;
      downOutside = false;
      root.body.classList.remove('monster-chooser-open');
    }
  });
  return { open, close, refreshLanguage };
}
