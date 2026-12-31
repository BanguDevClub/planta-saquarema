# AGENTS.md

Guia para agentes de IA e contribuidores que trabalham no **Planta Saquarema**.

## Visão Geral

- **Runtime & Toolkit:** [Bun](https://bun.com/llms.txt) (nativo — evite `npm`, `yarn`, `pnpm` ou `node` diretamente).
- **Stack:** TypeScript estrito, HTML/CSS semânticos e motor vetorial SVG próprio (zero dependências de runtime).
- **Repositório:** `https://github.com/BanguDevClub/planta-saquarema`

## Sistema de Coordenadas da Planta (Fonte Única da Verdade)

Todos os dados espaciais ficam em `src/data/plan.ts` (em **metros**):

- Origem `(0, 0)`: canto superior esquerdo do terreno (divisa com a rua).
- Eixo `X`: `0.00 m` (esquerda / **Leste `90°`**) até `15.00 m` (direita / **Oeste `270°`**).
- Eixo `Y`: `0.00 m` (**RUA / frente praia `Sul 180°`** na parte superior) até `25.00 m` (fundos / **Norte `0°`**).
- Escala lógica de renderização SVG: `SCALE = 48 px/m` (`src/engine/svg-renderer.ts`).
- Todas as edificações, cômodos, paredes, portas, janelas, móveis, árvores e cotas derivam de `src/data/plan.ts`.

## Estrutura do Projeto

- `index.html` — Entrada HTML do bundler nativo do Bun.
- `src/styles/main.css` — Tema editorial arquitetônico (claro/escuro), layout responsivo e regras `@media print`.
- `src/data/types.ts` — Tipagens TypeScript da geometria, camadas, unidades e mobiliário.
- `src/data/plan.ts` — Geometria real do terreno 15×25 m, edificações, cômodos, mobiliário, aberturas, escadas e paisagismo.
- `src/data/techniques.ts` — Conteúdo curado sobre técnicas construtivas modernas, bioclimatismo e espécies botânicas.
- `src/engine/geometry.ts` — Cálculos de área, índices urbanísticos (TO, TP, CA) e checagens de sobreposição/limites.
- `src/engine/svg-renderer.ts` — Gerador vetorial SVG puro (reutilizado no navegador e no script `export:svg`).
- `src/app.ts` — Estado interativo, zoom/pan, atalhos de teclado, inspetor de ambientes, filtros e exportação.
- `src/server.ts` — Servidor de desenvolvimento com hot reload (`Bun.serve`).
- `scripts/` — Automação de QoL (`build`, `start`, `preview`, `clean`, `reinstall`, `validate`, `validate-plan`, `stats`, `export-svg`).
- `tests/` — Testes unitários e invariantes arquitetônicos (`bun test`).

## Convenções e Comandos

Use sempre `bun`:

```bash
bun install           # instalar dependências (apenas @types/bun em dev)
bun run dev           # desenvolvimento com hot reload
bun run build         # build de produção em dist/
bun run start         # servir dist/ (faz build se necessário)
bun run typecheck     # verificação estática via `bun check`
bun run lint          # análise estática via `bun lint`
bun run format        # formatação via `bun fmt`
bun run test          # testes unitários via `bun test`
bun run check:plan    # validação geométrica e urbanística do projeto 15×25
bun run stats         # relatório de áreas e índices no terminal
bun run export:svg    # gera SVGs vetoriais estáticos em dist/svg/
bun run validate      # pipeline completo (format:check, lint, typecheck, check:plan, test, build)
```

## Design Responsivo (Obrigatório)

Todas as telas (**Planta** e **Dashboard**) devem funcionar com layout responsivo limpo em **desktop**, **tablets** (`≤ 1120px` e `≤ 880px`) e **celulares** (`≤ 600px`, `≤ 440px`, até `320px`):

- **Ordem da cascata CSS:** em `src/styles/main.css`, todas as regras base (desktop) devem vir **antes** dos blocos `@media`, para que os overrides responsivos nunca sejam sobrescritos pela ordem do arquivo.
- **Prevenção de overflow:** use `min-width: 0`, `max-width: 100%` em filhos de grid/flex e `overflow-x: hidden` nos contêineres principais de página (`.dashboard-screen`), nunca deixando tabelas ou gráficos empurrarem a largura da tela.
- **Tabelas e gráficos largos em telas pequenas:** envolva com contêineres de rolagem horizontal (`overflow-x: auto; -webkit-overflow-scrolling: touch;`) em vez de esmagar rótulos ou quebrar o layout.
- **Usabilidade mobile:** respeite `env(safe-area-inset-*)`, evite barras de filtro fixas (`position: sticky`) altas no celular, garanta alvos de toque confortáveis (`≥ 36px`) e use `font-size: 16px` em `input`/`select` no mobile (evita zoom automático no iOS Safari).

## Verificação Antes de Finalizar

Sempre que alterar `src/data/plan.ts`, `src/engine/*`, `src/app.ts`, `src/dashboard.ts`, `src/styles/*` ou scripts:

1. Rode `bun run validate`.
2. Se alterou layout visual, confira a renderização real (desktop, tablet e celular, temas claro e escuro, todas as 4 visualizações de pavimento e a tela `Dashboard`).
3. Não introduza dependências pesadas sem necessidade; mantenha `bun audit` limpo.
