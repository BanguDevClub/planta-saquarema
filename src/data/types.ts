export type FloorView = "implantacao" | "terreo" | "superior" | "cobertura";

export type BuildingId = "principal" | "secundaria" | "kitnetA" | "kitnetB";

export type UnitFocus = BuildingId | "all" | "paisagismo";

export type RoomCategory =
  | "social"
  | "cozinha"
  | "intimo"
  | "banho"
  | "servico"
  | "circulacao"
  | "externo"
  | "garagem";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BuildingDef extends Rect {
  id: BuildingId;
  name: string;
  shortName: string;
  floors: number;
  parkingSpots: number;
  description: string;
  accent: string;
  roofLabel: string;
  hasSolarPanels: boolean;
  solarPanelCount: number;
  waterTankLiters: number;
}

export interface RoomDef extends Rect {
  id: string;
  buildingId: BuildingId;
  floor: "terreo" | "superior";
  name: string;
  shortLabel?: string;
  category: RoomCategory;
  unitLabel: string;
  description: string;
  ventilation: string;
  highlights: string[];
  furnitureList: string[];
  hideAreaLabel?: boolean;
}

export interface WallSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  thickness: number;
  kind?: "external" | "internal" | "low" | "cobogo" | "brise";
}

export interface DoorOpening {
  x: number;
  y: number;
  width: number;
  orientation: "h" | "v";
  swing: "nw" | "ne" | "sw" | "se" | "sliding" | "pocket";
  kind?: "hinged" | "sliding" | "double" | "pivot";
}

export interface WindowOpening {
  x: number;
  y: number;
  length: number;
  orientation: "h" | "v";
  kind?: "standard" | "sliding-glass" | "high" | "brise";
}

export type FurnitureKind =
  | "sofa-l"
  | "sofa-3"
  | "sofa-2"
  | "armchair"
  | "coffee-table"
  | "coffee-round"
  | "rug"
  | "tv-panel"
  | "dining-6"
  | "dining-4"
  | "dining-bistro"
  | "counter-kitchen"
  | "island"
  | "bar-stool"
  | "fridge"
  | "stove"
  | "sink-kitchen"
  | "bed-king"
  | "bed-queen"
  | "bed-double"
  | "bed-single"
  | "nightstand"
  | "wardrobe"
  | "desk"
  | "chair-office"
  | "bookshelf"
  | "toilet"
  | "vanity"
  | "shower"
  | "outdoor-shower"
  | "washer"
  | "tank-sink"
  | "bbq"
  | "lounger"
  | "hammock"
  | "car"
  | "surf-rack"
  | "bike-rack"
  | "trash-bin"
  | "bench"
  | "planter-box"
  | "stairs-u"
  | "stairs-straight"
  | "water-tank";

export interface FurnitureItem extends Rect {
  kind: FurnitureKind;
  floor: "terreo" | "superior";
  rotation?: 0 | 90 | 180 | 270;
  label?: string;
  flip?: boolean;
}

export interface ExteriorZone extends Rect {
  id: string;
  name: string;
  kind:
    | "lawn"
    | "deck"
    | "pool"
    | "pisograma"
    | "pathway"
    | "gravel"
    | "pergola"
    | "water-mirror"
    | "garden-bed"
    | "side-drain";
  permeableRatio: number; // 0..1
  description: string;
  buildingId?: BuildingId;
}

export interface TreeItem {
  x: number;
  y: number;
  radius: number;
  kind:
    | "palm"
    | "coconut"
    | "jabuticaba"
    | "frangipani"
    | "shrub"
    | "heliconia"
    | "agave";
  name: string;
}

export interface SteppingStone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DimensionLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  offset: number;
  label: string;
  tier?: "lot" | "zone" | "detail";
}

export interface LayerState {
  furniture: boolean;
  dimensions: boolean;
  landscaping: boolean;
  labels: boolean;
  bioclimatic: boolean;
  grid: boolean;
  zones: boolean;
}

export interface TechniqueItem {
  id: string;
  category: "arquitetura" | "bioclimatismo" | "paisagismo" | "sustentabilidade";
  title: string;
  subtitle: string;
  description: string;
  application: string;
  tag: string;
}

export interface MasterPlan {
  meta: {
    title: string;
    subtitle: string;
    location: string;
    streetName: string;
    repoUrl: string;
    lotWidth: number;
    lotDepth: number;
    frontSetback: number;
    floorHeight: number;
    prevailingWind: string;
  };
  buildings: BuildingDef[];
  rooms: RoomDef[];
  walls: {
    terreo: WallSegment[];
    superior: WallSegment[];
  };
  doors: {
    terreo: DoorOpening[];
    superior: DoorOpening[];
  };
  windows: {
    terreo: WindowOpening[];
    superior: WindowOpening[];
  };
  furniture: FurnitureItem[];
  exteriorZones: ExteriorZone[];
  trees: TreeItem[];
  steppingStones: SteppingStone[];
  dimensions: {
    exterior: DimensionLine[];
    terreo: DimensionLine[];
    superior: DimensionLine[];
  };
  sharedStair: {
    x: number;
    y: number;
    w: number;
    h: number;
    risers: number;
    riserHeight: number;
    treadDepth: number;
    flightWidth: number;
  };
  cistern: Rect & { capacityLiters: number };
}
