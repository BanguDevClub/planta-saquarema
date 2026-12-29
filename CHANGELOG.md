# Changelog

Todas as mudanças notáveis deste projeto serão documentadas neste arquivo.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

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
