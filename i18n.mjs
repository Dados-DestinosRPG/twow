import { ACTIONS, monsterTerrainFor } from './logic.mjs';
// Tradução somente da apresentação: IDs, regras e dados armazenados são independentes do idioma.
export const LOCALES = Object.freeze(['pt-BR', 'en-US']);
export const DEFAULT_LOCALE = 'pt-BR';
export function normalizeLocale(locale) {
  const match = typeof locale === 'string' && LOCALES.find(item => item.toLowerCase() === locale.toLowerCase());
  return match || DEFAULT_LOCALE;
}

export const EN = Object.freeze({
  'Auxiliar de sorteios para as partidas de The Witcher: The Old World.': 'Random draw companion for The Witcher: The Old World.',
  'Ir para os sorteios': 'Skip to draws',
  'Instalar app': 'Install app',
  'Configurações': 'Settings',
  'Ajustes': 'Settings',
  'Central de sorteios': 'Draw center',
  'Sorteie personagens, monstros, locais e eventos.': 'Draw characters, monsters, locations and events.',
  'Jogadores da partida': 'Players in the game',
  'Mesa da partida': 'Player party',
  'Configurar jogadores': 'Set up players',
  'Gerenciar jogadores': 'Manage players',
  'Categorias de sorteio': 'Draw categories',
  'Personagens': 'Characters',
  'Monstros': 'Monsters',
  'Exploração': 'Exploration',
  'Eventos': 'Events',
  'Eventos e viagens': 'Events and travel',
  'Nenhuma funcionalidade ativa': 'No active features',
  'Ative os sorteios que deseja usar nesta partida.': 'Enable the draws you want to use in this game.',
  'Configurar funcionalidades': 'Configure features',
  'Ative o JavaScript para utilizar os sorteios.': 'Enable JavaScript to use the draws.',
  'Na mesa': 'At the table',
  'Resultado': 'Result',
  'Escolha um sorteio.': 'Choose a draw.',
  'Histórico': 'History',
  'Expandir': 'Expand',
  'Recolher': 'Collapse',
  'Expandir resultado': 'Expand result',
  'Recolher resultado': 'Collapse result',
  'Tipo de personagem': 'Character type',
  'Bruxos': 'Witchers',
  'Magos': 'Mages',
  'Nenhum resultado ainda': 'No results yet',
  'Selecione uma opção para lançar a sorte.': 'Choose an option to make a draw.',
  'Toque em uma ficha para sortear apenas ela novamente.': 'Tap a token to redraw only that token.',
  'Sortear novamente': 'Draw again',
  'Limpar': 'Clear',
  'Personalize sua mesa.': 'Customize your game.',
  'Fechar configurações': 'Close settings',
  'Idioma': 'Language',
  'Seções das configurações': 'Settings sections',
  'Jogadores': 'Players',
  'Funcionalidades': 'Features',
  'Dados': 'Data',
  'De 1 a 5 participantes.': '1 to 5 players.',
  '+ Adicionar': '+ Add',
  'Sua mesa está vazia.': 'Your party is empty.',
  'Adicione o primeiro jogador para montar o grupo.': 'Add the first player to set up your party.',
  'Reiniciar seleção de personagens': 'Reset character selection',
  'Limpar todas as fichas escolhidas e sortear novas opções? Os nomes dos jogadores serão mantidos.': 'Clear all chosen characters and draw new options? Player names will be kept.',
  'Cancelar': 'Cancel',
  'Reiniciar': 'Reset',
  'Sorteios configuráveis': 'Configurable draws',
  'Personalize personagens, fichas opcionais, eventos e expansões. Combate e exploração ficam sempre ativos.': 'Customize characters, optional tokens, events and expansions. Combat and exploration are always enabled.',
  'Ativar todos': 'Enable all',
  'Desativar eventos': 'Disable events',
  'Histórico de sorteios': 'Draw history',
  'Filtrar por sorteio': 'Filter by draw',
  'Todos os sorteios': 'All draws',
  'Nenhum sorteio registrado.': 'No draws recorded.',
  'Ver mais registros': 'Show more records',
  'Dados da partida': 'Game data',
  'Gerencie as informações salvas neste dispositivo.': 'Manage the data saved on this device.',
  'Reinício geral': 'Full reset',
  'Apaga jogadores, personagens, histórico e ofertas pendentes. Restaura todas as configurações, expansões e o idioma ao padrão de instalação.': 'Deletes players, characters, history and pending offers. Restores all settings, expansions and language to installation defaults.',
  'O aplicativo não será desinstalado e seu cache offline será mantido.': 'The app stays installed and retains its offline cache.',
  'Reiniciar tudo': 'Reset everything',
  'Confirma o reinício geral?': 'Confirm full reset?',
  'Esta ação é irreversível.': 'This action cannot be undone.',
  'Apagar e reiniciar': 'Delete and reset',
  'Alterações salvas no dispositivo.': 'Changes saved on this device.',
  'Concluir': 'Done',
  'Alterações salvas neste dispositivo.': 'Changes saved on this device.',
  'Salvamento automático neste dispositivo.': 'Automatically saved on this device.',
  'Armazenamento indisponível. As alterações podem ser perdidas ao fechar.': 'Storage unavailable. Changes may be lost when you close the app.',
  'Sorteio': 'Draw',
  'Novo sorteio': 'Redraw',
  'Nova ficha': 'Redrawn token',
  'Opções sorteadas': 'Drawn options',
  'Personagem escolhido': 'Chosen character',
  '{count} registro': '{count} record',
  '{count} registros': '{count} records',
  'mais recentes primeiro': 'newest first',
  'armazenamento indisponível': 'storage unavailable',
  'Nenhum registro para este filtro.': 'No records match this filter.',
  'São mantidos os {count} registros mais recentes neste dispositivo.': 'The {count} most recent records are saved on this device.',
  'posição {count}': 'position {count}',
  'Nenhum jogador cadastrado': 'No players added',
  '{count} jogador na mesa': '{count} player in the party',
  '{count} jogadores na mesa': '{count} players in the party',
  'Jogador {count}': 'Player {count}',
  'Cadastre os nomes e escolha Bruxos ou Magos na central para iniciar a seleção. A atribuição manual também retira a ficha das opções dos demais.': 'Enter player names and select Witchers or Mages in the draw center to begin. Manual assignments also remove that token from other players’ options.',
  'Remover': 'Remove',
  'É necessário pelo menos um jogador': 'At least one player is required',
  'Remover jogador': 'Remove player',
  'Remover jogador {count}': 'Remove player {count}',
  'Nome': 'Name',
  'Nome do jogador {count}': 'Player {count} name',
  'Personagem': 'Character',
  'Personagem do jogador {count}': 'Player {count} character',
  'Sem personagem': 'No character',
  'Reinício geral concluído. Dados restaurados ao padrão.': 'Full reset completed. Defaults restored.',
  'Reinício nesta sessão. Não foi possível gravar a redefinição no dispositivo.': 'Reset for this session only. Could not save the reset on this device.',
  '{count} de {total} ativas': '{count} of {total} enabled',
  '{count}/{total} ativas': '{count}/{total} enabled',
  'Ao menos uma opção': 'At least one option',
  'Ativar todos os eventos configuráveis': 'Enable all configurable events',
  'Todas': 'All',
  'Ativar {label} ({group})': 'Enable {label} ({group})',
  'Fichas opcionais': 'Optional tokens',
  'Habilite estas fichas na seleção de bruxos. A Caçada Selvagem usa apenas personagens já escolhidos e a Taverna.': 'Enable these tokens for witcher selection. The Wild Hunt uses only selected characters and the tavern.',
  'Incluir {label} nos sorteios': 'Include {label} in draws',
  'Expansões': 'Expansions',
  'Ativa Portos e acrescenta 3 locais aos sorteios.': 'Enables Ports and adds 3 locations to the draws.',
  'Habilitar Skellige': 'Enable Skellige',
  'Troll de Pedra': 'Rock Troll',
  'Habilitar Troll de Pedra': 'Enable Rock Troll',
  'Inclui esta ficha no sorteio de monstros de nível III.': 'Includes this token in Level III monster draws.',
  'Seleção de bruxos e magos': 'Witcher and mage selection',
  'Escolher personagem': 'Choose character',
  'Caçadas e combate': 'Hunts and combat',
  'Nível I': 'Level I',
  'Nível II': 'Level II',
  'Nível III': 'Level III',
  'Escolher terreno': 'Choose terrain',
  'Escolher terreno para {label}': 'Choose terrain for {label}',
  'Monstros · {level}': 'Monsters · {level}',
  'Escolha o terreno do sorteio.': 'Choose a terrain for the draw.',
  'Todos os locais': 'All locations',
  'Sorteio geral': 'Unrestricted draw',
  'Ataque': 'Attack',
  '1 ficha': '1 token',
  'Destinos por tipo de terreno': 'Destinations by terrain',
  'Floresta': 'Forest',
  'Montanha': 'Mountain',
  'Água': 'Water',
  '1 local': '1 location',
  'Rotas e encontros especiais': 'Routes and special encounters',
  '2 locais': '2 locations',
  'Portos': 'Ports',
  '3 locais': '3 locations',
  'Caçada Selvagem': 'Wild Hunt',
  '3 fichas · jogadores + Taverna': '3 tokens · players + Tavern',
  'Sortear {label} — {hint}': 'Draw {label} — {hint}',
  'Nenhum personagem escolhido. Somente a Taverna está disponível.': 'No characters selected. Only the tavern is available.',
  'Personagens da partida e Taverna. Toque em uma ficha para sortear novamente.': 'Selected characters and tavern. Tap a token to redraw it.',
  'Escolha de personagens': 'Character selection',
  '{count} de {total} personagens escolhidos': '{count} of {total} characters selected',
  '{count} ficha sorteada': '{count} token drawn',
  '{count} fichas sorteadas': '{count} tokens drawn',
  'Vez de {name}': '{name}’s turn',
  'Grupo completo!': 'Party complete!',
  'Nenhuma ficha disponível': 'No tokens available',
  'Todos os jogadores escolheram seu personagem. Confira a mesa ou reinicie a seleção nas configurações.': 'Every player has chosen a character. Check your party or reset selection in settings.',
  'Escolha a outra categoria, se estiver disponível.': 'Choose the other category, if available.',
  'Fechar seleção': 'Close selection',
  'Última ficha disponível nesta categoria. Toque para confirmar.': 'Last token available in this category. Tap to confirm.',
  'Escolha uma das fichas. A outra fica para o próximo jogador.': 'Choose one token. The other remains for the next player.',
  'Escolher': 'Choose',
  'Seleção concluída. Todos os jogadores possuem personagens.': 'Selection complete. All players have characters.',
  '{turn}. {label}: {count} opções.': '{turn}. {label}: {count} options.',
  'Resultado limpo.': 'Result cleared.',
  'Caçada Selvagem: resultado limpo porque os personagens da mesa mudaram.': 'Wild Hunt: result cleared because the party changed.',
  'Local': 'Location',
  'Bruxo': 'Witcher',
  'Mago': 'Mage',
  'Mantícora': 'Manticore',
  'Monstro': 'Monster',
  'Combate': 'Combat',
  'Taverna': 'Tavern',
  'Ilha das Brumas': 'Isle of Mists',
  'Ficha {count}': 'Token {count}',
  'Nível {count}': 'Level {count}',
  '{type} · Ficha {count}': '{type} · Token {count}',
  'Prévia': 'Preview'
});

export function translate(locale, source, params = {}) {
  const phrase = normalizeLocale(locale) === 'en-US' ? (Object.hasOwn(EN, source) ? EN[source] : source) : source;
  return String(phrase ?? '').replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(params, key) ? String(params[key]) : match);
}

export function displayActionLabel(actionId, locale, monsterTerrain) {
  const level = translate(locale, ACTIONS[actionId]?.label || 'Resultado');
  const terrain = monsterTerrainFor(actionId, monsterTerrain);
  return terrain === 'all' ? level : level + ' · ' + translate(locale, ACTIONS[terrain].label);
}

// Aplicada a elementos estáticos e à navegação; dados fornecidos pelo jogador nunca usam data-i18n.
export function applyTranslations(root, locale) {
  const tr = (key, params) => translate(locale, key, params);
  root.documentElement?.setAttribute('lang', normalizeLocale(locale));
  const manifest = root.querySelector('link[rel="manifest"]');
  const href = normalizeLocale(locale) === 'en-US' ? './manifest.en-us.json' : './manifest.json';
  if (manifest && manifest.getAttribute('href') !== href) manifest.setAttribute('href', href);
  for (const element of root.querySelectorAll('[data-i18n]')) element.textContent = tr(element.dataset.i18n);
  for (const element of root.querySelectorAll('[data-i18n-aria]')) element.setAttribute('aria-label', tr(element.dataset.i18nAria));
  for (const element of root.querySelectorAll('[data-i18n-content]')) element.setAttribute('content', tr(element.dataset.i18nContent));
}

export function displayPlayerName(player, index, locale) {
  return player.name.trim() || translate(locale, 'Jogador {count}', {count:index + 1});
}

// Os registros anteriores a 2.7.0 não distinguem o nome padrão de um nome digitado igual a ele.
export function displaySavedPlayer(name, playerNumber, locale) {
  const legacy = playerNumber === undefined && /^Jogador ([1-5])$/.exec(name || '');
  const number = Number.isInteger(playerNumber) ? playerNumber : legacy ? Number(legacy[1]) : null;
  return number ? translate(locale, 'Jogador {count}', {count:number}) : name;
}

export function displayCharacterLabel(label, locale) {
  const match = /^(Bruxo|Mago) · Ficha (\d+)$/.exec(label);
  return match ? translate(locale, '{type} · Ficha {count}', {type:translate(locale,match[1]),count:match[2]}) : translate(locale,label);
}

export function displayResult(item, locale, actionId) {
  const isWildPlayer = actionId === 'wild' && /^\.\/(witchers|mages)\//.test(item.src);
  const detailMatch = /^Ficha (\d+)$/.exec(item.detail || '');
  const levelMatch = /^Nível (\d+)$/.exec(item.type || '');
  return {
    ...item,
    name: isWildPlayer ? displaySavedPlayer(item.name, item.playerNumber, locale) : translate(locale,item.name),
    type: levelMatch ? translate(locale, 'Nível {count}', {count:levelMatch[1]}) : translate(locale,item.type),
    detail: detailMatch ? translate(locale, 'Ficha {count}', {count:detailMatch[1]}) : translate(locale,item.detail || '')
  };
}
