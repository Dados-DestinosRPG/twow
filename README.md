# Random TWOW · v2.9.1

Auxiliar de partida para The Witcher: The Old World, refatorado a partir da versão 1.9.1 de Dados & Destinos RPG. A versão 2.9.1 integra o seletor de terreno diretamente aos três botões de nível dos monstros, mantendo os sorteios gerais, os recursos anteriores e os dois idiomas.

## Visão geral

- Interface em português do Brasil (pt-BR) e inglês dos EUA (en-US), com tema escuro, detalhes de bronze e fichas originais do projeto.
- Navegação por categorias, 12 atalhos de sorteio, sorteio direcionado de monstros e painel de resultados adaptável.
- **Sorteio por terreno:** toque no botão Nível I, II ou III da seção Monstros. Um seletor modal abre (painel inferior em smartphones, janela central em telas maiores), com quatro botões ilustrados: Todos os locais, Floresta, Água e Montanha. Toque na opção para sortear imediatamente um monstro do nível escolhido e um local elegível; não há botão de confirmação adicional. Cancelar, pressionar Escape ou tocar fora fecha o seletor sem sortear nem modificar o resultado anterior. Todos os locais conserva o sorteio geral. O filtro escolhe apenas o conjunto de locais; Skellige e Troll de Pedra continuam respeitados. As repetições completas/individuais e o histórico conservam o filtro do resultado atual. O botão Ataque permanece direto e não exibe o seletor. Nenhuma preferência de terreno é salva: a escolha é feita a cada novo sorteio.
- Fora da seleção de personagens, repita todo o sorteio ou toque em uma ficha para repetir somente seu resultado. Sorteios de múltiplos locais mantêm resultados distintos; a Caçada Selvagem continua permitindo repetições.
- Menu Ajustes com duas seções: Jogadores e Funcionalidades. Adicione, edite ou remova jogadores, respeitando a quantidade de 1 a 5, com atribuição opcional de ficha de bruxo/mago e prevenção de fichas duplicadas.
- Ajuste Bruxos, Magos, Carpeado e Caçada Selvagem; pelo menos Bruxos ou Magos deve permanecer ativo. Os sorteios de monstros de níveis I, II e III, Ataque, Floresta, Montanha e Água ficam permanentemente ativos; suas funções não podem ser desativadas. Desativar eventos desativa somente Carpeado e Caçada Selvagem, sem alterar a expansão Skellige. Opções configuráveis desativadas são ocultadas da central.
- **Troll de Pedra / Rock Troll:** Configurações > Funcionalidades > Monstros. A caixa marcada inclui exclusivamente a ficha `monster/3/6.webp` no sorteio de monstros de nível III. Desmarcada, restam as fichas 1–5 e 7, tanto no sorteio completo quanto na repetição individual. O nível III permanece disponível e nenhum outro baralho é afetado. A preferência é salva no dispositivo; a ficha começa habilitada para conservar o comportamento anterior. Um resultado ativo inválido é limpo ao desativá-la; registros históricos são preservados.
- Skellige: nova caixa de seleção na área Expansões, desmarcada por padrão. Habilita o sorteio de Portos e disponibiliza token/19.webp, token/20.webp e token/21.webp. Os locais entram nos respectivos terrenos (montanha, água e floresta), localização geral de monstros, Carpeado e Portos. Na desativação, os três locais saem dos sorteios e Portos desaparece; resultados que deixarem de ser válidos serão limpos. A configuração é persistida separadamente dos outros sorteios.
- Ciri (witchers/6.webp) e Mantícora (witchers/7.webp) são opcionais, desmarcadas por padrão. As caixas controlam somente o conjunto de bruxos disponíveis para escolha. A Caçada Selvagem considera as fichas efetivamente atribuídas, inclusive Ciri ou Mantícora se já estiverem em jogo. Os IDs 6 e 7 de outros tipos de ficha não são afetados. Desativar essas opções não apaga fichas já atribuídas a jogadores; elas deixam de aparecer nas ofertas pendentes.
- Preferências são salvas automaticamente em localStorage, com chave versionada `random-twow.settings.v1`. Funcionam sem servidor e são restauradas ao reabrir o app no mesmo navegador e origem. Apagar os dados do site, usar outro dispositivo/perfil ou a navegação privada pode afetar a persistência. Se o armazenamento estiver indisponível, o aplicativo continua funcionando e exibe um aviso.
- Seleção de personagens: escolha Bruxos ou Magos na central. O primeiro jogador sem ficha recebe duas opções distintas daquela categoria. Ao escolher uma ficha, ela é atribuída ao jogador, retirada do conjunto de opções e substituída por outra, enquanto a ficha não escolhida permanece na mesma posição. O próximo jogador pode continuar na categoria atual ou alternar para a outra, se habilitada. Cada categoria conserva sua oferta; fechá-la, alternar a categoria ou recarregar não sorteia novamente as fichas ainda disponíveis. Se restar uma única ficha na categoria, apenas ela é exibida. A seleção termina quando todos os jogadores têm ficha.
- **Caçada Selvagem:** sorteia três fichas com reposição. O conjunto contém uma ficha por personagem atribuído aos jogadores cadastrados, mais Taverna, com a mesma probabilidade por ficha. Jogadores sem personagem, ofertas pendentes e personagens não atribuídos ficam fora. Cada resultado identifica o jogador pelo nome (ou número padrão) e mostra seu personagem. Sem fichas atribuídas, somente Taverna é elegível. A repetição de uma ficha ou do conjunto inteiro usa as escolhas atuais. Remoções e trocas invalidam resultados que já não pertençam à mesa; renomear um jogador atualiza seu rótulo.
- Fichas atribuídas (inclusive manualmente) não entram na seleção dos demais jogadores. A seleção e as ofertas são persistidas. Os demais resultados são registrados no histórico, mas o painel de resultado atual não é reaberto automaticamente. Para iniciar outra partida, use **Configurações > Jogadores > Reiniciar seleção de personagens** e confirme. Os nomes, preferências e histórico são mantidos.
- **Histórico de sorteios:** disponível no botão Histórico junto ao painel de resultados e em Configurações > Histórico. Registra sorteios completos, repetições, novas ofertas de personagens e escolhas confirmadas, com data, horário, nomes e fichas. Ofertas idênticas reabertas não geram registros duplicados. Os registros são exibidos em ordem inversa à inclusão, com filtro por sorteio e carregamento de 25 em 25. São mantidos até os 1.000 registros mais recentes no dispositivo. O histórico começa vazio ao atualizar, pois versões anteriores não registravam resultados.
- **Idioma:** no topo de Configurações, escolha Português (Brasil) ou English (US). A preferência é local e persistente. A troca traduz menus, categorias, resultados, nomes padrão dos jogadores, histórico, datas, acessibilidade e descrições do manifesto; não repete sorteios ou modifica fichas, nomes personalizados, imagens, regras ou probabilidades. Nomes próprios e o rótulo Carpeado são conservados. As fichas gráficas não são traduzidas.
- **Reinício geral:** Configurações > Dados > Reiniciar tudo. Após confirmação, sobrescreve somente a chave de dados deste aplicativo com os padrões de instalação: 1 jogador sem nome ou ficha, ofertas e histórico vazios, funcionalidades padrão, expansões desativadas, Troll de Pedra habilitado e idioma português (Brasil). O resultado atual é fechado e o cache offline e a instalação permanecem. Se o armazenamento não estiver disponível, o aplicativo informa que a redefinição não pôde ser gravada.
- Controle de foco para teclado, nomes acessíveis para botões, respeito à redução de movimento e áreas de toque adequadas.
- PWA sem dependências externas ou processo de build. O service worker precacheia todos os recursos do aplicativo após o primeiro acesso bem-sucedido. O manifesto foi corrigido para o subdiretório do GitHub Pages e permite uso em paisagem.

## Publicar no GitHub Pages

1. Faça backup ou crie uma branch antes de substituir a versão publicada.
2. Extraia este ZIP. Copie **o conteúdo da pasta twow-main** para a raiz do repositório `Dados-DestinosRPG/twow`; não crie uma pasta aninhada dentro do repositório.
3. Commit e push segundo a configuração atual do GitHub Pages.
4. Abra `https://dados-destinosrpg.github.io/twow/` após o deploy. Se a versão anterior continuar aparecendo, recarregue a página e, se necessário, feche/reabra o PWA. O service worker foi atualizado para v2.9.1, substituindo apenas caches antigos do Random TWOW.
5. Faça um sorteio, aguarde o cache inicial e teste novamente com a rede desconectada. A instalação como app depende do navegador; em navegadores Chromium compatíveis o botão Instalar app aparece quando o evento de instalação está disponível. No iOS use Compartilhar > Adicionar à Tela de Início.

## Testar localmente

É necessário servir a pasta através de HTTP (localhost) ou HTTPS; não abra o index.html diretamente por file://, pois o navegador pode impedir módulos e service workers.

```sh
python3 -m http.server 8000
```

Acesse http://localhost:8000/.

Testes automatizados sem instalação de dependências (Node.js 20+):

```sh
node --test tests/*.test.mjs
```

## Organização

- `index.html`: estrutura, acessibilidade e metadados.
- `style.css`: sistema visual e breakpoints.
- `logic.mjs`: definição das regras e sorteios.
- `i18n.mjs`: dicionário de traduções, localização de resultados, histórico e nomes padrão.
- `history.mjs`: normalização e registro dos sorteios, controle do tamanho do histórico.
- `draft.mjs`: controle de ofertas independentes, turnos, reposição e reinício.
- `app.js`: interação, estado e renderização da central de sorteios.
- `monster-chooser.mjs`: seletor modal de terreno, acionado pelos botões de nível.
- `settings.mjs`: esquema, validação, persistência e regras de configuração.
- `settings-ui.mjs`: interação e renderização de jogadores e funcionalidades.
- `manifest.json` e `service-worker.js`: instalação e offline.
- `tests/`: verificações de lógica, ativos e política de cache.

Quando alterar arquivos de produção, incremente o nome do cache no service worker e mantenha a lista ASSETS atualizada. Caso sejam adicionados novos recursos, inclua-os nela para continuarem disponíveis offline.

## Notas de validação

Os 12 fluxos de sorteio são verificados nos testes automatizados. No Chromium, foram verificados cadastro, edição, remoção, seleção de ficha, bloqueio de fichas já atribuídas, ativação individual e por categoria, desativação das funções opcionais, reativação e restauração após recarregar. Foram inspecionadas visualmente as versões desktop, telefone (390 px) e tablet (768 px). Na versão 2.8.0, 52 testes automatizados validam as regras, incluindo internacionalização, histórico, reinício geral, Caçada Selvagem com o elenco atual, seleção, persistência, compatibilidade e cache. A inspeção visual anterior não cobre as mudanças das versões 2.4.0 a 2.8.0 (o executável do Chromium não estava disponível no ambiente de teste); ainda é recomendado testar a instalação e o modo avião em aparelhos reais depois do deploy GitHub Pages.

As imagens originais do projeto foram preservadas. O app é um auxiliar não oficial de partida.

**Preferências anteriores:** a chave de armazenamento foi mantida. Configurações sem jogadores recebem um jogador padrão; acima de cinco, os cinco primeiros são mantidos. Caso Bruxos e Magos estejam desativados na configuração antiga, Bruxos é reativado. As novas fichas opcionais começam desativadas, salvo se já houver preferência salva.

**Migração 2.2.1:** as sete funções fixas são reativadas mesmo que estivessem desativadas em versões anteriores. As demais preferências permanecem intactas.

**Migração 2.3.0:** Skellige começa desativada caso ainda não haja uma preferência explícita. O estado antigo de Portos não é reutilizado para habilitar automaticamente a expansão.

**Migração 2.4.0:** fichas anteriormente atribuídas são preservadas e ficam excluídas das ofertas; configurações antigas sem ofertas iniciam com ambas vazias.

**Migração 2.6.0:** a chave e as configurações anteriores são preservadas. Históricos ausentes são inicializados vazios; registros inválidos são descartados.

**Migração 2.7.0:** configurações anteriores mantêm o português como padrão. Histórico existente é apresentado no idioma selecionado. Nomes históricos no formato exato Jogador 1–5, sem metadados de origem, são interpretados como nomes padrão; novas entradas distinguem nomes personalizados de nomes padrão. Os dois manifestos mantêm o mesmo ID e escopo do PWA.

**Migração 2.8.0:** a ficha do Troll de Pedra permanece habilitada em preferências antigas sem o novo campo. Uma escolha explícita de desativá-la é persistida.
