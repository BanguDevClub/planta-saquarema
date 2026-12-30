import type {
  BuildingDef,
  DimensionLine,
  DoorOpening,
  ExteriorZone,
  FloorView,
  FurnitureItem,
  LayerState,
  MasterPlan,
  RoomCategory,
  RoomDef,
  TreeItem,
  WallSegment,
  WindowOpening,
} from "../data/types.ts";
import { formatArea, rectArea } from "./geometry.ts";

export const SVG_SCALE = 48; // px per meter
export const VIEWBOX_MARGIN_LEFT = 120;
export const VIEWBOX_MARGIN_RIGHT = 148;
export const VIEWBOX_MARGIN_TOP = 190; // space for street & beachside South (180°) margin
export const VIEWBOX_MARGIN_BOTTOM = 186; // caption + graphic legend strip

export interface RenderOptions {
  view: FloorView;
  layers: LayerState;
  selectedRoomId?: string | null;
  selectedZoneId?: string | null;
  theme?: "light" | "dark";
  standalone?: boolean;
}

const mx = (m: number): number => m * SVG_SCALE;
const my = (m: number): number => m * SVG_SCALE;
const fmt = (n: number): string => n.toFixed(2);

const escapeXml = (str: string): string =>
  str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

export function getFullViewBox(plan: MasterPlan): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  return {
    x: -VIEWBOX_MARGIN_LEFT,
    y: -VIEWBOX_MARGIN_TOP,
    w: mx(plan.meta.lotWidth) + VIEWBOX_MARGIN_LEFT + VIEWBOX_MARGIN_RIGHT,
    h: my(plan.meta.lotDepth) + VIEWBOX_MARGIN_TOP + VIEWBOX_MARGIN_BOTTOM,
  };
}

const getPalette = (theme: "light" | "dark") => {
  if (theme === "dark") {
    return {
      paper: "#121614",
      lotBase: "#181E1B",
      street: "#1E2321",
      sidewalk: "#262D2A",
      wall: "#D8DDD8",
      wallInternal: "#A6B2AA",
      wallStroke: "#0E1210",
      roomFloor: "#1F2622",
      roomFloorAlt: "#1C2320",
      roomFloorBath: "#192526",
      roomFloorKitchen: "#232722",
      furnitureFill: "#2E3832",
      furnitureStroke: "#96A69B",
      furnitureAccent: "#C99864",
      textPrimary: "#EEF1ED",
      textMuted: "#9FB0A4",
      dimLine: "#8FA395",
      lawn: "#1E3324",
      lawnLine: "#2B4A34",
      deck: "#3A2B1F",
      deckLine: "#5C432F",
      pool: "#1F5C61",
      poolHighlight: "#3B9CA0",
      gravel: "#252B27",
      glass: "#64B5F6",
      brise: "#C99864",
      roofMain: "#28322E",
      roofAlt: "#2D3036",
      roofRidge: "#5C6F66",
      wind: "#64C2C7",
      sun: "#F0B65E",
      accentTeal: "#5BB5A2",
    };
  }
  return {
    paper: "#F7F4EE",
    lotBase: "#EFECE4",
    street: "#D9D6CE",
    sidewalk: "#E7E3DA",
    wall: "#202623",
    wallInternal: "#36403B",
    wallStroke: "#151917",
    roomFloor: "#FCFBF8",
    roomFloorAlt: "#F6F3EC",
    roomFloorBath: "#ECF3F3",
    roomFloorKitchen: "#F4F1E8",
    furnitureFill: "#EFEBE1",
    furnitureStroke: "#4D5750",
    furnitureAccent: "#B88652",
    textPrimary: "#1E2420",
    textMuted: "#5D685F",
    dimLine: "#4E5B52",
    lawn: "#DCE8D6",
    lawnLine: "#C3D7BA",
    deck: "#DFC6A6",
    deckLine: "#BA966B",
    pool: "#5FA8A5",
    poolHighlight: "#88C8C4",
    gravel: "#E7E3DA",
    glass: "#2B79A8",
    brise: "#A87443",
    roofMain: "#E2DDD1",
    roofAlt: "#D8DDE0",
    roofRidge: "#8E9990",
    wind: "#1F8086",
    sun: "#CF8422",
    accentTeal: "#265C56",
  };
};

const roomFillByCategory = (
  category: RoomCategory,
  p: ReturnType<typeof getPalette>,
  theme: "light" | "dark",
): string => {
  switch (category) {
    case "banho":
      return p.roomFloorBath;
    case "cozinha":
      return p.roomFloorKitchen;
    case "servico":
      return theme === "dark" ? "#1E2424" : "#ECEFEA";
    case "circulacao":
      return p.roomFloorAlt;
    default:
      return p.roomFloor;
  }
};

const zoneTintByBuilding = (id: string, theme: "light" | "dark"): string => {
  const alpha = theme === "dark" ? "0.20" : "0.12";
  switch (id) {
    case "principal":
      return `rgba(38, 92, 86, ${alpha})`;
    case "secundaria":
      return `rgba(181, 99, 69, ${alpha})`;
    case "kitnetA":
      return `rgba(79, 109, 138, ${alpha})`;
    case "kitnetB":
      return `rgba(92, 122, 148, ${alpha})`;
    default:
      return `rgba(78, 122, 91, ${alpha})`;
  }
};

function renderDefs(
  p: ReturnType<typeof getPalette>,
  theme: "light" | "dark",
): string {
  const gridColor =
    theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(30,36,32,0.07)";
  return `
  <defs>
    <pattern id="pat-grid" width="${SVG_SCALE}" height="${SVG_SCALE}" patternUnits="userSpaceOnUse">
      <path d="M ${SVG_SCALE} 0 L 0 0 0 ${SVG_SCALE}" fill="none" stroke="${gridColor}" stroke-width="0.9"/>
    </pattern>

    <pattern id="pat-deck" width="10" height="24" patternUnits="userSpaceOnUse">
      <rect width="10" height="24" fill="${p.deck}" />
      <line x1="0" y1="0" x2="0" y2="24" stroke="${p.deckLine}" stroke-width="1" opacity="0.65" />
      <line x1="0" y1="12" x2="10" y2="12" stroke="${p.deckLine}" stroke-width="0.5" opacity="0.35" />
    </pattern>

    <pattern id="pat-pisograma" width="16" height="16" patternUnits="userSpaceOnUse">
      <rect width="16" height="16" fill="${p.lawn}" />
      <rect x="1.5" y="1.5" width="13" height="13" rx="1.5" fill="none" stroke="${theme === "dark" ? "#58665E" : "#C9C4B8"}" stroke-width="2.4" />
      <rect x="4" y="4" width="8" height="8" rx="1" fill="${theme === "dark" ? "#243C2B" : "#CEE0C7"}" opacity="0.85" />
    </pattern>

    <pattern id="pat-pool" width="18" height="18" patternUnits="userSpaceOnUse">
      <rect width="18" height="18" fill="${p.pool}" />
      <path d="M0 9 Q4.5 6 9 9 T18 9" fill="none" stroke="${p.poolHighlight}" stroke-width="1.2" opacity="0.6"/>
      <path d="M0 18 L18 18 M18 0 L18 18" stroke="rgba(255,255,255,0.16)" stroke-width="0.7"/>
    </pattern>

    <pattern id="pat-gravel" width="14" height="14" patternUnits="userSpaceOnUse">
      <rect width="14" height="14" fill="${p.gravel}" />
      <circle cx="3" cy="4" r="0.9" fill="${p.textMuted}" opacity="0.28"/>
      <circle cx="10" cy="3" r="0.75" fill="${p.textMuted}" opacity="0.22"/>
      <circle cx="7" cy="9" r="0.95" fill="${p.textMuted}" opacity="0.25"/>
      <circle cx="12" cy="11" r="0.7" fill="${p.textMuted}" opacity="0.2"/>
      <circle cx="2" cy="12" r="0.8" fill="${p.textMuted}" opacity="0.22"/>
    </pattern>

    <pattern id="pat-lawn" width="22" height="22" patternUnits="userSpaceOnUse">
      <rect width="22" height="22" fill="${p.lawn}" />
      <circle cx="6" cy="7" r="1.1" fill="${p.lawnLine}" opacity="0.65"/>
      <circle cx="16" cy="15" r="1.0" fill="${p.lawnLine}" opacity="0.55"/>
    </pattern>

    <pattern id="pat-roof-lines" width="14" height="14" patternUnits="userSpaceOnUse">
      <rect width="14" height="14" fill="${p.roofMain}" />
      <line x1="0" y1="0" x2="0" y2="14" stroke="${p.roofRidge}" stroke-width="0.8" opacity="0.4"/>
    </pattern>

    <pattern id="pat-solar" width="14" height="10" patternUnits="userSpaceOnUse">
      <rect width="14" height="10" fill="${theme === "dark" ? "#173A5E" : "#1E466E"}" />
      <path d="M 14 0 L 0 0 0 10" fill="none" stroke="rgba(180,220,255,0.45)" stroke-width="0.7"/>
    </pattern>

    <pattern id="pat-pergola" width="12" height="12" patternUnits="userSpaceOnUse">
      <rect width="12" height="12" fill="none" />
      <line x1="0" y1="0" x2="0" y2="12" stroke="${p.brise}" stroke-width="2.6" opacity="0.55" />
    </pattern>

    <pattern id="pat-cobogo" width="10" height="10" patternUnits="userSpaceOnUse">
      <rect width="10" height="10" fill="${p.brise}" opacity="0.22"/>
      <circle cx="5" cy="5" r="2.6" fill="none" stroke="${p.brise}" stroke-width="1.2"/>
    </pattern>

    <filter id="filt-shadow" x="-12%" y="-12%" width="130%" height="130%">
      <feDropShadow dx="4" dy="6" stdDeviation="6" flood-color="#000000" flood-opacity="${theme === "dark" ? "0.45" : "0.13"}"/>
    </filter>

    <filter id="filt-tree" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#000000" flood-opacity="${theme === "dark" ? "0.38" : "0.16"}"/>
    </filter>

    <marker id="arrow-wind" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 8 5 L 0 9 z" fill="${p.wind}" />
    </marker>
    <marker id="arrow-stair" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1 L 9 5 L 0 9 z" fill="${p.accentTeal}"/>
    </marker>
  </defs>`;
}

function renderStreet(
  plan: MasterPlan,
  p: ReturnType<typeof getPalette>,
): string {
  const w = mx(plan.meta.lotWidth);
  const pad = 70;
  return `
  <g class="layer-street">
    <!-- Asphalt road -->
    <rect x="${-pad}" y="${-168}" width="${w + pad * 2}" height="106" fill="${p.street}" />
    <!-- Road dashed centerline -->
    <line x1="${-pad + 18}" y1="${-116}" x2="${w + pad - 18}" y2="${-116}" stroke="${p.paper}" stroke-width="3" stroke-dasharray="28 22" opacity="0.65" />
    <!-- Sidewalk -->
    <rect x="${-pad}" y="${-62}" width="${w + pad * 2}" height="62" fill="${p.sidewalk}" />
    <line x1="${-pad}" y1="${-62}" x2="${w + pad}" y2="${-62}" stroke="${p.dimLine}" stroke-width="1.6" opacity="0.55" />
    <!-- Curb cuts (rebaixamento de guia) for driveways -->
    <rect x="${mx(0.6)}" y="${-62}" width="${mx(5.2)}" height="10" fill="${p.lotBase}" opacity="0.7" />
    <rect x="${mx(8.6)}" y="${-62}" width="${mx(2.8)}" height="10" fill="${p.lotBase}" opacity="0.7" />
    <!-- Sidewalk tile grid hint -->
    ${Array.from({ length: 16 }, (_, i) => {
      const x = mx(i);
      return `<line x1="${x}" y1="${-62}" x2="${x}" y2="0" stroke="${p.dimLine}" stroke-width="0.6" opacity="0.22" />`;
    }).join("")}
    <!-- Street Name -->
    <text x="${w / 2}" y="${-136}" text-anchor="middle" fill="${p.textPrimary}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="12.5" font-weight="700" letter-spacing="2.2" opacity="0.86">
      ${escapeXml(plan.meta.streetName)}
    </text>
    <!-- Traffic direction arrows -->
    <path d="M 16 -92 L 78 -92 M 68 -99 L 80 -92 L 68 -85" stroke="${p.paper}" stroke-width="2.2" fill="none" opacity="0.78"/>
    <path d="M ${w - 16} -92 L ${w - 78} -92 M ${w - 68} -99 L ${w - 80} -92 L ${w - 68} -85" stroke="${p.paper}" stroke-width="2.2" fill="none" opacity="0.78"/>
    <!-- Entry labels on sidewalk -->
    <text x="${mx(3.2)}" y="${-20}" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="600">GARAGEM (2 VAGAS)</text>
    <text x="${mx(7.6)}" y="${-20}" text-anchor="middle" fill="${p.accentTeal}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="700">ALAMEDA</text>
    <text x="${mx(10.0)}" y="${-20}" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="600">1 VAGA</text>
    <text x="${mx(12.9)}" y="${-20}" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="600">BIKE / SURF</text>
    <!-- Curb / property line gate markers -->
    <line x1="0" y1="0" x2="${w}" y2="0" stroke="${p.wall}" stroke-width="3.2" />
    <!-- Gate openings -->
    <line x1="${mx(0.6)}" y1="0" x2="${mx(5.8)}" y2="0" stroke="${p.brise}" stroke-width="4" stroke-dasharray="10 4"/>
    <line x1="${mx(7.0)}" y1="0" x2="${mx(8.2)}" y2="0" stroke="${p.accentTeal}" stroke-width="4.2"/>
    <line x1="${mx(8.8)}" y1="0" x2="${mx(11.4)}" y2="0" stroke="${p.brise}" stroke-width="4" stroke-dasharray="10 4"/>
  </g>`;
}

function renderExteriorZones(
  zones: ExteriorZone[],
  p: ReturnType<typeof getPalette>,
  selectedZoneId: string | null | undefined,
  dimmed: boolean,
): string {
  const opacity = dimmed ? 0.55 : 1;
  return `
  <g class="layer-exterior" opacity="${opacity}">
    ${zones
      .map((z) => {
        let fill: string;
        let stroke = "none";
        let strokeW = 0.8;
        let extra = "";

        switch (z.kind) {
          case "lawn":
            fill = "url(#pat-lawn)";
            break;
          case "garden-bed":
            fill = "url(#pat-lawn)";
            stroke = p.lawnLine;
            break;
          case "deck":
            fill = "url(#pat-deck)";
            stroke = p.deckLine;
            break;
          case "pisograma":
            fill = "url(#pat-pisograma)";
            stroke = p.dimLine;
            strokeW = 0.7;
            // Subtle pergola beams over parking spots
            extra = `<rect x="${fmt(mx(z.x + 0.1))}" y="${fmt(my(z.y + 0.25))}" width="${fmt(mx(z.w - 0.2))}" height="${fmt(my(z.h - 0.55))}" fill="url(#pat-pergola)" opacity="0.48" pointer-events="none"/>`;
            break;
          case "pool":
            fill = "url(#pat-pool)";
            stroke = p.poolHighlight;
            strokeW = 2.6;
            extra = `<rect x="${fmt(mx(z.x + 0.12))}" y="${fmt(my(z.y + 0.12))}" width="${fmt(mx(z.w - 0.24))}" height="${fmt(my(z.h - 0.24))}" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1" pointer-events="none"/>
                     <rect x="${fmt(mx(z.x + 0.08))}" y="${fmt(my(z.y + 0.08))}" width="${fmt(mx(0.62))}" height="${fmt(my(z.h - 0.16))}" fill="rgba(255,255,255,0.18)" pointer-events="none"/>`;
            break;
          case "gravel":
            fill = "url(#pat-gravel)";
            break;
          default:
            fill = p.lotBase;
        }

        const isSel = selectedZoneId === z.id;
        return `
        <g class="interactive-zone exterior-zone${isSel ? " is-selected" : ""}" data-zone-id="${escapeXml(z.id)}" tabindex="0" role="button" aria-label="${escapeXml(z.name)}">
          <rect x="${fmt(mx(z.x))}" y="${fmt(my(z.y))}" width="${fmt(mx(z.w))}" height="${fmt(my(z.h))}" fill="${fill}" stroke="${isSel ? p.accentTeal : stroke}" stroke-width="${isSel ? 3 : strokeW}" rx="${z.kind === "pool" ? 4 : 0}" />
          ${extra}
        </g>`;
      })
      .join("")}
  </g>`;
}

function renderSteppingStones(
  plan: MasterPlan,
  p: ReturnType<typeof getPalette>,
): string {
  return `
  <g class="layer-stepping-stones" pointer-events="none">
    ${plan.steppingStones
      .map(
        (s) =>
          `<rect x="${fmt(mx(s.x))}" y="${fmt(my(s.y))}" width="${fmt(mx(s.w))}" height="${fmt(my(s.h))}" rx="3" fill="${p.paper}" stroke="${p.dimLine}" stroke-width="0.9" opacity="0.92" />`,
      )
      .join("")}
  </g>`;
}

function renderTree(t: TreeItem, theme: "light" | "dark"): string {
  const cx = mx(t.x);
  const cy = my(t.y);
  const r = mx(t.radius);

  if (t.kind === "palm" || t.kind === "coconut") {
    const fronds = t.kind === "coconut" ? 9 : 7;
    const baseColor =
      t.kind === "coconut"
        ? theme === "dark"
          ? "#2F6844"
          : "#5C915B"
        : theme === "dark"
          ? "#356E4C"
          : "#689B62";
    const lightColor = theme === "dark" ? "#4C9166" : "#85B87A";
    const paths = Array.from({ length: fronds }, (_, i) => {
      const ang = (i * 360) / fronds + ((t.x * 37) % 45);
      const rad = (ang * Math.PI) / 180;
      const ex = cx + Math.cos(rad) * r;
      const ey = cy + Math.sin(rad) * r;
      const px = -Math.sin(rad) * r * 0.24;
      const py = Math.cos(rad) * r * 0.24;
      const mx1 = cx + Math.cos(rad) * r * 0.55;
      const my1 = cy + Math.sin(rad) * r * 0.55;
      return `<path d="M ${fmt(cx)} ${fmt(cy)} Q ${fmt(mx1 + px)} ${fmt(my1 + py)} ${fmt(ex)} ${fmt(ey)} Q ${fmt(mx1 - px)} ${fmt(my1 - py)} ${fmt(cx)} ${fmt(cy)} Z" fill="${i % 2 === 0 ? baseColor : lightColor}" stroke="rgba(25,45,25,0.28)" stroke-width="0.6"/>`;
    }).join("");
    return `<g filter="url(#filt-tree)">${paths}<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r * 0.14)}" fill="#6E5233"/></g>`;
  }

  if (t.kind === "agave") {
    const spikes = 8;
    const fill = theme === "dark" ? "#477E73" : "#6DA397";
    const pts = Array.from({ length: spikes * 2 }, (_, i) => {
      const rad = (i * Math.PI) / spikes;
      const rr = i % 2 === 0 ? r : r * 0.38;
      return `${fmt(cx + Math.cos(rad) * rr)},${fmt(cy + Math.sin(rad) * rr)}`;
    }).join(" ");
    return `<polygon points="${pts}" fill="${fill}" stroke="rgba(20,50,45,0.35)" stroke-width="0.7" opacity="0.95"/>`;
  }

  if (t.kind === "heliconia") {
    const leaf = theme === "dark" ? "#2F663C" : "#588E56";
    const flower = theme === "dark" ? "#D46244" : "#C84F32";
    return `<g filter="url(#filt-tree)">
      <ellipse cx="${fmt(cx - r * 0.25)}" cy="${fmt(cy)}" rx="${fmt(r * 0.65)}" ry="${fmt(r * 0.42)}" fill="${leaf}" transform="rotate(-25 ${fmt(cx)} ${fmt(cy)})"/>
      <ellipse cx="${fmt(cx + r * 0.22)}" cy="${fmt(cy + r * 0.1)}" rx="${fmt(r * 0.6)}" ry="${fmt(r * 0.38)}" fill="${leaf}" transform="rotate(35 ${fmt(cx)} ${fmt(cy)})" opacity="0.9"/>
      <circle cx="${fmt(cx - r * 0.15)}" cy="${fmt(cy - r * 0.1)}" r="${fmt(r * 0.17)}" fill="${flower}"/>
      <circle cx="${fmt(cx + r * 0.18)}" cy="${fmt(cy + r * 0.12)}" r="${fmt(r * 0.14)}" fill="${flower}"/>
    </g>`;
  }

  if (t.kind === "frangipani") {
    const leaf = theme === "dark" ? "#366847" : "#6A9C68";
    return `<g filter="url(#filt-tree)">
      <circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="${leaf}" opacity="0.88" stroke="rgba(25,45,25,0.28)" stroke-width="0.9"/>
      <circle cx="${fmt(cx - r * 0.3)}" cy="${fmt(cy - r * 0.2)}" r="${fmt(r * 0.13)}" fill="#F9F4E3"/>
      <circle cx="${fmt(cx + r * 0.25)}" cy="${fmt(cy - r * 0.15)}" r="${fmt(r * 0.12)}" fill="#F9F4E3"/>
      <circle cx="${fmt(cx + r * 0.05)}" cy="${fmt(cy + r * 0.3)}" r="${fmt(r * 0.12)}" fill="#F9F4E3"/>
      <circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r * 0.1)}" fill="#6E5233"/>
    </g>`;
  }

  if (t.kind === "jabuticaba") {
    const outer = theme === "dark" ? "#255233" : "#4E7D4A";
    const mid = theme === "dark" ? "#336E45" : "#69995F";
    const hi = theme === "dark" ? "#498A5C" : "#85B378";
    return `<g filter="url(#filt-tree)">
      <circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="${outer}" opacity="0.88" stroke="rgba(20,40,20,0.3)" stroke-width="1"/>
      <circle cx="${fmt(cx - r * 0.16)}" cy="${fmt(cy - r * 0.16)}" r="${fmt(r * 0.72)}" fill="${mid}" opacity="0.72"/>
      <circle cx="${fmt(cx - r * 0.28)}" cy="${fmt(cy - r * 0.24)}" r="${fmt(r * 0.42)}" fill="${hi}" opacity="0.58"/>
      <circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r * 0.11)}" fill="#5B432C" opacity="0.75"/>
    </g>`;
  }

  // shrub / clúsia
  const fill = theme === "dark" ? "#2B5B3B" : "#5F8F5B";
  return `<g>
    <circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="${fill}" opacity="0.86" stroke="rgba(25,45,25,0.22)" stroke-width="0.7"/>
    <circle cx="${fmt(cx - r * 0.2)}" cy="${fmt(cy - r * 0.18)}" r="${fmt(r * 0.55)}" fill="${theme === "dark" ? "#3B7850" : "#7CB075"}" opacity="0.5"/>
  </g>`;
}

function renderFurniture(
  item: FurnitureItem,
  p: ReturnType<typeof getPalette>,
  theme: "light" | "dark",
): string {
  const x = mx(item.x);
  const y = my(item.y);
  const w = mx(item.w);
  const h = my(item.h);
  const s = p.furnitureStroke;
  const f = p.furnitureFill;
  const acc = p.furnitureAccent;

  switch (item.kind) {
    case "rug":
      return `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="${theme === "dark" ? "#29302C" : "#E7E0D3"}" stroke="${p.dimLine}" stroke-width="0.6" stroke-dasharray="4 3" opacity="0.78"/>`;

    case "sofa-l":
      return `<g>
        <path d="M ${fmt(x)} ${fmt(y)} h ${fmt(w)} v ${fmt(h * 0.4)} h ${fmt(-w * 0.6)} v ${fmt(h * 0.6)} h ${fmt(-w * 0.4)} Z" fill="${theme === "dark" ? "#36443D" : "#D9D3C7"}" stroke="${s}" stroke-width="1.2"/>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h * 0.11)}" fill="${acc}" opacity="0.32" stroke="${s}" stroke-width="0.8"/>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w * 0.11)}" height="${fmt(h)}" fill="${acc}" opacity="0.32" stroke="${s}" stroke-width="0.8"/>
        <line x1="${fmt(x + w * 0.4)}" y1="${fmt(y + h * 0.11)}" x2="${fmt(x + w * 0.4)}" y2="${fmt(y + h * 0.4)}" stroke="${s}" stroke-width="0.7" opacity="0.6"/>
        <line x1="${fmt(x + w * 0.7)}" y1="${fmt(y + h * 0.11)}" x2="${fmt(x + w * 0.7)}" y2="${fmt(y + h * 0.4)}" stroke="${s}" stroke-width="0.7" opacity="0.6"/>
        <line x1="${fmt(x + w * 0.11)}" y1="${fmt(y + h * 0.7)}" x2="${fmt(x + w * 0.4)}" y2="${fmt(y + h * 0.7)}" stroke="${s}" stroke-width="0.7" opacity="0.6"/>
      </g>`;

    case "sofa-3": {
      const vertical = h > w;
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="3" fill="${theme === "dark" ? "#36443D" : "#D9D3C7"}" stroke="${s}" stroke-width="1.2"/>
        ${
          vertical
            ? `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w * 0.24)}" height="${fmt(h)}" fill="${acc}" opacity="0.32" stroke="${s}" stroke-width="0.8"/>
               <line x1="${fmt(x + w * 0.24)}" y1="${fmt(y + h / 3)}" x2="${fmt(x + w)}" y2="${fmt(y + h / 3)}" stroke="${s}" stroke-width="0.65" opacity="0.6"/>
               <line x1="${fmt(x + w * 0.24)}" y1="${fmt(y + (2 * h) / 3)}" x2="${fmt(x + w)}" y2="${fmt(y + (2 * h) / 3)}" stroke="${s}" stroke-width="0.65" opacity="0.6"/>`
            : `<rect x="${fmt(x)}" y="${fmt(y + h * 0.74)}" width="${fmt(w)}" height="${fmt(h * 0.26)}" fill="${acc}" opacity="0.32" stroke="${s}" stroke-width="0.8"/>
               <line x1="${fmt(x + w / 3)}" y1="${fmt(y)}" x2="${fmt(x + w / 3)}" y2="${fmt(y + h * 0.74)}" stroke="${s}" stroke-width="0.65" opacity="0.6"/>
               <line x1="${fmt(x + (2 * w) / 3)}" y1="${fmt(y)}" x2="${fmt(x + (2 * w) / 3)}" y2="${fmt(y + h * 0.74)}" stroke="${s}" stroke-width="0.65" opacity="0.6"/>`
        }
      </g>`;
    }

    case "sofa-2":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="3" fill="${theme === "dark" ? "#36443D" : "#D9D3C7"}" stroke="${s}" stroke-width="1.1"/>
        <rect x="${fmt(x)}" y="${fmt(y + h * 0.72)}" width="${fmt(w)}" height="${fmt(h * 0.28)}" rx="2" fill="${acc}" opacity="0.34" stroke="${s}" stroke-width="0.75"/>
        <line x1="${fmt(x + w / 2)}" y1="${fmt(y)}" x2="${fmt(x + w / 2)}" y2="${fmt(y + h * 0.72)}" stroke="${s}" stroke-width="0.65" opacity="0.6"/>
      </g>`;

    case "armchair":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="5" fill="${theme === "dark" ? "#403B34" : "#DFCCB5"}" stroke="${s}" stroke-width="1"/>
        <rect x="${fmt(x + w * 0.18)}" y="${fmt(y + h * 0.18)}" width="${fmt(w * 0.64)}" height="${fmt(h * 0.6)}" rx="3" fill="none" stroke="${s}" stroke-width="0.7" opacity="0.65"/>
      </g>`;

    case "coffee-table":
      return `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="3" fill="${f}" stroke="${s}" stroke-width="1"/>`;

    case "coffee-round":
      return `<circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h / 2)}" r="${fmt(Math.min(w, h) / 2)}" fill="${f}" stroke="${s}" stroke-width="1"/>`;

    case "tv-panel":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="1" fill="${theme === "dark" ? "#4B3A2A" : "#A9845E"}" stroke="${s}" stroke-width="0.8"/>
        <rect x="${fmt(x + (w > h ? w * 0.12 : w * 0.3))}" y="${fmt(y + (h > w ? h * 0.12 : h * 0.3))}" width="${fmt(w > h ? w * 0.76 : w * 0.4)}" height="${fmt(h > w ? h * 0.76 : h * 0.4)}" fill="${p.wall}" opacity="0.85"/>
      </g>`;

    case "dining-6": {
      const tw = w * 0.56;
      const tx = x + (w - tw) / 2;
      const chairs = [0.22, 0.5, 0.78].map(
        (fpos) =>
          `<rect x="${fmt(tx - 10)}" y="${fmt(y + h * fpos - 7)}" width="9" height="14" rx="2" fill="${f}" stroke="${s}" stroke-width="0.85"/>
           <rect x="${fmt(tx + tw + 1)}" y="${fmt(y + h * fpos - 7)}" width="9" height="14" rx="2" fill="${f}" stroke="${s}" stroke-width="0.85"/>`,
      );
      return `<g>${chairs.join("")}<rect x="${fmt(tx)}" y="${fmt(y + 4)}" width="${fmt(tw)}" height="${fmt(h - 8)}" rx="3" fill="${theme === "dark" ? "#3B3025" : "#E5D3BA"}" stroke="${s}" stroke-width="1.2"/></g>`;
    }

    case "dining-4": {
      const th = h * 0.6;
      const ty = y + (h - th) / 2;
      return `<g>
        ${[0.28, 0.72]
          .map(
            (fx) =>
              `<rect x="${fmt(x + w * fx - 7)}" y="${fmt(ty - 9)}" width="14" height="8" rx="2" fill="${f}" stroke="${s}" stroke-width="0.8"/>
               <rect x="${fmt(x + w * fx - 7)}" y="${fmt(ty + th + 1)}" width="14" height="8" rx="2" fill="${f}" stroke="${s}" stroke-width="0.8"/>`,
          )
          .join("")}
        <rect x="${fmt(x + 4)}" y="${fmt(ty)}" width="${fmt(w - 8)}" height="${fmt(th)}" rx="3" fill="${theme === "dark" ? "#3B3025" : "#E5D3BA"}" stroke="${s}" stroke-width="1.1"/>
      </g>`;
    }

    case "dining-bistro": {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const r = Math.min(w, h) * 0.34;
      return `<g>
        <circle cx="${fmt(cx - r - 6)}" cy="${fmt(cy)}" r="6" fill="${f}" stroke="${s}" stroke-width="0.8"/>
        <circle cx="${fmt(cx + r + 6)}" cy="${fmt(cy)}" r="6" fill="${f}" stroke="${s}" stroke-width="0.8"/>
        <circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="${theme === "dark" ? "#3B3025" : "#E5D3BA"}" stroke="${s}" stroke-width="1.1"/>
      </g>`;
    }

    case "counter-kitchen":
      return `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${theme === "dark" ? "#2A302C" : "#E3E0D7"}" stroke="${s}" stroke-width="1.1"/>`;

    case "island":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="${theme === "dark" ? "#333C36" : "#ECE9DF"}" stroke="${s}" stroke-width="1.3"/>
        <line x1="${fmt(x + 4)}" y1="${fmt(y + 4)}" x2="${fmt(x + w - 4)}" y2="${fmt(y + 4)}" stroke="${s}" stroke-width="0.6" opacity="0.35"/>
      </g>`;

    case "bar-stool":
      return `<circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h / 2)}" r="${fmt(Math.min(w, h) / 2)}" fill="${acc}" opacity="0.72" stroke="${s}" stroke-width="0.9"/>`;

    case "fridge":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="${theme === "dark" ? "#353F40" : "#DCE2E3"}" stroke="${s}" stroke-width="1.2"/>
        <line x1="${fmt(x + 3)}" y1="${fmt(y + 3)}" x2="${fmt(x + w - 3)}" y2="${fmt(y + h - 3)}" stroke="${s}" stroke-width="0.6" opacity="0.4"/>
        <line x1="${fmt(x + w - 3)}" y1="${fmt(y + 3)}" x2="${fmt(x + 3)}" y2="${fmt(y + h - 3)}" stroke="${s}" stroke-width="0.6" opacity="0.4"/>
      </g>`;

    case "stove":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="1" fill="${theme === "dark" ? "#1E2120" : "#2C322E"}" stroke="${s}" stroke-width="0.9"/>
        <circle cx="${fmt(x + w * 0.3)}" cy="${fmt(y + h * 0.3)}" r="3.6" fill="none" stroke="#E0E4DF" stroke-width="0.9"/>
        <circle cx="${fmt(x + w * 0.7)}" cy="${fmt(y + h * 0.3)}" r="2.8" fill="none" stroke="#E0E4DF" stroke-width="0.9"/>
        <circle cx="${fmt(x + w * 0.3)}" cy="${fmt(y + h * 0.7)}" r="2.8" fill="none" stroke="#E0E4DF" stroke-width="0.9"/>
        <circle cx="${fmt(x + w * 0.7)}" cy="${fmt(y + h * 0.7)}" r="3.6" fill="none" stroke="#E0E4DF" stroke-width="0.9"/>
      </g>`;

    case "sink-kitchen":
      return `<g>
        <rect x="${fmt(x + 2)}" y="${fmt(y + 2)}" width="${fmt(w - 4)}" height="${fmt(h - 4)}" rx="2" fill="${theme === "dark" ? "#243133" : "#F4F8F8"}" stroke="${s}" stroke-width="0.9"/>
        <circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h / 2)}" r="2.2" fill="${s}"/>
      </g>`;

    case "bed-king":
    case "bed-queen":
    case "bed-double":
    case "bed-single": {
      const twoPillows = item.kind !== "bed-single";
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="3" fill="${theme === "dark" ? "#2B3530" : "#F8F5EE"}" stroke="${s}" stroke-width="1.2"/>
        <!-- Headboard -->
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="6" fill="${acc}" opacity="0.55" stroke="${s}" stroke-width="0.8"/>
        <!-- Folded duvet -->
        <rect x="${fmt(x + 2)}" y="${fmt(y + h * 0.34)}" width="${fmt(w - 4)}" height="${fmt(h * 0.63)}" rx="2" fill="${theme === "dark" ? "#384D47" : "#D9E4DF"}" stroke="${s}" stroke-width="0.7" opacity="0.9"/>
        <line x1="${fmt(x + 2)}" y1="${fmt(y + h * 0.44)}" x2="${fmt(x + w - 2)}" y2="${fmt(y + h * 0.44)}" stroke="${s}" stroke-width="0.7" opacity="0.55"/>
        <!-- Pillows -->
        ${
          twoPillows
            ? `<rect x="${fmt(x + w * 0.08)}" y="${fmt(y + 9)}" width="${fmt(w * 0.38)}" height="${fmt(h * 0.18)}" rx="3" fill="${p.paper}" stroke="${s}" stroke-width="0.8"/>
               <rect x="${fmt(x + w * 0.54)}" y="${fmt(y + 9)}" width="${fmt(w * 0.38)}" height="${fmt(h * 0.18)}" rx="3" fill="${p.paper}" stroke="${s}" stroke-width="0.8"/>`
            : `<rect x="${fmt(x + w * 0.16)}" y="${fmt(y + 9)}" width="${fmt(w * 0.68)}" height="${fmt(h * 0.18)}" rx="3" fill="${p.paper}" stroke="${s}" stroke-width="0.8"/>`
        }
      </g>`;
    }

    case "nightstand":
      return `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="${theme === "dark" ? "#3A3025" : "#E5D3BA"}" stroke="${s}" stroke-width="0.9"/>`;

    case "wardrobe":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${theme === "dark" ? "#352F28" : "#E4D8C7"}" stroke="${s}" stroke-width="1"/>
        <line x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(x + w)}" y2="${fmt(y + h)}" stroke="${s}" stroke-width="0.6" opacity="0.45"/>
        <line x1="${fmt(x + w)}" y1="${fmt(y)}" x2="${fmt(x)}" y2="${fmt(y + h)}" stroke="${s}" stroke-width="0.6" opacity="0.45"/>
      </g>`;

    case "desk":
      return `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="1" fill="${theme === "dark" ? "#3B3228" : "#E5D4BE"}" stroke="${s}" stroke-width="1"/>`;

    case "chair-office":
      return `<circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h / 2)}" r="${fmt(Math.min(w, h) * 0.44)}" fill="${f}" stroke="${s}" stroke-width="0.9"/>`;

    case "bookshelf":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${theme === "dark" ? "#3B3228" : "#DFCCB3"}" stroke="${s}" stroke-width="0.9"/>
        ${[0.25, 0.5, 0.75]
          .map(
            (fr) =>
              `<line x1="${fmt(x)}" y1="${fmt(y + h * fr)}" x2="${fmt(x + w)}" y2="${fmt(y + h * fr)}" stroke="${s}" stroke-width="0.65" opacity="0.5"/>`,
          )
          .join("")}
      </g>`;

    case "toilet":
      return `<g>
        <rect x="${fmt(x + 2)}" y="${fmt(y)}" width="${fmt(w - 4)}" height="${fmt(h * 0.34)}" rx="2" fill="${p.paper}" stroke="${s}" stroke-width="0.9"/>
        <ellipse cx="${fmt(x + w / 2)}" cy="${fmt(y + h * 0.66)}" rx="${fmt(w * 0.42)}" ry="${fmt(h * 0.32)}" fill="${p.paper}" stroke="${s}" stroke-width="0.9"/>
      </g>`;

    case "vanity":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="1" fill="${p.paper}" stroke="${s}" stroke-width="0.95"/>
        <ellipse cx="${fmt(x + w / 2)}" cy="${fmt(y + h / 2)}" rx="${fmt(Math.min(w, h) * 0.32)}" ry="${fmt(Math.min(w, h) * 0.25)}" fill="none" stroke="${s}" stroke-width="0.8"/>
      </g>`;

    case "shower":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${theme === "dark" ? "#1E3336" : "#DCEBEB"}" stroke="${p.glass}" stroke-width="1.3"/>
        <line x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(x + w)}" y2="${fmt(y + h)}" stroke="${s}" stroke-width="0.6" opacity="0.38"/>
        <line x1="${fmt(x + w)}" y1="${fmt(y)}" x2="${fmt(x)}" y2="${fmt(y + h)}" stroke="${s}" stroke-width="0.6" opacity="0.38"/>
        <circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h / 2)}" r="2.6" fill="${s}" opacity="0.65"/>
      </g>`;

    case "washer":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="${p.paper}" stroke="${s}" stroke-width="1.05"/>
        <circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h / 2)}" r="${fmt(Math.min(w, h) * 0.32)}" fill="none" stroke="${s}" stroke-width="0.85"/>
        <text x="${fmt(x + w / 2)}" y="${fmt(y + h / 2 + 3)}" text-anchor="middle" fill="${p.textMuted}" font-size="7" font-family="'JetBrains Mono', monospace">M</text>
      </g>`;

    case "outdoor-shower":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="6" fill="url(#pat-deck)" stroke="${p.accentTeal}" stroke-width="1.35"/>
        <rect x="${fmt(x + 6)}" y="${fmt(y + 6)}" width="${fmt(w - 12)}" height="${fmt(h - 12)}" rx="4" fill="${theme === "dark" ? "rgba(31,92,97,0.35)" : "rgba(136,200,196,0.28)"}" stroke="${p.glass}" stroke-width="0.9" stroke-dasharray="3 2"/>
        <!-- Showerhead & drain -->
        <circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h * 0.42)}" r="7" fill="${p.paper}" stroke="${p.glass}" stroke-width="1.4"/>
        <circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h * 0.42)}" r="2" fill="${p.glass}"/>
        <line x1="${fmt(x + w / 2)}" y1="${fmt(y)}" x2="${fmt(x + w / 2)}" y2="${fmt(y + h * 0.42 - 7)}" stroke="${s}" stroke-width="1.6"/>
        <circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h * 0.72)}" r="2.2" fill="${s}" opacity="0.65"/>
        <text x="${fmt(x + w / 2)}" y="${fmt(y + h - 4)}" text-anchor="middle" fill="${p.textPrimary}" font-family="'JetBrains Mono', monospace" font-size="6.4" font-weight="700">DUCHA</text>
      </g>`;

    case "tank-sink":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="${p.paper}" stroke="${s}" stroke-width="0.95"/>
        <rect x="${fmt(x + 4)}" y="${fmt(y + 4)}" width="${fmt(w - 8)}" height="${fmt(h - 8)}" rx="2" fill="none" stroke="${s}" stroke-width="0.65" opacity="0.6"/>
        ${item.label ? `<text x="${fmt(x + w / 2)}" y="${fmt(y + h + 9)}" text-anchor="middle" fill="${p.textPrimary}" font-family="'JetBrains Mono', monospace" font-size="6.4" font-weight="700">${escapeXml(item.label.toUpperCase())}</text>` : ""}
      </g>`;

    case "bbq":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${theme === "dark" ? "#36322E" : "#DDD6CB"}" stroke="${s}" stroke-width="1.15"/>
        <rect x="${fmt(x + 6)}" y="${fmt(y + 5)}" width="${fmt(w * 0.36)}" height="${fmt(h - 10)}" fill="${theme === "dark" ? "#201E1C" : "#3C3630"}" stroke="${s}" stroke-width="0.8"/>
        <line x1="${fmt(x + 10)}" y1="${fmt(y + 9)}" x2="${fmt(x + 6 + w * 0.32)}" y2="${fmt(y + 9)}" stroke="#D46244" stroke-width="1.2"/>
        <circle cx="${fmt(x + w * 0.72)}" cy="${fmt(y + h / 2)}" r="5" fill="none" stroke="${s}" stroke-width="0.85"/>
      </g>`;

    case "lounger":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="4" fill="${p.paper}" stroke="${s}" stroke-width="1"/>
        <line x1="${fmt(x + 2)}" y1="${fmt(y + h * 0.28)}" x2="${fmt(x + w - 2)}" y2="${fmt(y + h * 0.28)}" stroke="${s}" stroke-width="0.8"/>
        <rect x="${fmt(x + 4)}" y="${fmt(y + 4)}" width="${fmt(w - 8)}" height="${fmt(h * 0.18)}" rx="2" fill="${acc}" opacity="0.35"/>
      </g>`;

    case "hammock":
      return `<g>
        <line x1="${fmt(x)}" y1="${fmt(y + h / 2)}" x2="${fmt(x + w)}" y2="${fmt(y + h / 2)}" stroke="${s}" stroke-width="0.8" stroke-dasharray="3 3"/>
        <path d="M ${fmt(x + 8)} ${fmt(y + h / 2)} Q ${fmt(x + w / 2)} ${fmt(y - 2)} ${fmt(x + w - 8)} ${fmt(y + h / 2)} Q ${fmt(x + w / 2)} ${fmt(y + h + 2)} ${fmt(x + 8)} ${fmt(y + h / 2)} Z" fill="${theme === "dark" ? "#514438" : "#EFE3D1"}" stroke="${acc}" stroke-width="1.1"/>
      </g>`;

    case "car":
      return `<g filter="url(#filt-tree)">
        <!-- Body -->
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="18" fill="${theme === "dark" ? "#364440" : "#EAE6DD"}" stroke="${s}" stroke-width="1.4"/>
        <!-- Roof / cabin -->
        <rect x="${fmt(x + 9)}" y="${fmt(y + h * 0.22)}" width="${fmt(w - 18)}" height="${fmt(h * 0.56)}" rx="10" fill="${theme === "dark" ? "#25302D" : "#F8F6F1"}" stroke="${s}" stroke-width="1"/>
        <!-- Windshield & rear glass -->
        <path d="M ${fmt(x + 11)} ${fmt(y + h * 0.24)} L ${fmt(x + w - 11)} ${fmt(y + h * 0.24)} L ${fmt(x + w - 15)} ${fmt(y + h * 0.35)} L ${fmt(x + 15)} ${fmt(y + h * 0.35)} Z" fill="${p.glass}" opacity="0.32"/>
        <path d="M ${fmt(x + 14)} ${fmt(y + h * 0.67)} L ${fmt(x + w - 14)} ${fmt(y + h * 0.67)} L ${fmt(x + w - 11)} ${fmt(y + h * 0.76)} L ${fmt(x + 11)} ${fmt(y + h * 0.76)} Z" fill="${p.glass}" opacity="0.28"/>
        <!-- Side mirrors -->
        <rect x="${fmt(x - 5)}" y="${fmt(y + h * 0.28)}" width="6" height="10" rx="2" fill="${s}"/>
        <rect x="${fmt(x + w - 1)}" y="${fmt(y + h * 0.28)}" width="6" height="10" rx="2" fill="${s}"/>
        <!-- Headlights -->
        <rect x="${fmt(x + 10)}" y="${fmt(y + 1)}" width="12" height="4" rx="2" fill="#F6E5A6" opacity="0.85"/>
        <rect x="${fmt(x + w - 22)}" y="${fmt(y + 1)}" width="12" height="4" rx="2" fill="#F6E5A6" opacity="0.85"/>
        ${item.label ? `<text x="${fmt(x + w / 2)}" y="${fmt(y + h * 0.54)}" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="8.5" font-weight="600">${escapeXml(item.label)}</text>` : ""}
      </g>`;

    case "surf-rack":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="3" fill="${acc}" opacity="0.28" stroke="${acc}" stroke-width="1"/>
        <ellipse cx="${fmt(x + w * 0.24)}" cy="${fmt(y + h / 2)}" rx="4.5" ry="${fmt(h * 0.42)}" fill="#F0E9DC" stroke="${s}" stroke-width="0.8"/>
        <ellipse cx="${fmt(x + w * 0.5)}" cy="${fmt(y + h / 2)}" rx="4.5" ry="${fmt(h * 0.44)}" fill="#88C8C4" stroke="${s}" stroke-width="0.8"/>
        <ellipse cx="${fmt(x + w * 0.76)}" cy="${fmt(y + h / 2)}" rx="4.5" ry="${fmt(h * 0.4)}" fill="#D98B62" stroke="${s}" stroke-width="0.8"/>
      </g>`;

    case "bike-rack":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="${theme === "dark" ? "#26302B" : "#E6E2D8"}" stroke="${s}" stroke-width="0.8" stroke-dasharray="3 2"/>
        ${[0.24, 0.52, 0.8]
          .map(
            (fy) =>
              `<line x1="${fmt(x + 8)}" y1="${fmt(y + h * fy)}" x2="${fmt(x + w - 8)}" y2="${fmt(y + h * fy)}" stroke="${s}" stroke-width="1.8"/>
               <line x1="${fmt(x + 14)}" y1="${fmt(y + h * fy - 6)}" x2="${fmt(x + 14)}" y2="${fmt(y + h * fy + 6)}" stroke="${s}" stroke-width="1.2"/>`,
          )
          .join("")}
      </g>`;

    case "trash-bin":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="${theme === "dark" ? "#2B312E" : "#DED9CE"}" stroke="${s}" stroke-width="0.9"/>
        <rect x="${fmt(x + 4)}" y="${fmt(y + 4)}" width="${fmt((w - 12) / 2)}" height="${fmt(h - 8)}" rx="2" fill="#4E7A5B" opacity="0.65"/>
        <rect x="${fmt(x + 8 + (w - 12) / 2)}" y="${fmt(y + 4)}" width="${fmt((w - 12) / 2)}" height="${fmt(h - 8)}" rx="2" fill="#4F6D8A" opacity="0.65"/>
      </g>`;

    case "bench":
      return `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="3" fill="${acc}" opacity="0.72" stroke="${s}" stroke-width="1"/>`;

    case "planter-box":
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" rx="2" fill="${p.lawn}" stroke="${s}" stroke-width="0.9"/>
        <circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h * 0.3)}" r="5" fill="#588E56"/>
        <circle cx="${fmt(x + w / 2)}" cy="${fmt(y + h * 0.7)}" r="5.5" fill="#6DA368"/>
      </g>`;

    case "stairs-u": {
      const gap = 4;
      const fw = (w - gap) / 2;
      const landingH = Math.min(h * 0.28, 30);
      const runH = h - landingH;
      const steps = 7;
      const stepH = runH / steps;
      const lines = Array.from({ length: steps + 1 }, (_, i) => {
        const sy = y + i * stepH;
        return `<line x1="${fmt(x)}" y1="${fmt(sy)}" x2="${fmt(x + fw)}" y2="${fmt(sy)}" stroke="${s}" stroke-width="0.8"/>
                <line x1="${fmt(x + fw + gap)}" y1="${fmt(sy)}" x2="${fmt(x + w)}" y2="${fmt(sy)}" stroke="${s}" stroke-width="0.8"/>`;
      }).join("");
      const isUpper = item.floor === "superior";
      // By default ground starts on left flight; flip swaps start/end flights (used on Casa Principal to arrive right at the upper Hall)
      const startOnRight = item.flip ? !isUpper : isUpper;
      const startX = startOnRight ? x + fw + gap + fw / 2 : x + fw / 2;
      const endX = startOnRight ? x + fw / 2 : x + fw + gap + fw / 2;
      const edgeX1 = startOnRight ? x + fw + gap + 2 : x + 2;
      const edgeX2 = startOnRight ? x + w - 2 : x + fw - 2;
      const tag = isUpper ? "DESCE" : "SOBE";
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${theme === "dark" ? "#2B312E" : "#F4F1EA"}" stroke="${s}" stroke-width="1.1"/>
        <rect x="${fmt(x + fw)}" y="${fmt(y)}" width="${fmt(gap)}" height="${fmt(runH)}" fill="${p.wall}" opacity="0.35"/>
        ${lines}
        <!-- Entry highlight edge -->
        <line x1="${fmt(edgeX1)}" y1="${fmt(y + 1)}" x2="${fmt(edgeX2)}" y2="${fmt(y + 1)}" stroke="${p.accentTeal}" stroke-width="3"/>
        <!-- Clear directional path from entry -->
        <path d="M ${fmt(startX)} ${fmt(y + 8)} L ${fmt(startX)} ${fmt(y + runH + landingH / 2)} L ${fmt(endX)} ${fmt(y + runH + landingH / 2)} L ${fmt(endX)} ${fmt(y + 11)}" fill="none" stroke="${p.accentTeal}" stroke-width="1.9" stroke-linejoin="round" marker-end="url(#arrow-stair)"/>
        <circle cx="${fmt(startX)}" cy="${fmt(y + 8)}" r="4.2" fill="${p.accentTeal}" stroke="${p.paper}" stroke-width="1.2"/>
        <!-- Entry badge -->
        <rect x="${fmt(startX - 18)}" y="${fmt(y + 15)}" width="36" height="12" rx="3" fill="${p.accentTeal}" opacity="0.95"/>
        <text x="${fmt(startX)}" y="${fmt(y + 23.8)}" text-anchor="middle" fill="${theme === "dark" ? "#101916" : "#FFFFFF"}" font-family="'JetBrains Mono', monospace" font-size="6.8" font-weight="800" letter-spacing="0.3">${tag}</text>
      </g>`;
    }

    case "stairs-straight": {
      const steps = 11;
      const stepH = h / steps;
      const lines = Array.from({ length: steps + 1 }, (_, i) => {
        const sy = y + i * stepH;
        return `<line x1="${fmt(x)}" y1="${fmt(sy)}" x2="${fmt(x + w)}" y2="${fmt(sy)}" stroke="${s}" stroke-width="0.8"/>`;
      }).join("");
      const isUpper = item.floor === "superior";
      const startY = isUpper ? y + h - 8 : y + 8;
      const endY = isUpper ? y + 11 : y + h - 11;
      const entryEdgeY = isUpper ? y + h - 1 : y + 1;
      const badgeY = isUpper ? y + h - 27 : y + 16;
      const tag = isUpper ? "DESCE" : "SOBE";
      return `<g>
        <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${theme === "dark" ? "#2B312E" : "#F4F1EA"}" stroke="${s}" stroke-width="1.1"/>
        ${lines}
        <!-- Entry highlight edge -->
        <line x1="${fmt(x + 2)}" y1="${fmt(entryEdgeY)}" x2="${fmt(x + w - 2)}" y2="${fmt(entryEdgeY)}" stroke="${p.accentTeal}" stroke-width="3"/>
        <line x1="${fmt(x + w / 2)}" y1="${fmt(startY)}" x2="${fmt(x + w / 2)}" y2="${fmt(endY)}" stroke="${p.accentTeal}" stroke-width="1.9" marker-end="url(#arrow-stair)"/>
        <circle cx="${fmt(x + w / 2)}" cy="${fmt(startY)}" r="4.2" fill="${p.accentTeal}" stroke="${p.paper}" stroke-width="1.2"/>
        <!-- Entry badge -->
        <rect x="${fmt(x + w / 2 - 19)}" y="${fmt(badgeY)}" width="38" height="12" rx="3" fill="${p.accentTeal}" opacity="0.95"/>
        <text x="${fmt(x + w / 2)}" y="${fmt(badgeY + 8.8)}" text-anchor="middle" fill="${theme === "dark" ? "#101916" : "#FFFFFF"}" font-family="'JetBrains Mono', monospace" font-size="6.8" font-weight="800" letter-spacing="0.3">${tag}</text>
      </g>`;
    }

    default:
      return "";
  }
}

function renderRooms(
  rooms: RoomDef[],
  p: ReturnType<typeof getPalette>,
  theme: "light" | "dark",
  selectedRoomId: string | null | undefined,
  showZones: boolean,
): string {
  return `
  <g class="layer-rooms">
    ${rooms
      .map((r) => {
        const isSelected = r.id === selectedRoomId;
        const fill = showZones
          ? zoneTintByBuilding(r.buildingId, theme)
          : roomFillByCategory(r.category, p, theme);
        return `
        <rect
          class="interactive-room${isSelected ? " is-selected" : ""}"
          data-room-id="${escapeXml(r.id)}"
          x="${fmt(mx(r.x))}"
          y="${fmt(my(r.y))}"
          width="${fmt(mx(r.w))}"
          height="${fmt(my(r.h))}"
          fill="${fill}"
          stroke="${isSelected ? p.accentTeal : "transparent"}"
          stroke-width="${isSelected ? 3.2 : 0}"
          tabindex="0"
          role="button"
          aria-label="${escapeXml(`${r.name}, ${formatArea(rectArea(r))}`)}"
        />`;
      })
      .join("")}
  </g>`;
}

function renderWalls(
  walls: WallSegment[],
  p: ReturnType<typeof getPalette>,
): string {
  return `
  <g class="layer-walls" pointer-events="none">
    ${walls
      .map((w) => {
        const strokeW = Math.max(2.6, mx(w.thickness));
        if (w.kind === "cobogo") {
          return `<line x1="${fmt(mx(w.x1))}" y1="${fmt(my(w.y1))}" x2="${fmt(mx(w.x2))}" y2="${fmt(my(w.y2))}" stroke="${p.brise}" stroke-width="${fmt(strokeW)}" stroke-dasharray="6 4" stroke-linecap="butt"/>`;
        }
        if (w.kind === "brise") {
          return `<line x1="${fmt(mx(w.x1))}" y1="${fmt(my(w.y1))}" x2="${fmt(mx(w.x2))}" y2="${fmt(my(w.y2))}" stroke="${p.brise}" stroke-width="${fmt(strokeW)}" stroke-dasharray="3 3"/>`;
        }
        if (w.kind === "low") {
          return `<line x1="${fmt(mx(w.x1))}" y1="${fmt(my(w.y1))}" x2="${fmt(mx(w.x2))}" y2="${fmt(my(w.y2))}" stroke="${p.wallInternal}" stroke-width="${fmt(strokeW * 0.85)}" stroke-dasharray="12 4" opacity="0.72"/>`;
        }
        return `<line x1="${fmt(mx(w.x1))}" y1="${fmt(my(w.y1))}" x2="${fmt(mx(w.x2))}" y2="${fmt(my(w.y2))}" stroke="${w.kind === "external" ? p.wall : p.wallInternal}" stroke-width="${fmt(strokeW)}" stroke-linecap="square"/>`;
      })
      .join("")}
  </g>`;
}

function renderDoor(d: DoorOpening, p: ReturnType<typeof getPalette>): string {
  const x = mx(d.x);
  const y = my(d.y);
  const len = mx(d.width);

  if (d.swing === "sliding") {
    const x2 = d.orientation === "h" ? x + len : x;
    const y2 = d.orientation === "v" ? y + len : y;
    const dx = d.orientation === "v" ? 2.5 : 0;
    const dy = d.orientation === "h" ? 2.5 : 0;
    return `<g class="door-sliding" pointer-events="none">
      <line x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${p.paper}" stroke-width="9"/>
      <line x1="${fmt(x - dx)}" y1="${fmt(y - dy)}" x2="${fmt(x2 - dx)}" y2="${fmt(y2 - dy)}" stroke="${p.glass}" stroke-width="2"/>
      <line x1="${fmt(x + dx)}" y1="${fmt(y + dy)}" x2="${fmt(x2 + dx)}" y2="${fmt(y2 + dy)}" stroke="${p.glass}" stroke-width="2" stroke-dasharray="18 6"/>
    </g>`;
  }

  // Opening clear gap
  const ex = d.orientation === "h" ? x + len : x;
  const ey = d.orientation === "v" ? y + len : y;
  let leafX: number;
  let leafY: number;
  let arcX: number;
  let arcY: number;
  let sweep: number;

  if (d.orientation === "h") {
    if (d.swing === "sw") {
      leafX = x;
      leafY = y + len;
      arcX = ex;
      arcY = y;
      sweep = 0;
    } else if (d.swing === "se") {
      leafX = ex;
      leafY = y + len;
      arcX = x;
      arcY = y;
      sweep = 1;
    } else if (d.swing === "nw") {
      leafX = x;
      leafY = y - len;
      arcX = ex;
      arcY = y;
      sweep = 1;
    } else {
      leafX = ex;
      leafY = y - len;
      arcX = x;
      arcY = y;
      sweep = 0;
    }
  } else {
    if (d.swing === "ne") {
      leafX = x + len;
      leafY = y;
      arcX = x;
      arcY = ey;
      sweep = 1;
    } else if (d.swing === "nw") {
      leafX = x - len;
      leafY = y;
      arcX = x;
      arcY = ey;
      sweep = 0;
    } else if (d.swing === "se") {
      leafX = x + len;
      leafY = ey;
      arcX = x;
      arcY = y;
      sweep = 0;
    } else {
      leafX = x - len;
      leafY = ey;
      arcX = x;
      arcY = y;
      sweep = 1;
    }
  }

  const hingeX = Math.abs(leafX - x) < 1 || Math.abs(leafY - y) < 1 ? x : ex;
  const hingeY =
    Math.abs(leafX - x) < 1 && Math.abs(leafY - y) > 1
      ? y
      : d.orientation === "h"
        ? y
        : Math.abs(leafY - y) < 1
          ? y
          : ey;

  return `<g class="door-hinged" pointer-events="none">
    <line x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(ex)}" y2="${fmt(ey)}" stroke="${p.paper}" stroke-width="8.5"/>
    <line x1="${fmt(hingeX)}" y1="${fmt(hingeY)}" x2="${fmt(leafX)}" y2="${fmt(leafY)}" stroke="${p.brise}" stroke-width="2.1"/>
    <path d="M ${fmt(leafX)} ${fmt(leafY)} A ${fmt(len)} ${fmt(len)} 0 0 ${sweep} ${fmt(arcX)} ${fmt(arcY)}" fill="none" stroke="${p.textMuted}" stroke-width="0.9" stroke-dasharray="3 2.5" opacity="0.72"/>
  </g>`;
}

function renderWindow(
  win: WindowOpening,
  p: ReturnType<typeof getPalette>,
): string {
  const x = mx(win.x);
  const y = my(win.y);
  const len = mx(win.length);
  const x2 = win.orientation === "h" ? x + len : x;
  const y2 = win.orientation === "v" ? y + len : y;
  const color = win.kind === "brise" ? p.brise : p.glass;
  return `<g class="window" pointer-events="none">
    <line x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${p.paper}" stroke-width="8"/>
    <line x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${color}" stroke-width="${win.kind === "sliding-glass" ? 3.2 : 2.2}"/>
  </g>`;
}

function renderRoomLabels(
  rooms: RoomDef[],
  p: ReturnType<typeof getPalette>,
): string {
  return `
  <g class="layer-labels" pointer-events="none">
    ${rooms
      .map((r) => {
        const cx = mx(r.x + r.w / 2);
        const cy = my(r.y + r.h / 2);
        const label = r.shortLabel ?? r.name;
        const area = formatArea(rectArea(r));
        const fontSize = Math.min(wToFont(r.w), 11);
        return `
        <g transform="translate(${fmt(cx)} ${fmt(cy)})">
          <rect x="${fmt(-Math.max(label.length * 3.1, 24))}" y="${fmt(r.hideAreaLabel ? -8 : -14)}" width="${fmt(Math.max(label.length * 6.2, 48))}" height="${fmt(r.hideAreaLabel ? 16 : 27)}" rx="4" fill="${p.paper}" opacity="0.72"/>
          <text x="0" y="${r.hideAreaLabel ? 3 : -2}" text-anchor="middle" fill="${p.textPrimary}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="${fontSize}" font-weight="700" letter-spacing="0.2">${escapeXml(label)}</text>
          ${r.hideAreaLabel ? "" : `<text x="0" y="9" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="8.4" font-weight="500">${area}</text>`}
        </g>`;
      })
      .join("")}
  </g>`;
}

const wToFont = (wMeters: number): number => {
  if (wMeters < 1.3) return 8.2;
  if (wMeters < 2.2) return 9.2;
  return 10.5;
};

function renderDimensions(
  dims: DimensionLine[],
  p: ReturnType<typeof getPalette>,
): string {
  return `
  <g class="layer-dimensions" pointer-events="none">
    ${dims
      .map((d) => {
        const isH = Math.abs(d.y1 - d.y2) < 0.001;
        const off = mx(d.offset);
        if (isH) {
          const x1 = mx(d.x1);
          const x2 = mx(d.x2);
          const yBase = my(d.y1);
          const y = yBase + off;
          const mid = (x1 + x2) / 2;
          return `<g opacity="0.9">
            <line x1="${fmt(x1)}" y1="${fmt(yBase)}" x2="${fmt(x1)}" y2="${fmt(y + (off < 0 ? -6 : 6))}" stroke="${p.dimLine}" stroke-width="0.7" opacity="0.5"/>
            <line x1="${fmt(x2)}" y1="${fmt(yBase)}" x2="${fmt(x2)}" y2="${fmt(y + (off < 0 ? -6 : 6))}" stroke="${p.dimLine}" stroke-width="0.7" opacity="0.5"/>
            <line x1="${fmt(x1)}" y1="${fmt(y)}" x2="${fmt(x2)}" y2="${fmt(y)}" stroke="${p.dimLine}" stroke-width="1"/>
            <line x1="${fmt(x1 - 4)}" y1="${fmt(y + 4)}" x2="${fmt(x1 + 4)}" y2="${fmt(y - 4)}" stroke="${p.dimLine}" stroke-width="1.3"/>
            <line x1="${fmt(x2 - 4)}" y1="${fmt(y + 4)}" x2="${fmt(x2 + 4)}" y2="${fmt(y - 4)}" stroke="${p.dimLine}" stroke-width="1.3"/>
            <rect x="${fmt(mid - d.label.length * 3.3 - 4)}" y="${fmt(y - 7)}" width="${fmt(d.label.length * 6.6 + 8)}" height="14" rx="2" fill="${p.paper}"/>
            <text x="${fmt(mid)}" y="${fmt(y + 3.2)}" text-anchor="middle" fill="${p.textPrimary}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="600">${escapeXml(d.label)}</text>
          </g>`;
        }
        const y1 = my(d.y1);
        const y2 = my(d.y2);
        const xBase = mx(d.x1);
        const x = xBase + off;
        const mid = (y1 + y2) / 2;
        return `<g opacity="0.9">
          <line x1="${fmt(xBase)}" y1="${fmt(y1)}" x2="${fmt(x + (off < 0 ? -6 : 6))}" y2="${fmt(y1)}" stroke="${p.dimLine}" stroke-width="0.7" opacity="0.5"/>
          <line x1="${fmt(xBase)}" y1="${fmt(y2)}" x2="${fmt(x + (off < 0 ? -6 : 6))}" y2="${fmt(y2)}" stroke="${p.dimLine}" stroke-width="0.7" opacity="0.5"/>
          <line x1="${fmt(x)}" y1="${fmt(y1)}" x2="${fmt(x)}" y2="${fmt(y2)}" stroke="${p.dimLine}" stroke-width="1"/>
          <line x1="${fmt(x - 4)}" y1="${fmt(y1 + 4)}" x2="${fmt(x + 4)}" y2="${fmt(y1 - 4)}" stroke="${p.dimLine}" stroke-width="1.3"/>
          <line x1="${fmt(x - 4)}" y1="${fmt(y2 + 4)}" x2="${fmt(x + 4)}" y2="${fmt(y2 - 4)}" stroke="${p.dimLine}" stroke-width="1.3"/>
          <g transform="translate(${fmt(x)} ${fmt(mid)}) rotate(-90)">
            <rect x="${fmt(-d.label.length * 3.3 - 4)}" y="-7" width="${fmt(d.label.length * 6.6 + 8)}" height="14" rx="2" fill="${p.paper}"/>
            <text x="0" y="3.2" text-anchor="middle" fill="${p.textPrimary}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="600">${escapeXml(d.label)}</text>
          </g>
        </g>`;
      })
      .join("")}
  </g>`;
}

function renderBioclimatic(
  plan: MasterPlan,
  p: ReturnType<typeof getPalette>,
): string {
  const w = mx(plan.meta.lotWidth);
  const h = my(plan.meta.lotDepth);
  return `
  <g class="layer-bioclimatic" pointer-events="none">
    <!-- Prevailing maritime winds entering from the beach (TOP = Sul 180°) -->
    <g stroke="${p.wind}" stroke-width="1.9" fill="none" opacity="0.48" stroke-dasharray="9 6">
      <path d="M ${fmt(mx(7.6))} ${fmt(my(-0.6))} C ${fmt(mx(7.6))} ${fmt(my(3.2))}, ${fmt(mx(7.6))} ${fmt(my(9.0))}, ${fmt(mx(7.6))} ${fmt(my(17.8))}" marker-end="url(#arrow-wind)"/>
      <path d="M ${fmt(mx(3.4))} ${fmt(my(-0.4))} C ${fmt(mx(3.6))} ${fmt(my(3.4))}, ${fmt(mx(3.2))} ${fmt(my(7.0))}, ${fmt(mx(2.9))} ${fmt(my(15.2))}" marker-end="url(#arrow-wind)" opacity="0.58"/>
      <path d="M ${fmt(mx(11.4))} ${fmt(my(-0.4))} C ${fmt(mx(11.2))} ${fmt(my(3.4))}, ${fmt(mx(11.0))} ${fmt(my(6.6))}, ${fmt(mx(10.8))} ${fmt(my(14.6))}" marker-end="url(#arrow-wind)" opacity="0.58"/>
    </g>
    <!-- Beach / Maritime Wind badge -->
    <g transform="translate(${fmt(w + 62)} ${fmt(my(1.15))})">
      <circle cx="0" cy="0" r="29" fill="${p.paper}" stroke="${p.wind}" stroke-width="1.5" opacity="0.94"/>
      <text x="0" y="-10" text-anchor="middle" fill="${p.wind}" font-family="'JetBrains Mono', monospace" font-size="7.2" font-weight="700">MARÍTIMO</text>
      <text x="0" y="2" text-anchor="middle" fill="${p.textPrimary}" font-family="'JetBrains Mono', monospace" font-size="9" font-weight="800">S 180°</text>
      <text x="0" y="13" text-anchor="middle" fill="${p.wind}" font-family="'JetBrains Mono', monospace" font-size="6.8" font-weight="600">PRAIA ↑</text>
    </g>
    <!-- Solar orientation (Top = S 180° => Leste is LEFT, Norte is BOTTOM, Oeste is RIGHT) -->
    <!-- East: Morning Sun -->
    <path d="M ${fmt(-64)} ${fmt(h * 0.44)} Q ${fmt(-94)} ${fmt(h * 0.6)} ${fmt(-64)} ${fmt(h * 0.72)}" fill="none" stroke="${p.sun}" stroke-width="1.8" stroke-dasharray="5 5" opacity="0.68"/>
    <g transform="translate(${fmt(-64)} ${fmt(h * 0.38)})">
      <circle cx="0" cy="0" r="10.5" fill="${p.sun}" opacity="0.9"/>
      <circle cx="0" cy="0" r="16" fill="none" stroke="${p.sun}" stroke-width="1.4" stroke-dasharray="3 4"/>
      <text x="0" y="-31" text-anchor="middle" fill="${p.sun}" font-family="'JetBrains Mono', monospace" font-size="7.4" font-weight="700">SOL MANHÃ</text>
      <text x="0" y="-21" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="6.4">(LESTE)</text>
    </g>
    <!-- West: Afternoon Sun -->
    <path d="M ${fmt(w + 62)} ${fmt(h * 0.44)} Q ${fmt(w + 92)} ${fmt(h * 0.6)} ${fmt(w + 62)} ${fmt(h * 0.72)}" fill="none" stroke="${p.sun}" stroke-width="1.8" stroke-dasharray="5 5" opacity="0.68"/>
    <g transform="translate(${fmt(w + 62)} ${fmt(h * 0.38)})">
      <circle cx="0" cy="0" r="10.5" fill="${p.sun}" opacity="0.82"/>
      <circle cx="0" cy="0" r="16" fill="none" stroke="${p.sun}" stroke-width="1.4" stroke-dasharray="3 4"/>
      <text x="0" y="-31" text-anchor="middle" fill="${p.sun}" font-family="'JetBrains Mono', monospace" font-size="7.4" font-weight="700">SOL TARDE</text>
      <text x="0" y="-21" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="6.4">(OESTE)</text>
    </g>
    <!-- North solar culmination indicator at bottom (Southern Hemisphere: sun arcs through North) -->
    <text x="${fmt(w / 2)}" y="${fmt(h + 22)}" text-anchor="middle" fill="${p.sun}" font-family="'JetBrains Mono', monospace" font-size="7.4" font-weight="700" opacity="0.92">▲ ARCO SOLAR NORTE (LESTE ← · → OESTE)</text>
  </g>`;
}

function renderCompass(
  plan: MasterPlan,
  p: ReturnType<typeof getPalette>,
): string {
  // Top of plan = South (180°) => North (0°) points straight down (+90° screen, rotate 180°)
  const x = -66;
  const y = my(plan.meta.lotDepth) + 52;
  const deg = (az: number): number => ((az - 180 - 90) * Math.PI) / 180;
  const pos = (az: number, r: number) => ({
    x: fmt(Math.cos(deg(az)) * r),
    y: fmt(Math.sin(deg(az)) * r),
  });
  const nLbl = pos(0, 34);
  const lLbl = pos(90, 34);
  const sLbl = pos(180, 34);
  const oLbl = pos(270, 34);
  return `
  <g class="layer-compass" transform="translate(${fmt(x)} ${fmt(y)})" pointer-events="none">
    <circle cx="0" cy="0" r="24" fill="${p.paper}" stroke="${p.dimLine}" stroke-width="1.2"/>
    <g transform="rotate(180)">
      <polygon points="0,-18 5,-2 0,-6 -5,-2" fill="${p.accentTeal}"/>
      <polygon points="0,18 4,2 0,6 -4,2" fill="${p.dimLine}" opacity="0.5"/>
    </g>
    <!-- Top reference tick pointing straight toward the beach (Sul 180°) -->
    <line x1="0" y1="-24" x2="0" y2="-27" stroke="${p.wind}" stroke-width="1.8"/>
    <text x="${nLbl.x}" y="${Number(nLbl.y) + 3.5}" text-anchor="middle" fill="${p.accentTeal}" font-family="'JetBrains Mono', monospace" font-size="10.5" font-weight="800">N</text>
    <text x="${lLbl.x}" y="${Number(lLbl.y) + 3}" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="8.2" font-weight="600">L</text>
    <text x="${sLbl.x}" y="${Number(sLbl.y) + 2}" text-anchor="middle" fill="${p.wind}" font-family="'JetBrains Mono', monospace" font-size="8.6" font-weight="800">S</text>
    <text x="${oLbl.x}" y="${Number(oLbl.y) + 3}" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="8.2" font-weight="600">O</text>
  </g>`;
}

function renderSvgLegend(
  plan: MasterPlan,
  p: ReturnType<typeof getPalette>,
): string {
  const lotW = mx(plan.meta.lotWidth);
  const y0 = my(plan.meta.lotDepth) + 106;
  const items: Array<{ swatch: string; label: string }> = [
    {
      swatch: `<rect x="0" y="3" width="18" height="6" fill="${p.wall}"/>`,
      label: "Alvenaria ext.",
    },
    {
      swatch: `<line x1="0" y1="6" x2="18" y2="6" stroke="${p.brise}" stroke-width="4" stroke-dasharray="4 2"/>`,
      label: "Cobogó / Brise",
    },
    {
      swatch: `<line x1="0" y1="6" x2="18" y2="6" stroke="${p.glass}" stroke-width="3.2"/>`,
      label: "Esquadria vidro",
    },
    {
      swatch: `<circle cx="4" cy="6" r="3" fill="${p.accentTeal}"/><line x1="7" y1="6" x2="17" y2="6" stroke="${p.accentTeal}" stroke-width="2"/>`,
      label: "Escada SOBE/DESCE",
    },
    {
      swatch: `<rect x="0" y="0" width="18" height="12" rx="2" fill="url(#pat-pisograma)" stroke="${p.dimLine}" stroke-width="0.7"/>`,
      label: "Pisograma dren.",
    },
    {
      swatch: `<rect x="0" y="0" width="18" height="12" rx="2" fill="url(#pat-deck)" stroke="${p.deckLine}" stroke-width="0.7"/>`,
      label: "Deck cumaru",
    },
    {
      swatch: `<rect x="0" y="0" width="18" height="12" rx="2" fill="url(#pat-pool)" stroke="${p.poolHighlight}" stroke-width="0.9"/>`,
      label: "Piscina / Ducha",
    },
    {
      swatch: `<line x1="0" y1="6" x2="17" y2="6" stroke="${p.wind}" stroke-width="2" stroke-dasharray="4 3"/>`,
      label: "Brisa Sul 180°",
    },
  ];
  const colW = lotW / 4;
  return `
  <g class="layer-legend" transform="translate(0 ${fmt(y0)})" pointer-events="none">
    <rect x="0" y="0" width="${fmt(lotW)}" height="54" rx="6" fill="${p.lotBase}" stroke="${p.dimLine}" stroke-width="0.8" opacity="0.9"/>
    ${items
      .map((it, idx) => {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const ix = col * colW + 12;
        const iy = row * 21 + 10;
        return `<g transform="translate(${fmt(ix)} ${fmt(iy)})">
          ${it.swatch}
          <text x="24" y="9" fill="${p.textPrimary}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="8.6" font-weight="600">${escapeXml(it.label)}</text>
        </g>`;
      })
      .join("")}
  </g>`;
}

function renderRoofBuilding(
  b: BuildingDef,
  p: ReturnType<typeof getPalette>,
  view: "implantacao" | "cobertura",
  theme: "light" | "dark",
): string {
  const x = mx(b.x);
  const y = my(b.y);
  const w = mx(b.w);
  const h = my(b.h);
  const ridgeX = x + w / 2;

  // Solar panel array on cobertura view
  const solar =
    view === "cobertura" && b.hasSolarPanels
      ? (() => {
          const cols = Math.min(4, b.solarPanelCount);
          const pw = 36;
          const ph = 54;
          const gap = 8;
          const totalW = cols * pw + (cols - 1) * gap;
          const sx0 = x + (w - totalW) / 2;
          const sy0 = y + 28;
          return Array.from({ length: b.solarPanelCount }, (_, i) => {
            const c = i % cols;
            const r = Math.floor(i / cols);
            return `<rect x="${fmt(sx0 + c * (pw + gap))}" y="${fmt(sy0 + r * (ph + gap))}" width="${pw}" height="${ph}" rx="2" fill="url(#pat-solar)" stroke="#92C5F7" stroke-width="1.2"/>`;
          }).join("");
        })()
      : "";

  // Covered elevated water tank enclosure on cobertura view
  const waterTank =
    view === "cobertura" && b.waterTankLiters > 0
      ? (() => {
          const isKitnet = b.id.startsWith("kitnet");
          const tw = b.waterTankLiters >= 3000 ? 132 : 116;
          const th = isKitnet ? 62 : 70;
          const tx = x + (w - tw) / 2;
          const ty =
            b.id === "principal" ? y + 206 : isKitnet ? y + 104 : y + 132;
          const litLabel = `${b.waterTankLiters.toLocaleString("pt-BR")} L`;
          const r = isKitnet ? 16 : 19;
          return `<g class="roof-water-tank">
            <!-- Protective covered masonry shelter / platibanda -->
            <rect x="${fmt(tx)}" y="${fmt(ty)}" width="${tw}" height="${th}" rx="5" fill="${theme === "dark" ? "#263236" : "#E5ECEB"}" stroke="${p.wall}" stroke-width="1.6"/>
            <rect x="${fmt(tx + 4)}" y="${fmt(ty + 4)}" width="${tw - 8}" height="${th - 8}" rx="3" fill="none" stroke="${p.glass}" stroke-width="0.9" stroke-dasharray="4 3" opacity="0.72"/>
            <!-- Tank silhouette underneath cover -->
            <circle cx="${fmt(tx + r + 11)}" cy="${fmt(ty + th / 2)}" r="${r}" fill="rgba(43,121,168,0.22)" stroke="${p.glass}" stroke-width="1.5" stroke-dasharray="3 2"/>
            <circle cx="${fmt(tx + r + 11)}" cy="${fmt(ty + th / 2)}" r="${fmt(r * 0.42)}" fill="${p.glass}" opacity="0.4"/>
            <text x="${fmt(tx + r * 2 + 20)}" y="${fmt(ty + th / 2 - 8)}" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="6.4" font-weight="700">CX. D&apos;ÁGUA</text>
            <text x="${fmt(tx + r * 2 + 20)}" y="${fmt(ty + th / 2 + 2)}" fill="${p.glass}" font-family="'JetBrains Mono', monospace" font-size="6.2" font-weight="600">COBERTA</text>
            <text x="${fmt(tx + r * 2 + 20)}" y="${fmt(ty + th / 2 + 14)}" fill="${p.textPrimary}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="800">${escapeXml(litLabel)}</text>
          </g>`;
        })()
      : "";

  return `
  <g class="roof-building" data-building-id="${b.id}" filter="url(#filt-shadow)">
    <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${b.id.startsWith("kitnet") ? p.roofAlt : "url(#pat-roof-lines)"}" stroke="${p.wall}" stroke-width="2.6"/>
    <!-- Architectural ridge & slope triangles -->
    <line x1="${fmt(ridgeX)}" y1="${fmt(y + 18)}" x2="${fmt(ridgeX)}" y2="${fmt(y + h - 18)}" stroke="${p.roofRidge}" stroke-width="2"/>
    <line x1="${fmt(x)}" y1="${fmt(y)}" x2="${fmt(ridgeX)}" y2="${fmt(y + 18)}" stroke="${p.roofRidge}" stroke-width="1.1"/>
    <line x1="${fmt(x + w)}" y1="${fmt(y)}" x2="${fmt(ridgeX)}" y2="${fmt(y + 18)}" stroke="${p.roofRidge}" stroke-width="1.1"/>
    <line x1="${fmt(x)}" y1="${fmt(y + h)}" x2="${fmt(ridgeX)}" y2="${fmt(y + h - 18)}" stroke="${p.roofRidge}" stroke-width="1.1"/>
    <line x1="${fmt(x + w)}" y1="${fmt(y + h)}" x2="${fmt(ridgeX)}" y2="${fmt(y + h - 18)}" stroke="${p.roofRidge}" stroke-width="1.1"/>
    <!-- Accent edge stripe -->
    <rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="7" fill="${b.accent}" opacity="0.82"/>
    ${solar}
    ${waterTank}
    <!-- Label plaque -->
    <g transform="translate(${fmt(x + w / 2)} ${fmt(view === "cobertura" ? y + h - 42 : y + h / 2)})">
      <rect x="-106" y="-23" width="212" height="46" rx="6" fill="${p.paper}" stroke="${b.accent}" stroke-width="1.6" opacity="0.95"/>
      <text x="0" y="-4" text-anchor="middle" fill="${p.textPrimary}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="11.5" font-weight="800">${escapeXml(b.shortName.toUpperCase())}</text>
      <text x="0" y="13" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="8.6">
        ${b.floors} pav. · ${formatArea(rectArea(b))}/pav.${b.parkingSpots ? ` · ${b.parkingSpots} vaga${b.parkingSpots > 1 ? "s" : ""}` : ""}
      </text>
    </g>
    ${view === "cobertura" ? `<g transform="translate(${fmt(x + w / 2)} ${fmt(y + 18)})"><rect x="-124" y="-9" width="248" height="16" rx="3" fill="${p.paper}" opacity="0.88"/><text x="0" y="2" text-anchor="middle" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="7.8" font-weight="600">${b.solarPanelCount} placas FV · ${escapeXml(b.roofLabel)}</text></g>` : ""}
  </g>`;
}

export function renderMasterPlanSVG(
  plan: MasterPlan,
  options: RenderOptions,
): string {
  const {
    view,
    layers,
    selectedRoomId = null,
    selectedZoneId = null,
    theme = "light",
  } = options;
  const p = getPalette(theme);
  const vb = getFullViewBox(plan);
  const lotW = mx(plan.meta.lotWidth);
  const lotH = my(plan.meta.lotDepth);

  const isInteriorView = view === "terreo" || view === "superior";
  const activeFloor: "terreo" | "superior" =
    view === "superior" ? "superior" : "terreo";

  const activeRooms = plan.rooms.filter((r) => r.floor === activeFloor);
  const activeWalls = plan.walls[activeFloor];
  const activeDoors = plan.doors[activeFloor];
  const activeWindows = plan.windows[activeFloor];
  const activeFurniture = plan.furniture.filter((f) => f.floor === activeFloor);

  // Exterior ground furniture on masterplan/cobertura (cars, loungers, hammock, bikes, surfboards)
  const exteriorOnlyFurniture = plan.furniture.filter(
    (f) =>
      f.floor === "terreo" &&
      [
        "car",
        "lounger",
        "hammock",
        "dining-bistro",
        "dining-4",
        "bbq",
        "surf-rack",
        "bike-rack",
        "trash-bin",
        "outdoor-shower",
        "tank-sink",
        "bench",
        "stairs-u",
      ].includes(f.kind) &&
      f.x + f.w > 0 &&
      (f.y < 5 || f.y > 14.5 || f.x > 6.55),
  );

  // Upper floor shared landing bridge between Kitnet 02 and Kitnet 04
  const sharedBridge =
    view === "superior"
      ? `<g class="upper-bridge">
          <rect x="${fmt(mx(6.6))}" y="${fmt(my(18.6))}" width="${fmt(mx(2.0))}" height="${fmt(my(0.8))}" fill="${p.deck}" stroke="${p.wall}" stroke-width="1.4" opacity="0.9"/>
          <text x="${fmt(mx(7.6))}" y="${fmt(my(18.92))}" text-anchor="middle" fill="${p.textPrimary}" font-family="'JetBrains Mono', monospace" font-size="7.5" font-weight="700">PASSARELA</text>
        </g>`
      : "";

  const cisternSvg =
    view === "cobertura"
      ? `<g>
          <rect x="${fmt(mx(plan.cistern.x))}" y="${fmt(my(plan.cistern.y))}" width="${fmt(mx(plan.cistern.w))}" height="${fmt(my(plan.cistern.h))}" rx="6" fill="rgba(43,121,168,0.18)" stroke="${p.glass}" stroke-width="1.8" stroke-dasharray="6 4"/>
          <text x="${fmt(mx(plan.cistern.x + plan.cistern.w / 2))}" y="${fmt(my(plan.cistern.y + plan.cistern.h / 2) - 4)}" text-anchor="middle" fill="${p.glass}" font-family="'JetBrains Mono', monospace" font-size="8" font-weight="700">CISTERNA</text>
          <text x="${fmt(mx(plan.cistern.x + plan.cistern.w / 2))}" y="${fmt(my(plan.cistern.y + plan.cistern.h / 2) + 8)}" text-anchor="middle" fill="${p.glass}" font-family="'JetBrains Mono', monospace" font-size="7.8">5.000 L</text>
        </g>`
      : "";

  // Building outer shadow under floor plan
  const buildingShadows = isInteriorView
    ? plan.buildings
        .map(
          (b) =>
            `<rect x="${fmt(mx(b.x))}" y="${fmt(my(b.y))}" width="${fmt(mx(b.w))}" height="${fmt(my(b.h))}" fill="${p.paper}" filter="url(#filt-shadow)"/>`,
        )
        .join("")
    : "";

  // Subtle building unit tags on exterior edge for terreo/superior
  const unitBadges = isInteriorView
    ? plan.buildings
        .map((b) => {
          const badgeY = my(b.y) - 10;
          const label =
            b.id === "kitnetA"
              ? view === "superior"
                ? "BLOCO A · KITNET 02 (SUP.)"
                : "BLOCO A · KITNET 01 (TÉR.)"
              : b.id === "kitnetB"
                ? view === "superior"
                  ? "BLOCO B · KITNET 04 (SUP.)"
                  : "BLOCO B · KITNET 03 (TÉR.)"
                : `${b.shortName.toUpperCase()} · ${view === "superior" ? "2º PAV." : "TÉRREO"}`;
          return `<g pointer-events="none">
            <rect x="${fmt(mx(b.x))}" y="${fmt(badgeY - 12)}" width="${fmt(Math.max(label.length * 5.8 + 14, 110))}" height="15" rx="3" fill="${b.accent}"/>
            <text x="${fmt(mx(b.x) + 7)}" y="${fmt(badgeY - 1.5)}" fill="#FFFFFF" font-family="'JetBrains Mono', monospace" font-size="8.2" font-weight="700" letter-spacing="0.4">${escapeXml(label)}</text>
          </g>`;
        })
        .join("")
    : "";

  const dimsToRender = [
    ...plan.dimensions.exterior,
    ...(view === "terreo" ? plan.dimensions.terreo : []),
    ...(view === "superior" ? plan.dimensions.superior : []),
  ];

  const headerAttr = options.standalone
    ? `xmlns="http://www.w3.org/2000/svg" width="${vb.w}" height="${vb.h}" style="background:${p.paper}"`
    : `xmlns="http://www.w3.org/2000/svg"`;

  return `<svg ${headerAttr} viewBox="${fmt(vb.x)} ${fmt(vb.y)} ${fmt(vb.w)} ${fmt(vb.h)}" class="plan-svg" role="img" aria-label="Planta arquitetônica Planta Saquarema — terreno 15 por 25 metros">
  ${renderDefs(p, theme)}

  <!-- Architectural paper background -->
  <rect x="${fmt(vb.x)}" y="${fmt(vb.y)}" width="${fmt(vb.w)}" height="${fmt(vb.h)}" fill="${p.paper}"/>

  <!-- Street & sidewalk (TOP of plan) -->
  ${renderStreet(plan, p)}

  <!-- Lot perimeter base -->
  <rect x="0" y="0" width="${fmt(lotW)}" height="${fmt(lotH)}" fill="${p.lotBase}" stroke="${p.wall}" stroke-width="3.2"/>

  <!-- Exterior zones & landscaping base -->
  ${renderExteriorZones(plan.exteriorZones, p, selectedZoneId, view === "superior")}

  <!-- Engineering 1m × 1m grid -->
  ${layers.grid ? `<rect x="0" y="0" width="${fmt(lotW)}" height="${fmt(lotH)}" fill="url(#pat-grid)" pointer-events="none"/>` : ""}

  <!-- Stepping stones -->
  ${layers.landscaping ? renderSteppingStones(plan, p) : ""}

  <!-- Exterior furniture visible on masterplan/cobertura -->
  ${
    !isInteriorView && layers.furniture
      ? `<g class="layer-furniture" pointer-events="none">${exteriorOnlyFurniture
          .filter(
            (f) =>
              f.x < 6.5 ||
              f.x > 8.6 ||
              f.y < 19 ||
              f.kind === "stairs-u" ||
              f.kind === "bench",
          )
          .map((f) => renderFurniture(f, p, theme))
          .join("")}</g>`
      : ""
  }

  <!-- Interior Floor Plan (Térreo / 2º Pavimento) -->
  ${
    isInteriorView
      ? `
      ${buildingShadows}
      ${sharedBridge}
      ${renderRooms(activeRooms, p, theme, selectedRoomId, layers.zones)}
      ${layers.furniture ? `<g class="layer-furniture" pointer-events="none">${activeFurniture.map((f) => renderFurniture(f, p, theme)).join("")}</g>` : ""}
      ${renderWalls(activeWalls, p)}
      ${activeDoors.map((d) => renderDoor(d, p)).join("")}
      ${activeWindows.map((win) => renderWindow(win, p)).join("")}
      ${layers.labels ? renderRoomLabels(activeRooms, p) : ""}
      `
      : `
      ${plan.buildings.map((b) => renderRoofBuilding(b, p, view, theme)).join("")}
      ${cisternSvg}
      `
  }

  <!-- Tropical Landscaping Canopy -->
  ${
    layers.landscaping
      ? `<g class="layer-landscaping" pointer-events="none" opacity="${view === "superior" ? 0.52 : 0.96}">
          ${plan.trees.map((t) => renderTree(t, theme)).join("")}
        </g>`
      : ""
  }

  <!-- Unit badges rendered cleanly above landscaping -->
  ${isInteriorView ? unitBadges : ""}

  <!-- Dimension lines (Cotas) -->
  ${layers.dimensions ? renderDimensions(dimsToRender, p) : ""}

  <!-- Bioclimatic Wind & Sun Overlay -->
  ${layers.bioclimatic || view === "cobertura" ? renderBioclimatic(plan, p) : ""}

  <!-- Compass Rose -->
  ${renderCompass(plan, p)}

  <!-- Bottom technical sheet caption & legend inside SVG (nice for exports & print) -->
  <g transform="translate(0 ${fmt(lotH + 74)})" pointer-events="none">
    <text x="0" y="0" fill="${p.textPrimary}" font-family="'Fraunces', Georgia, serif" font-size="14" font-weight="600">Planta Saquarema · ${escapeXml(view === "implantacao" ? "Implantação Geral" : view === "terreo" ? "Pavimento Térreo" : view === "superior" ? "2º Pavimento" : "Cobertura & Bioclimatismo")}</text>
    <text x="${fmt(lotW)}" y="0" text-anchor="end" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="9" font-weight="600">TOPO: SUL 180° (PRAIA) · ESCALA 1:100</text>
    <text x="0" y="16" fill="${p.textMuted}" font-family="'JetBrains Mono', monospace" font-size="8.6">TERRENO 15,00 × 25,00 m (375,00 m²) · CASA PRINCIPAL + CASA SECUNDÁRIA + 4 KITNETS · MIT · BanguDevClub</text>
  </g>
  ${renderSvgLegend(plan, p)}
</svg>`;
}
