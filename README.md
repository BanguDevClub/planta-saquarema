# Planta Saquarema

Planta arquitetônica detalhada, mobiliada e interativa para um **terreno 15 × 25 m (375,00 m²)** em **Saquarema, RJ**, projetada com arquitetura tropical contemporânea, otimização espacial, ventilação cruzada costeira e paisagismo integrado.

> **Open Source — MIT License** · [Repositório no GitHub](https://github.com/BanguDevClub/planta-saquarema)

## Programa Arquitetônico

A rua está posicionada na **parte superior da planta** (`Sul 180°`, frente praia com ventos marítimos; Leste à esquerda, Oeste à direita e Norte aos fundos):

- **Casa Principal (2 pavimentos + 2 vagas):** `57,60 m²` por pavimento (`115,20 m²` construídos) + varanda gourmet coberta, deck em cumaru e piscina de raia compacta (`4,00 × 1,75 m`). Sala de estar/jantar integradas, cozinha americana com ilha, lavabo, área de serviço, suíte master com closet, 2 quartos/escritório e banheiro social.
- **Casa Secundária (2 pavimentos + 1 vaga):** `45,24 m²` por pavimento (`90,48 m²` construídos) + jardim frontal com ducha externa pós-praia, tanque de apoio, pranchário e bicicletário + quintal e deck privativos com pergolado e rede. Sala/jantar integrados, cozinha americana com bancada, lavabo, lavanderia compacta, suíte, 2º quarto e escritório privativo.
- **4 Kitnets (2 blocos de 2 pavimentos):**
  - **Bloco Kitnet A** (Kitnet 01 térreo + Kitnet 02 superior): `31,20 m²`/unidade (`62,40 m²`).
  - **Bloco Kitnet B** (Kitnet 03 térreo + Kitnet 04 superior): `30,16 m²`/unidade (`60,32 m²`).
  - Acesso independente pela **Alameda Tropical Central** (2,00 m de largura) com **escada compartilhada em U** e ventilação cruzada natural.

### Índices Urbanísticos Estimados

| Indicador                        | Valor                                                             |
| -------------------------------- | ----------------------------------------------------------------- |
| Área do terreno                  | `375,00 m²` (`15,00 × 25,00 m`)                                   |
| Área de projeção das edificações | `164,20 m²`                                                       |
| Taxa de Ocupação (edificações)   | `43,8%` (com pergolado gourmet: `~47,5%`, abaixo de `50%`)        |
| Área construída total (interna)  | `328,40 m²`                                                       |
| Coeficiente de Aproveitamento    | `0,88`                                                            |
| Taxa de Permeabilidade estimada  | `42,7%` (`159,98 m²` drenantes)                                   |
| Vagas de estacionamento          | `3` (2 Casa Principal + 1 Casa Secundária, em pisograma drenante) |

## Funcionalidades Interativas

- **Tela `Dashboard` (atalho `D`):** painel analítico interativo com filtros (imóvel, pavimento, categoria, busca e cenário **`Verão` / `Anual` / `Inverno`**), **5 gráficos SVG próprios**, exportação **CSV** e todas as propriedades de cada imóvel e cômodo (**BTU/h** por fonte de calor, **A/C Inverter sugerido**, geração solar FV em **kWh/mês**, consumo estimado de energia e água, reserva elevada em litros e autonomia em dias).
- **4 visualizações técnicas:** `Implantação`, `Térreo`, `2º Pavimento` e `Cobertura / Solar`.
- **Motor vetorial SVG 1:1:** nítido em qualquer nível de zoom, com pan (arraste), zoom por scroll ou botões e barra de escala dinâmica.
- **Camadas configuráveis:** Mobiliário, Cotas, Paisagismo, Rótulos & Áreas, Vento & Sol, Grade 1 m e Setores.
- **Foco rápido por unidade:** zoom suave direto na Casa Principal, Casa Secundária, Bloco Kitnet A, Bloco Kitnet B ou Paisagismo & Lazer.
- **Inspetor de ambientes:** clique em qualquer cômodo para ver dimensões, área útil, ventilação, mobília incluída e destaques projetuais.
- **Painéis técnicos:** Resumo Urbanístico, Quadro de Áreas filtrável e Guia de Técnicas Modernas & Paisagismo.
- **Exportação unificada:** botão único `Exportar` com opções **SVG** (vetorial), **PNG** (`2×`), **JPG** (`2×`) e **PDF** (prancha A3).
- **Legenda:** popover interativo (atalho `L`) e legenda gráfica embutida na folha SVG/impressão.
- **Temas:** Papel Arquitetônico (claro) e Estúdio Noturno (escuro).
- **Atalhos de teclado:** `1–4` (pavimentos), `L` (legenda), `+`/`-` (zoom), `0`/`F` (ajustar), `T` (tema), `Esc` (fechar seleção).

## Stack Técnica

- **[Bun](https://bun.com/llms.txt) 1.5+** — runtime, bundler HTML/TS/CSS, servidor HTTP (`Bun.serve`), test runner (`bun test`), typecheck (`bun check`), lint (`bun lint`) e formatador (`bun fmt`).
- **TypeScript estrito** — fonte única de verdade geométrica em `src/data/plan.ts`.
- **Zero dependências de runtime** — carregamento instantâneo e `bun audit` limpo.

## Como Executar

```bash
# Instalar dependências (dev)
bun install

# Desenvolvimento com hot reload
bun run dev

# Build de produção e servidor local
bun run build
bun run start
```

## Scripts de Qualidade de Vida (QoL)

| Comando                | Descrição                                                                    |
| ---------------------- | ---------------------------------------------------------------------------- |
| `bun run dev`          | Inicia servidor de desenvolvimento com hot reload em `http://localhost:3000` |
| `bun run build`        | Gera bundle otimizado em `dist/`                                             |
| `bun run start`        | Faz build (se necessário) e serve `dist/` em produção                        |
| `bun run preview`      | Pré-visualiza o build existente em `dist/`                                   |
| `bun run test`         | Executa testes unitários e invariantes geométricos                           |
| `bun run test:watch`   | Roda testes em modo watch                                                    |
| `bun run audit`        | Verifica vulnerabilidades em dependências                                    |
| `bun run outdated`     | Lista pacotes desatualizados                                                 |
| `bun run lint`         | Análise estática com `bun lint`                                              |
| `bun run format`       | Formata o código com `bun fmt`                                               |
| `bun run format:check` | Verifica formatação sem alterar arquivos                                     |
| `bun run typecheck`    | Verificação de tipos com `bun check`                                         |
| `bun run check:plan`   | Valida geometria, recuos, sobreposições, escadas e índices do terreno 15×25  |
| `bun run stats`        | Exibe tabela resumo de áreas e indicadores no terminal                       |
| `bun run export:svg`   | Exporta SVGs estáticos de todas as vistas para `dist/svg/`                   |
| `bun run validate`     | Executa `format:check`, `lint`, `typecheck`, `check:plan`, `test` e `build`  |
| `bun run clean`        | Remove artefatos de build (`dist/`, `coverage/`)                             |
| `bun run reinstall`    | Remove `node_modules/` e reinstala via `bun install`                         |

## Estrutura

```text
planta-saquarema/
├── index.html
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── styles/main.css
│   ├── data/
│   │   ├── types.ts
│   │   ├── plan.ts
│   │   └── techniques.ts
│   └── engine/
│       ├── geometry.ts
│       └── svg-renderer.ts
├── scripts/
│   ├── build.ts
│   ├── start.ts
│   ├── preview.ts
│   ├── clean.ts
│   ├── reinstall.ts
│   ├── validate.ts
│   ├── validate-plan.ts
│   ├── stats.ts
│   └── export-svg.ts
├── tests/
│   └── plan.test.ts
├── LICENSE
├── AGENTS.md
├── CHANGELOG.md
└── README.md
```

## Aviso Técnico

Este é um **estudo preliminar conceitual e interativo** de arquitetura e ocupação espacial. Antes de executar qualquer obra, consulte um arquiteto/engenheiro habilitado (CAU/CREA) e verifique os índices específicos da zona do lote no GeoSaquá / Lei de Zoneamento (Lei nº 2.405/2023) e Código de Obras de Saquarema (LC nº 103/2025).

## Licença

Distribuído sob a licença **MIT** por **BanguDevClub**. Veja [LICENSE](LICENSE) para detalhes.
