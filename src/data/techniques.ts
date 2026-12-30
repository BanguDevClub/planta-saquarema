import type { TechniqueItem } from "./types.ts";

export const TECHNIQUES: TechniqueItem[] = [
  {
    id: "alameda-bioclimatica",
    category: "bioclimatismo",
    title: "Alameda Tropical & Túnel de Brisa",
    subtitle: "Eixo central de 2,00 m alinhado à frente praia (Sul 180°)",
    description:
      "Um corredor verde de 2,00 m divide o lote em duas faixas independentes, garantindo privacidade total entre a Casa Principal, a Casa Secundária e as 4 Kitnets, além de canalizar os ventos marítimos (Sul 180°) que chegam direto da praia de Saquarema.",
    application:
      "Eixo X = 6,60 a 8,60 m, do portão frontal até a escada em U dos blocos de fundos.",
    tag: "Ventilação Cruzada",
  },
  {
    id: "salas-integradas",
    category: "arquitetura",
    title: "Planta Aberta & Cozinhas Americanas",
    subtitle: "Zero desperdício de corredores internos",
    description:
      "Tanto a Casa Principal quanto a Secundária e as 4 Kitnets eliminam paredes divisórias entre estar, jantar e cozinha. Ilhas e penínsulas criam barreiras suaves, ampliam a luz natural e multiplicam a sensação de amplitude.",
    application:
      "Ilha gourmet de 2,00 m na Casa Principal e penínsulas funcionais nas demais unidades.",
    tag: "Otimização Espacial",
  },
  {
    id: "brises-cobogos",
    category: "bioclimatismo",
    title: "Brises de Cumaru & Cobogós",
    subtitle: "Sombreamento ativo sem bloquear o ar",
    description:
      "Painéis ripados verticais em madeira cumaru nas fachadas superiores filtram a radiação solar intensa e garantem privacidade. Cobogós cerâmicos na caixa da escada e na divisão da área gourmet promovem troca térmica contínua.",
    application:
      "Fachada frontal do 2º pavimento, hall de escadas e divisória piscina/Bloco A.",
    tag: "Conforto Térmico",
  },
  {
    id: "escada-externa-kitnets",
    category: "arquitetura",
    title: "Escada Compartilhada em U (Blondel)",
    subtitle: "Economia de até 8 m² úteis por kitnet",
    description:
      "Ao posicionar uma única escada flutuante em aço e madeira no eixo central entre os Blocos A e B, as kitnets ficam livres de circulação vertical interna e ganham plantas retangulares espelhadas extremamente eficientes.",
    application:
      "16 espelhos de 0,18 m × pisos de 0,28 m (2e + p = 0,64 m — faixa ideal de conforto).",
    tag: "Ergonomia NBR",
  },
  {
    id: "pisograma-drenante",
    category: "sustentabilidade",
    title: "Pisograma Drenante & Permeabilidade",
    subtitle: "42,7% de área permeável estimada (159,98 m²)",
    description:
      "As 3 vagas frontais combinam pavers vazados com grama esmeralda sob pergolados sombreados, permitindo infiltração pluvial natural e reduzindo drasticamente ilhas de calor e alagamentos costeiros.",
    application:
      "2 vagas da Casa Principal + 1 vaga da Casa Secundária + alameda com pedrisco.",
    tag: "Drenagem Urbana",
  },
  {
    id: "energia-solar-cisterna",
    category: "sustentabilidade",
    title: "Fotovoltaico + Cisterna Pluvial",
    subtitle: "Coleta de chuva e geração solar nas coberturas",
    description:
      "Lajes técnicas com beirais de proteção abrigam módulos fotovoltaicos orientados diretamente para a face Norte (fundos, maior insolação no Hemisfério Sul) e conduzem a água da chuva para cisterna enterrada de 5.000 L voltada para rega do jardim e lavagens externas.",
    application:
      "20 painéis fotovoltaicos estimados + caixas d'água cobertas (9.000 L no total) + cisterna sob o jardim lateral.",
    tag: "Eficiência",
  },
  {
    id: "paisagismo-restinga",
    category: "paisagismo",
    title: "Paisagismo Tropical & Costeiro",
    subtitle: "Espécies resistentes à maresia e baixa manutenção",
    description:
      "Combina palmeiras areca-bambu e coqueiros-anões com folhagens escultóricas (helicônias, agaves, costela-de-adão), clúsia para cerca viva de privacidade e jabuticabeira no pátio sombreado da Casa Secundária.",
    application:
      "Bordas verdes laterais de 0,60 m, recuo frontal de 5,00 m e pátio central.",
    tag: "Botânica RJ",
  },
  {
    id: "identidade-saquarema",
    category: "arquitetura",
    title: "Programa Litorâneo (Pranchário & Ducha)",
    subtitle: "Pensado para a rotina de praia e surf",
    description:
      "O jardim frontal direito (Casa Secundária) reúne bicicletário, suporte vertical para pranchas de surf, ducha externa pós-praia e tanque de apoio, evitando areia dentro das casas. A piscina compacta usa pedra Hijau em tom esverdeado orgânico.",
    application:
      "Acesso direito (X = 11,60–14,40 m) e deck traseiro da Casa Principal.",
    tag: "Estilo Costeiro",
  },
];

export const BOTANICAL_PALETTE = [
  {
    name: "Palmeira Areca-Bambu",
    role: "Barreira visual e movimento na alameda",
  },
  {
    name: "Coqueiro-Anão / Palmeira Azul",
    role: "Ponto focal tropical no jardim frontal",
  },
  {
    name: "Jabuticabeira",
    role: "Sombra frutífera no quintal da Casa Secundária",
  },
  { name: "Clúsia Fluminensis", role: "Cerca viva densa tolerante à maresia" },
  {
    name: "Helicônias & Agaves",
    role: "Volumetria escultural nos canteiros baixos",
  },
  { name: "Grama Esmeralda", role: "Forração solar no pisograma e quintais" },
];
