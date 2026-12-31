# Changelog

Todas as mudanças notáveis deste projeto serão documentadas neste arquivo.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [1.4.1] - 2026-12-30

### Corrigido

- **Layout responsivo do `Dashboard` em tablets e celulares (`src/styles/main.css` e `src/dashboard.ts`)**:
  - Corrigida a ordem da cascata CSS: as regras base de `.mode-switcher`, `.mode-btn`, `.dashboard-screen` e `.dash-*` estavam declaradas _depois_ dos blocos `@media`, impedindo que os breakpoints responsivos fossem aplicados em celulares e tablets (KPIs travados em 6 colunas, filtros travados em 5 colunas e gráficos/imóveis em 2 colunas).
  - Barra de filtros `.dash-filters` agora usa `position: static` em telas `≤ 880px`, grade de 2 colunas em tablets e 1 coluna em celulares (`≤ 440px`), com campos `height: 40px` e `font-size: 16px` no mobile (evita zoom automático no iOS Safari).
  - Cabeçalho `.topbar` reorganizado em 3 linhas limpas em tablets/celulares (marca + ações no topo, seletor `Planta | Dashboard` em destaque abaixo e abas de pavimento quando na planta), evitando cortes mesmo em `320px`.
  - Corrigido botão de exportação **`CSV`** (`#dash-export-csv`), que ficava sem texto/ícone no celular por causa de `.action-btn span { display: none; }`.
  - Gráficos SVG largos e tabelas envoltos em rolagem horizontal suave (`.dash-chart-scroll` / `.dash-table-wrap`) com dicas sutis no mobile, preservando legibilidade sem overflow horizontal da página.
  - Cards de imóveis (`.dash-bcard-metrics`) reorganizados em pares chave/valor em telas estreitas (`≤ 440px`) e `min-width: 0` / `overflow-x: hidden` aplicados aos contêineres.

### Documentação

- Adicionada seção obrigatória **`Design Responsivo`** em `AGENTS.md` com regras de cascata CSS, suporte de `320px` a desktop, safe areas, alvos de toque e rolagem horizontal para tabelas/gráficos largos.

## [1.4.0] - 2026-12-30

### Adicionado

- **Nova tela `Dashboard`** (alternância **`Planta | Dashboard`** no cabeçalho e atalho **`D`**), com **filtros interativos** (imóvel, pavimento, categoria, cenário climático **`Verão` / `Média Anual` / `Inverno`** e busca por cômodo), **exportação CSV** da tabela filtrada e clique em qualquer cômodo para abri-lo destacado direto na planta.
- **Motor analítico de engenharia (`src/engine/analytics.ts`)** fundamentado em dados de **Saquarema, RJ** (**CRESESB/INPE**, **ABNT NBR 16401**, **ABNT NBR 5626**, **SNIS/RJ**, **Procel/EPE**, **Enel RJ** e **Águas de Juturnaíba**):
  - **Carga térmica em `BTU/h`** por cômodo e por imóvel (ganho solar real pelas janelas conforme orientação `Sul 180°` / `Leste` / `Oeste` / `Norte`, paredes externas, cobertura termoacústica, infiltração/ar, ocupação, equipamentos, iluminação LED e crédito passivo da brisa marítima/brises) + **A/C Inverter sugerido**.
  - **Geração solar fotovoltaica (`kWh/mês` e `kWh/ano`)** por imóvel (`20` módulos `550 Wp` = `11,00 kWp`, `PR = 0,79`, irradiação média `5,05 kWh/m²/dia`).
  - **Estimativa de consumo de energia (`kWh/mês`)**, saldo líquido, % de autossuficiência e economia estimada (R$) por imóvel.
  - **Reserva elevada de água (`L`), autonomia (`dias`) e estimativa de consumo hídrico (`L/dia` e `m³/mês`)** por imóvel + economia pluvial estimada da cisterna de `5.000 L`.
- **5 gráficos SVG vetoriais interativos (`src/engine/charts.ts`)** com tooltips e cross-filtering (zero dependências de runtime):
  1. Carga Térmica Empilhada (`BTU/h` por imóvel)
  2. Geração Solar × Consumo de Energia (`kWh/mês` por imóvel)
  3. Reserva Elevada × Uso Diário de Água (`L` & dias de autonomia)
  4. Composição das Fontes de Calor (Donut)
  5. Sazonalidade de 12 Meses em Saquarema, RJ
- Inspetor lateral da planta enriquecido com **BTU/h**, **ganho solar** e **A/C sugerido** do cômodo selecionado.
- Nova suíte de testes em `tests/analytics.test.ts` validando climatologia de Saquarema, geração solar (`11 kWp`), sazonalidade verão/inverno, somas de `BTU/h` dos 47 cômodos e integridade XML dos 5 gráficos SVG.

## [1.3.0] - 2026-12-30

### Adicionado

- **Caixas d'água cobertas na vista `Cobertura`**: abrigo técnico em platibanda com reservatórios de **3.000 L** na **Casa Principal**, **2.000 L** na **Casa Secundária** e **2.000 L** em cada bloco de kitnet (**Kitnet A** e **Kitnet B** — `9.000 L` elevados no total).
- Propriedade `waterTankLiters` em `BuildingDef` e resumo de reservação elevada em `scripts/stats.ts`.
- Novos testes automatizados validando portas livres dos Quartos 02 e 03 no Hall Íntimo, 4 placas FV por kitnet (`20` no total) e renderização das caixas d'água cobertas na cobertura.

### Alterado

- **Kitnets com 4 placas fotovoltaicas na cobertura**: `kitnetA` e `kitnetB` atualizados de `3` para `4` módulos cada (total de **`20` painéis FV** no conjunto).
- Atualizada referência em `src/data/techniques.ts` para `20 painéis fotovoltaicos` e `9.000 L` de reservação elevada.

### Corrigido

- **Acesso ao Quarto 03 (e Quarto 02) no 2º pavimento da Casa Principal**: ampliado o **Hall Íntimo** (`x = 2,45..4,10 m`, `1,65 m` de largura), realocada a divisória dos quartos para `x = 3,28 m` e reposicionadas as duas portas (`0,72 m`) inteiramente dentro do hall, eliminando a parede do corredor (`x = 4,10 m`) que caía no meio da entrada do Quarto 03.

## [1.2.1] - 2026-12-30

### Alterado

- **Ajuste de orientação (aferição com bússola):** topo da planta atualizado de `SO 210°` para **Sul (`S 180°`)** exato, mantendo os **ventos marítimos** vindos da frente praia.
- **Rosa dos ventos e trajetória solar recalibradas:** agulha `N` rotacionada em `180°` (Norte nos fundos, Leste à esquerda, Oeste à direita), com **Sol da Manhã (Leste)** à esquerda, **Sol da Tarde (Oeste)** à direita e arco solar voltado ao **Norte** (Hemisfério Sul).
- Referências atualizadas em `src/data/plan.ts`, `src/data/techniques.ts`, `src/engine/svg-renderer.ts`, `src/app.ts`, `index.html`, `README.md`, `AGENTS.md` e `tests/plan.test.ts`.

## [1.2.0] - 2026-12-30

### Adicionado

- **Ducha externa pós-praia (`outdoor-shower`) e tanque de apoio (`tank-sink`)** no jardim frontal da **Casa Secundária**, próximos à vaga, pranchário e bicicletário.
- **Legenda da planta** em dobro: popover interativo no site (botão `Legenda` e atalho `L`) e faixa gráfica embutida nas exportações SVG/PNG/JPG e impressão PDF.
- **Botão único `Exportar`** no cabeçalho com menu dropdown para escolher entre **SVG** (vetorial), **PNG** (`2×`), **JPG** (`2×`) e **PDF** (prancha A3).
- SEO completo com URL canônica `https://bangudevclub.github.io/planta-saquarema/`, meta tags Open Graph e Twitter Card (`summary_large_image`), JSON-LD (`WebApplication`), `public/og-image.png` (`1200×630`), ícones (`apple-touch-icon.png`, `icon-512.png`), `site.webmanifest`, `robots.txt`, `sitemap.xml` e script `bun run seo:assets`.
- Novos testes automatizados validando orientação `SO 210°`, ducha externa/tanque frontais, circulação livre nas portas de BWC das 4 kitnets e presença da legenda no SVG.

### Alterado

- **Orientação solar e eólica corrigida:** topo da planta atualizado de Norte para **`SO 210°` (frente praia)** com **ventos marítimos**, rosa dos ventos rotacionada corretamente (`+150°` para posicionar o Norte em baixo-direita), indicadores de sol da manhã (leste) e sol da tarde (oeste), além de textos atualizados em `src/data/plan.ts`, `src/data/techniques.ts`, `README.md` e `AGENTS.md`.
- `scripts/build.ts` passa a copiar automaticamente `public/` para `dist/`.

### Corrigido

- **Entrada do BWC desobstruída nas 4 kitnets (Blocos A e B, térreo e 2º pav.):** guarda-roupa realocado junto ao painel ripado (`x = 2,84 m` / `11,76 m`) e bancada/pia reposicionada fora do arco da porta (`0,68 m`), garantindo acesso livre por dentro e por fora.

## [1.1.0] - 2026-12-29

### Adicionado

- Sinalização explícita de entrada nas escadas (`stairs-u` e `stairs-straight`) com borda destacada, marcador circular no primeiro degrau, seta preenchida de alto contraste e selos `SOBE` (térreo) / `DESCE` (2º pavimento).
- Propriedade opcional `flip` em `FurnitureItem` para inverter os lances de entrada e chegada em escadas em U.
- **Escritório** (`3,99 m²`) no lugar do banheiro social do 2º pavimento da **Casa Secundária**, mobiliado com escrivaninha ampla, cadeira ergonômica e estante, com acesso pelo Quarto 02 e janela padrão leste.
- Portas de entrada das áreas de serviço (`Serv.`, `0,68 m`) nas **4 kitnets** (Blocos A e B, térreo e 2º pavimento), espelhadas e abrindo para a circulação livre sem colisão com mobiliário.

### Alterado

- **Casa Principal (térreo):** removida a parede interna norte da escada (`y = 9,05 m`) para deixar a entrada da subida aberta e integrada dentro de casa pela Sala de Jantar, mantendo o cobogó lateral apenas para ventilação e iluminação natural.
- **Casa Principal (2º pav.):** escada em U invertida (`flip: true`) e abertura criada na parede do Hall Íntimo (`x = 4,10 m`) para chegada direta ao hall.
- **Casa Secundária (térreo e 2º pav.):** abertas as passagens da escada nos dois pavimentos, fechada totalmente a parede entre a Suíte e a Escada no 2º andar e reorganizado o Hall Superior (`5,61 m²`) para receber a escada e distribuir acesso privativo à **Suíte** (`10,20 m²`), **BWC Sup.** (`3,57 m²`) e **Quarto 02** (`9,69 m²`); escada reta alinhada com `3,40 m` nos dois andares.
- Atualizada a descrição da **Casa Secundária** em `src/data/plan.ts` e `README.md` para refletir o escritório no pavimento superior.

### Corrigido

- Corrigido o bug no layout desktop em que clicar em um cômodo ou área externa exibia o `.panel-backdrop` escuro/azulado cobrindo a tela inteira (agora restrito ao breakpoint mobile/tablet `<= 880px` no CSS e via `matchMedia` em `src/app.ts`, fechando automaticamente ao redimensionar para desktop).
- Removido o contorno azul padrão do navegador (`outline: none` e `-webkit-tap-highlight-color: transparent`) em ambientes e zonas SVG interativos.

## [1.0.0] - 2026-12-28

### Adicionado

- Planta arquitetônica completa, mobiliada e interativa para terreno 15,00 × 25,00 m (375,00 m²) em Saquarema, RJ, com rua na face superior.
- **Casa Principal** (2 pavimentos, 2 vagas permeáveis, sala integrada, cozinha americana com ilha, varanda gourmet, deck em cumaru e piscina de raia compacta).
- **Casa Secundária** (2 pavimentos, 1 vaga permeável, sala/jantar integrados, cozinha americana e quintal privativo com deck e pergolado).
- **Quatro Kitnets** distribuídas em dois prédios simétricos de 2 pavimentos (Bloco A: Kitnets 01 e 02; Bloco B: Kitnets 03 e 04) com escada externa compartilhada em U e alameda tropical independente.
- Visualização em 4 modos/níveis: `Implantação`, `Térreo`, `2º Pavimento` e `Cobertura / Solar`.
- Controles interativos de zoom, pan, camadas (mobiliário, cotas, paisagismo, rótulos, vento/sol, grade, setores), foco rápido por unidade e painel inspetor de ambientes.
- Quadro de áreas, resumo urbanístico (Taxa de Ocupação, Taxa de Permeabilidade, Coeficiente de Aproveitamento) e guia de técnicas modernas/paisagismo.
- Exportação de planta em SVG vetorial e suporte a impressão/PDF com folha técnica.
- Alternância de tema Claro (papel arquitetônico) e Escuro (estúdio noturno).
- Botão direto para o repositório open source em `https://github.com/BanguDevClub/planta-saquarema`.
- Scripts de qualidade de vida em Bun 1.5 (`dev`, `build`, `start`, `preview`, `test`, `audit`, `outdated`, `lint`, `format`, `typecheck`, `check:plan`, `stats`, `export:svg`, `validate`, `clean`, `reinstall`).
- Testes automatizados de geometria arquitetônica e métricas urbanísticas.
- Documentação inicial: `README.md`, `AGENTS.md`, `LICENSE` (MIT) e `CHANGELOG.md`.
