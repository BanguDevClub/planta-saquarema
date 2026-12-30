import type {
  BuildingDef,
  BuildingId,
  MasterPlan,
  RoomCategory,
  RoomDef,
  WindowOpening,
} from "../data/types.ts";
import { rectArea } from "./geometry.ts";

export type ClimateScenario = "verao" | "anual" | "inverno";

export interface MonthlyClimatePoint {
  month: string;
  monthIndex: number; // 0..11
  hsp: number; // kWh/m²/dia (plano inclinado Norte em Saquarema, RJ)
  tempMaxC: number;
  tempMinC: number;
  demandFactor: number; // multiplicador de carga térmica/AC
  waterFactor: number; // multiplicador de uso de água
  days: number;
}

/**
 * Dados de referência climatológica e solarimétrica para Saquarema, RJ:
 * - Irradiação solar média anual ~5,05 kWh/m²/dia (5,76 verão / 4,26 inverno),
 *   baseado no Atlas Brasileiro de Energia Solar (INPE/LABREN) / CRESESB.
 * - Temperaturas médias típicas do litoral da Região dos Lagos (clima tropical Aw).
 */
export const SAQUAREMA_CLIMATE_MONTHLY: MonthlyClimatePoint[] = [
  {
    month: "Jan",
    monthIndex: 0,
    hsp: 5.82,
    tempMaxC: 31.8,
    tempMinC: 23.4,
    demandFactor: 1.24,
    waterFactor: 1.18,
    days: 31,
  },
  {
    month: "Fev",
    monthIndex: 1,
    hsp: 5.95,
    tempMaxC: 32.6,
    tempMinC: 24.0,
    demandFactor: 1.3,
    waterFactor: 1.22,
    days: 28,
  },
  {
    month: "Mar",
    monthIndex: 2,
    hsp: 5.38,
    tempMaxC: 31.2,
    tempMinC: 23.2,
    demandFactor: 1.18,
    waterFactor: 1.12,
    days: 31,
  },
  {
    month: "Abr",
    monthIndex: 3,
    hsp: 4.86,
    tempMaxC: 29.4,
    tempMinC: 21.4,
    demandFactor: 1.0,
    waterFactor: 1.0,
    days: 30,
  },
  {
    month: "Mai",
    monthIndex: 4,
    hsp: 4.35,
    tempMaxC: 27.2,
    tempMinC: 19.3,
    demandFactor: 0.8,
    waterFactor: 0.92,
    days: 31,
  },
  {
    month: "Jun",
    monthIndex: 5,
    hsp: 4.18,
    tempMaxC: 26.0,
    tempMinC: 17.9,
    demandFactor: 0.66,
    waterFactor: 0.86,
    days: 30,
  },
  {
    month: "Jul",
    monthIndex: 6,
    hsp: 4.26,
    tempMaxC: 25.8,
    tempMinC: 17.4,
    demandFactor: 0.62,
    waterFactor: 0.84,
    days: 31,
  },
  {
    month: "Ago",
    monthIndex: 7,
    hsp: 4.78,
    tempMaxC: 26.6,
    tempMinC: 18.0,
    demandFactor: 0.72,
    waterFactor: 0.88,
    days: 31,
  },
  {
    month: "Set",
    monthIndex: 8,
    hsp: 4.82,
    tempMaxC: 27.6,
    tempMinC: 19.1,
    demandFactor: 0.84,
    waterFactor: 0.95,
    days: 30,
  },
  {
    month: "Out",
    monthIndex: 9,
    hsp: 5.06,
    tempMaxC: 28.4,
    tempMinC: 20.2,
    demandFactor: 0.98,
    waterFactor: 1.02,
    days: 31,
  },
  {
    month: "Nov",
    monthIndex: 10,
    hsp: 5.36,
    tempMaxC: 29.2,
    tempMinC: 21.3,
    demandFactor: 1.08,
    waterFactor: 1.06,
    days: 30,
  },
  {
    month: "Dez",
    monthIndex: 11,
    hsp: 5.78,
    tempMaxC: 30.8,
    tempMinC: 22.6,
    demandFactor: 1.2,
    waterFactor: 1.15,
    days: 31,
  },
];

export const ENGINEERING_CONSTANTS = {
  panelPowerKw: 0.55, // módulo monocristalino 550 Wp
  performanceRatio: 0.79, // inversor, temperatura litorânea, sujeira/maresia, cabos
  enelTariffBrl: 1.06, // tarifa residencial ref. Enel RJ 2026 (R$/kWh base)
  waterRefRateBrlPerM3: 6.45, // média progressiva + esgoto ref. conceitual Saquarema
  inverterCopFactor: 18.8, // BTU/h por Watt elétrico efetivo (Inverter IDRS ~5,5)
  rainwaterOffsetShare: 0.14, // economia média estimada via cisterna de 5.000 L (rega/limpeza)
};

export const SCENARIO_META: Record<
  ClimateScenario,
  {
    label: string;
    shortLabel: string;
    hsp: number;
    outdoorTempC: number;
    ventFactor: number;
    solarFactor: number;
    acHoursBedroom: number;
    acHoursSocial: number;
    waterMultiplier: number;
    occupancyMultiplier: number;
  }
> = {
  verao: {
    label: "Verão (Pico Praia)",
    shortLabel: "Verão",
    hsp: 5.76,
    outdoorTempC: 32.0,
    ventFactor: 1.32,
    solarFactor: 1.15,
    acHoursBedroom: 7.0,
    acHoursSocial: 4.0,
    waterMultiplier: 1.18,
    occupancyMultiplier: 1.2,
  },
  anual: {
    label: "Média Anual",
    shortLabel: "Anual",
    hsp: 5.05,
    outdoorTempC: 28.5,
    ventFactor: 1.0,
    solarFactor: 1.0,
    acHoursBedroom: 4.0,
    acHoursSocial: 2.0,
    waterMultiplier: 1.0,
    occupancyMultiplier: 1.0,
  },
  inverno: {
    label: "Inverno (Brisa Fresca)",
    shortLabel: "Inverno",
    hsp: 4.26,
    outdoorTempC: 24.5,
    ventFactor: 0.62,
    solarFactor: 0.86,
    acHoursBedroom: 1.2,
    acHoursSocial: 0.5,
    waterMultiplier: 0.86,
    occupancyMultiplier: 0.9,
  },
};

export interface ThermalBreakdown {
  solarWindowsBtu: number;
  wallsRoofBtu: number;
  ventilationBtu: number;
  internalLoadBtu: number;
  breezeCreditBtu: number; // redução passiva pela frente praia / brisa / brise
  totalBtu: number;
}

export interface RoomAnalytics {
  room: RoomDef;
  areaM2: number;
  windowCount: number;
  windowAreaM2: number;
  orientations: Array<"S" | "N" | "L" | "O">;
  hasBrise: boolean;
  isTopFloor: boolean;
  thermal: ThermalBreakdown;
  btuPerM2: number;
  recommendedAcBtu: number | null; // null para BWC, serviço, circulação
  estAcKwhMonth: number;
}

export interface BuildingAnalytics {
  building: BuildingDef;
  footprintM2: number;
  builtAreaM2: number;
  netAreaM2: number;
  roomCount: number;
  windowAreaM2: number;
  occupants: number;
  thermal: ThermalBreakdown;
  btuPerM2: number;
  solarKwP: number;
  solarGenKwhMonth: number;
  solarGenKwhYear: number;
  energyUseKwhMonth: number;
  energyBreakdown: {
    acKwh: number;
    refrigerationKwh: number;
    showerKwh: number;
    appliancesLedKwh: number;
    poolKwh: number;
  };
  energyBalanceKwhMonth: number; // geração - consumo
  energySelfSufficiencyPct: number;
  estEnergyBillBrl: number;
  solarSavingsBrl: number;
  waterReserveLiters: number;
  waterUseLitersDay: number;
  waterUseM3Month: number;
  waterAutonomyDays: number;
  estWaterBillBrl: number;
}

export interface MonthlySeriesPoint {
  month: string;
  tempMaxC: number;
  solarGenKwh: number;
  energyUseKwh: number;
  waterUseM3: number;
  peakBtu: number;
}

export interface PlanAnalytics {
  scenario: ClimateScenario;
  rooms: RoomAnalytics[];
  buildings: BuildingAnalytics[];
  monthlySeries: MonthlySeriesPoint[];
  totals: {
    lotAreaM2: number;
    totalBuiltM2: number;
    totalNetM2: number;
    totalRooms: number;
    totalWindows: number;
    totalWindowAreaM2: number;
    totalOccupants: number;
    totalBtu: number;
    avgBtuPerM2: number;
    solarPanels: number;
    solarKwP: number;
    solarGenKwhMonth: number;
    solarGenKwhYear: number;
    energyUseKwhMonth: number;
    energyBalanceKwhMonth: number;
    energySelfSufficiencyPct: number;
    solarSavingsBrl: number;
    waterReserveLiters: number;
    cisternLiters: number;
    waterUseLitersDay: number;
    waterUseM3Month: number;
    waterAutonomyDays: number;
    rainwaterSavedM3Month: number;
    thermalBreakdown: ThermalBreakdown;
  };
}

const COMMERCIAL_AC_SIZES = [7500, 9000, 12000, 18000, 24000, 30000, 36000];

const snapAcBtu = (rawBtu: number): number => {
  for (const size of COMMERCIAL_AC_SIZES) {
    if (rawBtu <= size * 1.06) return size;
  }
  return Math.ceil(rawBtu / 6000) * 6000;
};

const windowHeightMeters = (kind: WindowOpening["kind"]): number => {
  switch (kind) {
    case "sliding-glass":
      return 2.1;
    case "brise":
      return 1.6;
    case "high":
      return 0.55;
    default:
      return 1.25;
  }
};

// Orientação real: TOPO = Sul 180° (praia), FUNDO = Norte 0°, ESQUERDA = Leste 90°, DIREITA = Oeste 270°
const getRoomOrientations = (
  room: RoomDef,
  b: BuildingDef,
): Array<"S" | "N" | "L" | "O"> => {
  const out: Array<"S" | "N" | "L" | "O"> = [];
  const tol = 0.22;
  if (Math.abs(room.y - b.y) <= tol) out.push("S");
  if (Math.abs(room.y + room.h - (b.y + b.h)) <= tol) out.push("N");
  if (Math.abs(room.x - b.x) <= tol) out.push("L");
  if (Math.abs(room.x + room.w - (b.x + b.w)) <= tol) out.push("O");
  return out;
};

const windowMatchesRoom = (
  win: WindowOpening,
  room: RoomDef,
  b: BuildingDef,
): {
  match: boolean;
  orientation: "S" | "N" | "L" | "O";
  overlapLen: number;
} => {
  const tol = 0.25;
  if (win.orientation === "h") {
    const onSouth =
      Math.abs(win.y - b.y) <= tol && Math.abs(room.y - b.y) <= tol;
    const onNorth =
      Math.abs(win.y - (b.y + b.h)) <= tol &&
      Math.abs(room.y + room.h - (b.y + b.h)) <= tol;
    if (!onSouth && !onNorth) {
      return { match: false, orientation: "S", overlapLen: 0 };
    }
    const start = Math.max(win.x, room.x);
    const end = Math.min(win.x + win.length, room.x + room.w);
    const overlapLen = Math.max(0, end - start);
    return {
      match: overlapLen > 0.15,
      orientation: onSouth ? "S" : "N",
      overlapLen,
    };
  }

  const onEast = Math.abs(win.x - b.x) <= tol && Math.abs(room.x - b.x) <= tol;
  const onWest =
    Math.abs(win.x - (b.x + b.w)) <= tol &&
    Math.abs(room.x + room.w - (b.x + b.w)) <= tol;
  if (!onEast && !onWest) {
    return { match: false, orientation: "L", overlapLen: 0 };
  }
  const start = Math.max(win.y, room.y);
  const end = Math.min(win.y + win.length, room.y + room.h);
  const overlapLen = Math.max(0, end - start);
  return {
    match: overlapLen > 0.15,
    orientation: onEast ? "L" : "O",
    overlapLen,
  };
};

const SOLAR_WINDOW_BTU_M2: Record<"S" | "N" | "L" | "O", number> = {
  S: 170, // sombreado / frente praia
  L: 340, // sol suave da manhã
  N: 490, // insolação direta no Hemisfério Sul
  O: 640, // sol crítico da tarde
};

const WALL_BTU_M2: Record<"S" | "N" | "L" | "O", number> = {
  S: 26,
  L: 36,
  N: 48,
  O: 60,
};

const BASE_OCCUPANTS_BY_BUILDING: Record<BuildingId, number> = {
  principal: 4.5,
  secundaria: 3.5,
  kitnetA: 3.0, // ~1,5 pessoa por kitnet (01 & 02)
  kitnetB: 3.0, // ~1,5 pessoa por kitnet (03 & 04)
};

const WATER_PER_CAPITA_L: Record<BuildingId, number> = {
  principal: 165, // NBR 5626 + jardim/piscina/gourmet
  secundaria: 155, // NBR 5626 + ducha externa/tanque
  kitnetA: 130, // kitnet otimizada
  kitnetB: 130,
};

const roomPeopleAndEquipment = (
  room: RoomDef,
): { people: number; equipBtu: number } => {
  const id = room.id;
  if (room.category === "banho") return { people: 0, equipBtu: 90 };
  if (room.category === "circulacao") return { people: 0, equipBtu: 60 };
  if (room.category === "servico") return { people: 0, equipBtu: 480 };
  if (room.category === "cozinha") {
    return {
      people: 1,
      equipBtu: room.buildingId === "principal" ? 2100 : 1550,
    };
  }
  if (room.category === "social") {
    if (id.includes("estar")) {
      return {
        people: room.buildingId.startsWith("kitnet") ? 2 : 3,
        equipBtu: room.buildingId.startsWith("kitnet") ? 550 : 750,
      };
    }
    return { people: 2, equipBtu: 240 };
  }
  // íntimo
  if (id.includes("escritorio")) return { people: 1, equipBtu: 720 };
  if (id.includes("closet")) return { people: 0, equipBtu: 100 };
  if (id.includes("quarto3")) return { people: 1, equipBtu: 520 };
  if (id.includes("suite") || id.includes("dorm"))
    return { people: 2, equipBtu: 320 };
  return { people: 1.5, equipBtu: 260 };
};

const isConditionableCategory = (cat: RoomCategory, id: string): boolean => {
  if (id.includes("closet")) return false;
  return cat === "social" || cat === "intimo";
};

const sumThermal = (items: ThermalBreakdown[]): ThermalBreakdown =>
  items.reduce<ThermalBreakdown>(
    (acc, t) => ({
      solarWindowsBtu: acc.solarWindowsBtu + t.solarWindowsBtu,
      wallsRoofBtu: acc.wallsRoofBtu + t.wallsRoofBtu,
      ventilationBtu: acc.ventilationBtu + t.ventilationBtu,
      internalLoadBtu: acc.internalLoadBtu + t.internalLoadBtu,
      breezeCreditBtu: acc.breezeCreditBtu + t.breezeCreditBtu,
      totalBtu: acc.totalBtu + t.totalBtu,
    }),
    {
      solarWindowsBtu: 0,
      wallsRoofBtu: 0,
      ventilationBtu: 0,
      internalLoadBtu: 0,
      breezeCreditBtu: 0,
      totalBtu: 0,
    },
  );

export function computeRoomAnalytics(
  plan: MasterPlan,
  room: RoomDef,
  building: BuildingDef,
  scenario: ClimateScenario,
): RoomAnalytics {
  const sc = SCENARIO_META[scenario];
  const areaM2 = rectArea(room);
  const floorHeight = plan.meta.floorHeight;
  const isTopFloor = room.floor === "superior";
  const orientations = getRoomOrientations(room, building);

  // 1. Ganho solar real por janela
  const floorWindows = plan.windows[room.floor];
  let windowCount = 0;
  let windowAreaM2 = 0;
  let hasBrise = false;
  let solarWindowsBtu = 0;

  for (const win of floorWindows) {
    const match = windowMatchesRoom(win, room, building);
    if (!match.match) continue;
    windowCount += 1;
    const h = windowHeightMeters(win.kind);
    const winArea = match.overlapLen * h;
    windowAreaM2 += winArea;
    const shadingFactor =
      win.kind === "brise" ? 0.52 : win.kind === "sliding-glass" ? 0.88 : 0.78;
    if (win.kind === "brise") hasBrise = true;
    solarWindowsBtu +=
      winArea *
      SOLAR_WINDOW_BTU_M2[match.orientation] *
      shadingFactor *
      sc.solarFactor;
  }

  // 2. Paredes externas + cobertura/laje
  let wallsBtu = 0;
  for (const ori of orientations) {
    const segLen = ori === "S" || ori === "N" ? room.w : room.h;
    const wallArea = segLen * floorHeight;
    wallsBtu += wallArea * WALL_BTU_M2[ori] * sc.solarFactor;
  }
  // Telha termoacústica / platibanda ventilada no 2º pav. (~78 BTU/m²), laje interna no térreo (~18)
  const roofBtu = areaM2 * (isTopFloor ? 78 : 18) * sc.solarFactor;
  const wallsRoofBtu = wallsBtu + roofBtu;

  // 3. Ventilação / infiltração de ar externo (calor sensível + latente tropical úmido)
  const volumeM3 = areaM2 * floorHeight;
  const baseVentRate =
    room.category === "cozinha" ? 28 : room.category === "banho" ? 22 : 16;
  const ventilationBtu =
    volumeM3 * baseVentRate * sc.ventFactor + windowAreaM2 * 65 * sc.ventFactor;

  // 4. Ocupação + equipamentos + iluminação LED (~12 BTU/h/m²)
  const { people, equipBtu } = roomPeopleAndEquipment(room);
  const internalLoadBtu = people * 600 + equipBtu + areaM2 * 12;

  // 5. Crédito bioclimático (frente praia Sul 180°, brisa marítima & brises)
  const exposedToBeach = orientations.includes("S");
  const gross =
    solarWindowsBtu + wallsRoofBtu + ventilationBtu + internalLoadBtu;
  const breezeRate = (exposedToBeach ? 0.08 : 0.03) + (hasBrise ? 0.04 : 0);
  const breezeCreditBtu = Math.round(gross * breezeRate);

  const totalBtu = Math.max(400, Math.round(gross - breezeCreditBtu));
  const btuPerM2 = Math.round(totalBtu / areaM2);

  const conditionable = isConditionableCategory(room.category, room.id);
  const recommendedAcBtu = conditionable ? snapAcBtu(totalBtu) : null;

  // Consumo estimado de A/C do cômodo (Inverter Procel A)
  let estAcKwhMonth = 0;
  if (recommendedAcBtu !== null) {
    const hours =
      room.category === "intimo" ? sc.acHoursBedroom : sc.acHoursSocial;
    // Fator de carga parcial realista: ~0.58 da capacidade nominal (tecnologia Inverter)
    const avgKw =
      (totalBtu * 0.58) / (ENGINEERING_CONSTANTS.inverterCopFactor * 1000);
    estAcKwhMonth = avgKw * hours * 30.4;
  }

  return {
    room,
    areaM2,
    windowCount,
    windowAreaM2,
    orientations,
    hasBrise,
    isTopFloor,
    thermal: {
      solarWindowsBtu: Math.round(solarWindowsBtu),
      wallsRoofBtu: Math.round(wallsRoofBtu),
      ventilationBtu: Math.round(ventilationBtu),
      internalLoadBtu: Math.round(internalLoadBtu),
      breezeCreditBtu,
      totalBtu,
    },
    btuPerM2,
    recommendedAcBtu,
    estAcKwhMonth: Math.round(estAcKwhMonth * 10) / 10,
  };
}

export function computePlanAnalytics(
  plan: MasterPlan,
  scenario: ClimateScenario = "anual",
): PlanAnalytics {
  const sc = SCENARIO_META[scenario];
  const buildingMap = new Map(plan.buildings.map((b) => [b.id, b]));

  const rooms: RoomAnalytics[] = plan.rooms.map((room) => {
    const b = buildingMap.get(room.buildingId)!;
    return computeRoomAnalytics(plan, room, b, scenario);
  });

  const buildings: BuildingAnalytics[] = plan.buildings.map((b) => {
    const bRooms = rooms.filter((r) => r.room.buildingId === b.id);
    const footprintM2 = rectArea(b);
    const builtAreaM2 = footprintM2 * b.floors;
    const netAreaM2 = bRooms.reduce((s, r) => s + r.areaM2, 0);
    const windowAreaM2 = bRooms.reduce((s, r) => s + r.windowAreaM2, 0);
    const thermal = sumThermal(bRooms.map((r) => r.thermal));
    const btuPerM2 = Math.round(thermal.totalBtu / netAreaM2);

    const occupants =
      Math.round(
        BASE_OCCUPANTS_BY_BUILDING[b.id] * sc.occupancyMultiplier * 10,
      ) / 10;

    // Geração solar FV (Saquarema, RJ — CRESESB/INPE)
    const solarKwP =
      Math.round(b.solarPanelCount * ENGINEERING_CONSTANTS.panelPowerKw * 100) /
      100;
    const solarGenKwhMonth = Math.round(
      solarKwP * sc.hsp * 30.44 * ENGINEERING_CONSTANTS.performanceRatio,
    );
    const solarGenKwhYear = Math.round(
      solarKwP * 5.05 * 365 * ENGINEERING_CONSTANTS.performanceRatio,
    );

    // Consumo de energia elétrica (kWh/mês) baseado em BTUs + Procel/EPE
    const acKwh = Math.round(bRooms.reduce((s, r) => s + r.estAcKwhMonth, 0));
    const refrigerationKwh =
      b.id === "principal" ? 36 : b.id === "secundaria" ? 30 : 44; // 2 geladeiras nas kitnets
    // Chuveiro elétrico moderado no litoral (~6 kWh/mês/pessoa no verão, ~14 no inverno)
    const showerPerPerson =
      scenario === "verao" ? 7 : scenario === "inverno" ? 15 : 10.5;
    const showerKwh = Math.round(occupants * showerPerPerson * 2.2);
    const appliancesLedKwh = Math.round(
      b.id === "principal" ? 112 : b.id === "secundaria" ? 84 : 78,
    );
    const poolKwh =
      b.id === "principal"
        ? scenario === "verao"
          ? 44
          : scenario === "inverno"
            ? 24
            : 32
        : 0;
    const energyUseKwhMonth =
      acKwh + refrigerationKwh + showerKwh + appliancesLedKwh + poolKwh;

    const energyBalanceKwhMonth = solarGenKwhMonth - energyUseKwhMonth;
    const energySelfSufficiencyPct = Math.round(
      (solarGenKwhMonth / Math.max(1, energyUseKwhMonth)) * 100,
    );

    const solarSavingsBrl = Math.round(
      Math.min(solarGenKwhMonth, energyUseKwhMonth) *
        ENGINEERING_CONSTANTS.enelTariffBrl,
    );
    const netKwh = Math.max(30, energyUseKwhMonth - solarGenKwhMonth);
    const estEnergyBillBrl = Math.round(
      netKwh * ENGINEERING_CONSTANTS.enelTariffBrl,
    );

    // Consumo & reserva de água (NBR 5626 + SNIS)
    const poolEvapLitersDay =
      b.id === "principal" ? (scenario === "verao" ? 45 : 22) : 0;
    const waterUseLitersDay = Math.round(
      occupants * WATER_PER_CAPITA_L[b.id] * sc.waterMultiplier +
        poolEvapLitersDay,
    );
    const waterUseM3Month =
      Math.round(((waterUseLitersDay * 30.4) / 1000) * 10) / 10;
    const waterReserveLiters = b.waterTankLiters;
    const waterAutonomyDays =
      Math.round((waterReserveLiters / Math.max(1, waterUseLitersDay)) * 10) /
      10;
    const estWaterBillBrl = Math.round(
      waterUseM3Month * ENGINEERING_CONSTANTS.waterRefRateBrlPerM3,
    );

    return {
      building: b,
      footprintM2,
      builtAreaM2,
      netAreaM2,
      roomCount: bRooms.length,
      windowAreaM2,
      occupants,
      thermal,
      btuPerM2,
      solarKwP,
      solarGenKwhMonth,
      solarGenKwhYear,
      energyUseKwhMonth,
      energyBreakdown: {
        acKwh,
        refrigerationKwh,
        showerKwh,
        appliancesLedKwh,
        poolKwh,
      },
      energyBalanceKwhMonth,
      energySelfSufficiencyPct,
      estEnergyBillBrl,
      solarSavingsBrl,
      waterReserveLiters,
      waterUseLitersDay,
      waterUseM3Month,
      waterAutonomyDays,
      estWaterBillBrl,
    };
  });

  // Série anual de 12 meses (geração × consumo × água × temperatura)
  const totalSolarKwP = buildings.reduce((s, b) => s + b.solarKwP, 0);
  const annualBaseEnergy = computeBaseEnergyExAc(plan);
  const annualBaseAc = buildings.reduce(
    (s, b) => s + b.energyBreakdown.acKwh,
    0,
  );
  const annualBaseWaterM3 = buildings.reduce(
    (s, b) => s + b.waterUseM3Month,
    0,
  );
  const annualBaseBtu = buildings.reduce((s, b) => s + b.thermal.totalBtu, 0);

  const monthlySeries: MonthlySeriesPoint[] = SAQUAREMA_CLIMATE_MONTHLY.map(
    (m) => {
      const solarGenKwh = Math.round(
        totalSolarKwP * m.hsp * m.days * ENGINEERING_CONSTANTS.performanceRatio,
      );
      const acFactor = Math.max(0.28, (m.demandFactor - 0.55) / (1.0 - 0.55));
      const energyUseKwh = Math.round(
        annualBaseEnergy + annualBaseAc * acFactor * 0.72,
      );
      const waterUseM3 =
        Math.round(annualBaseWaterM3 * m.waterFactor * 10) / 10;
      const peakBtu = Math.round(
        annualBaseBtu * (m.demandFactor / sc.ventFactor),
      );
      return {
        month: m.month,
        tempMaxC: m.tempMaxC,
        solarGenKwh,
        energyUseKwh,
        waterUseM3,
        peakBtu,
      };
    },
  );

  const totalBuiltM2 = buildings.reduce((s, b) => s + b.builtAreaM2, 0);
  const totalNetM2 = buildings.reduce((s, b) => s + b.netAreaM2, 0);
  const totalBtu = buildings.reduce((s, b) => s + b.thermal.totalBtu, 0);
  const totalSolarGenKwhMonth = buildings.reduce(
    (s, b) => s + b.solarGenKwhMonth,
    0,
  );
  const totalEnergyUseKwhMonth = buildings.reduce(
    (s, b) => s + b.energyUseKwhMonth,
    0,
  );
  const totalWaterUseLitersDay = buildings.reduce(
    (s, b) => s + b.waterUseLitersDay,
    0,
  );
  const totalWaterReserveLiters = buildings.reduce(
    (s, b) => s + b.waterReserveLiters,
    0,
  );
  const totalWaterUseM3Month =
    Math.round(((totalWaterUseLitersDay * 30.4) / 1000) * 10) / 10;

  return {
    scenario,
    rooms,
    buildings,
    monthlySeries,
    totals: {
      lotAreaM2: plan.meta.lotWidth * plan.meta.lotDepth,
      totalBuiltM2,
      totalNetM2,
      totalRooms: rooms.length,
      totalWindows: rooms.reduce((s, r) => s + r.windowCount, 0),
      totalWindowAreaM2:
        Math.round(rooms.reduce((s, r) => s + r.windowAreaM2, 0) * 10) / 10,
      totalOccupants:
        Math.round(buildings.reduce((s, b) => s + b.occupants, 0) * 10) / 10,
      totalBtu,
      avgBtuPerM2: Math.round(totalBtu / Math.max(1, totalNetM2)),
      solarPanels: plan.buildings.reduce((s, b) => s + b.solarPanelCount, 0),
      solarKwP: Math.round(totalSolarKwP * 100) / 100,
      solarGenKwhMonth: totalSolarGenKwhMonth,
      solarGenKwhYear: buildings.reduce((s, b) => s + b.solarGenKwhYear, 0),
      energyUseKwhMonth: totalEnergyUseKwhMonth,
      energyBalanceKwhMonth: totalSolarGenKwhMonth - totalEnergyUseKwhMonth,
      energySelfSufficiencyPct: Math.round(
        (totalSolarGenKwhMonth / Math.max(1, totalEnergyUseKwhMonth)) * 100,
      ),
      solarSavingsBrl: buildings.reduce((s, b) => s + b.solarSavingsBrl, 0),
      waterReserveLiters: totalWaterReserveLiters,
      cisternLiters: plan.cistern.capacityLiters,
      waterUseLitersDay: totalWaterUseLitersDay,
      waterUseM3Month: totalWaterUseM3Month,
      waterAutonomyDays:
        Math.round(
          (totalWaterReserveLiters / Math.max(1, totalWaterUseLitersDay)) * 10,
        ) / 10,
      rainwaterSavedM3Month:
        Math.round(
          totalWaterUseM3Month *
            ENGINEERING_CONSTANTS.rainwaterOffsetShare *
            10,
        ) / 10,
      thermalBreakdown: sumThermal(buildings.map((b) => b.thermal)),
    },
  };
}

const computeBaseEnergyExAc = (plan: MasterPlan): number => {
  // Base fixa anual (geladeiras + chuveiros + iluminação/eletros + piscina)
  const units = plan.buildings.length;
  return units * 215 + 32; // ~892 kWh/mês para o conjunto (6 unidades)
};
