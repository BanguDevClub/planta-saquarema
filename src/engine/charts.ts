import type {
  BuildingAnalytics,
  MonthlySeriesPoint,
  ThermalBreakdown,
} from "./analytics.ts";

const esc = (s: string): string =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const fmtNum = (n: number): string => Math.round(n).toLocaleString("pt-BR");

const getChartPalette = (theme: "light" | "dark") =>
  theme === "dark"
    ? {
        ink: "#EEF1ED",
        muted: "#9FB0A4",
        grid: "rgba(255,255,255,0.09)",
        surface: "#181E1B",
        solar: "#F0B65E",
        walls: "#B56345",
        vent: "#64C2C7",
        internal: "#7BA0C7",
        gen: "#5BB5A2",
        use: "#D47D5B",
        water: "#53A8BA",
        reserve: "#3E7A8C",
      }
    : {
        ink: "#1E2420",
        muted: "#58635B",
        grid: "rgba(30,36,32,0.09)",
        surface: "#FCFBF8",
        solar: "#CF8422",
        walls: "#B56345",
        vent: "#1F8086",
        internal: "#4F6D8A",
        gen: "#265C56",
        use: "#B56345",
        water: "#2B79A8",
        reserve: "#5FA8A5",
      };

/**
 * 1. Carga Térmica por Imóvel (BTU/h) — Barras empilhadas interativas
 */
export function renderThermalStackedChart(
  buildings: BuildingAnalytics[],
  theme: "light" | "dark",
): string {
  const p = getChartPalette(theme);
  const w = 520;
  const h = 250;
  const pad = { top: 24, right: 20, bottom: 52, left: 60 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const totals = buildings.map(
    (b) =>
      b.thermal.solarWindowsBtu +
      b.thermal.wallsRoofBtu +
      b.thermal.ventilationBtu +
      b.thermal.internalLoadBtu,
  );
  const maxVal = Math.max(10000, ...totals) * 1.12;
  const barStep = plotW / Math.max(1, buildings.length);
  const barW = Math.min(64, barStep * 0.56);

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const grid = ticks
    .map((t) => {
      const y = pad.top + plotH * (1 - t);
      const val = Math.round((maxVal * t) / 1000);
      return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${w - pad.right}" y2="${y.toFixed(1)}" stroke="${p.grid}" stroke-width="1"/>
        <text x="${pad.left - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="9.5">${val}k</text>`;
    })
    .join("");

  const bars = buildings
    .map((b, idx) => {
      const cx = pad.left + barStep * idx + barStep / 2;
      const x = cx - barW / 2;
      const segs = [
        {
          label: "Janelas/Sol",
          val: b.thermal.solarWindowsBtu,
          color: p.solar,
        },
        {
          label: "Paredes & Teto",
          val: b.thermal.wallsRoofBtu,
          color: p.walls,
        },
        {
          label: "Ventilação/Ar",
          val: b.thermal.ventilationBtu,
          color: p.vent,
        },
        {
          label: "Ocupação & Equip.",
          val: b.thermal.internalLoadBtu,
          color: p.internal,
        },
      ];

      let curY = pad.top + plotH;
      const rects = segs
        .map((seg) => {
          const sh = (seg.val / maxVal) * plotH;
          curY -= sh;
          const tip = `${b.building.shortName} · ${seg.label}: ${fmtNum(seg.val)} BTU/h (Total líq.: ${fmtNum(b.thermal.totalBtu)} BTU/h)`;
          return `<rect class="chart-hit" data-chart-building="${esc(b.building.id)}" data-chart-tip="${esc(tip)}" x="${x.toFixed(1)}" y="${curY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, sh).toFixed(1)}" fill="${seg.color}" opacity="0.92"/>`;
        })
        .join("");

      const netLabel = `${(b.thermal.totalBtu / 1000).toFixed(1).replace(".", ",")}k`;
      return `<g>
        ${rects}
        <text x="${cx.toFixed(1)}" y="${(curY - 6).toFixed(1)}" text-anchor="middle" fill="${p.ink}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="700">${netLabel}</text>
        <text x="${cx.toFixed(1)}" y="${h - 28}" text-anchor="middle" fill="${p.ink}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="10.5" font-weight="700">${esc(b.building.shortName.replace("Casa ", ""))}</text>
        <text x="${cx.toFixed(1)}" y="${h - 14}" text-anchor="middle" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="8.5">${fmtNum(b.btuPerM2)} BTU/m²</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="dash-chart-svg" role="img" aria-label="Carga térmica em BTU por hora por imóvel">
    ${grid}
    ${bars}
  </svg>`;
}

/**
 * 2. Geração Solar vs Consumo de Energia (kWh/mês) — Barras agrupadas
 */
export function renderEnergyChart(
  buildings: BuildingAnalytics[],
  theme: "light" | "dark",
): string {
  const p = getChartPalette(theme);
  const w = 520;
  const h = 250;
  const pad = { top: 24, right: 20, bottom: 52, left: 52 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxVal =
    Math.max(
      200,
      ...buildings.flatMap((b) => [b.solarGenKwhMonth, b.energyUseKwhMonth]),
    ) * 1.18;
  const groupW = plotW / Math.max(1, buildings.length);
  const barW = Math.min(28, groupW * 0.28);
  const gap = 5;

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const grid = ticks
    .map((t) => {
      const y = pad.top + plotH * (1 - t);
      return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${w - pad.right}" y2="${y.toFixed(1)}" stroke="${p.grid}" stroke-width="1"/>
        <text x="${pad.left - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="9.5">${Math.round(maxVal * t)}</text>`;
    })
    .join("");

  const groups = buildings
    .map((b, idx) => {
      const cx = pad.left + groupW * idx + groupW / 2;
      const gH = (b.solarGenKwhMonth / maxVal) * plotH;
      const uH = (b.energyUseKwhMonth / maxVal) * plotH;
      const gX = cx - barW - gap / 2;
      const uX = cx + gap / 2;
      const gY = pad.top + plotH - gH;
      const uY = pad.top + plotH - uH;

      const genTip = `${b.building.shortName} · Geração FV: ${fmtNum(b.solarGenKwhMonth)} kWh/mês (${b.building.solarPanelCount} placas · ${b.solarKwP.toFixed(2).replace(".", ",")} kWp)`;
      const useTip = `${b.building.shortName} · Consumo Est.: ${fmtNum(b.energyUseKwhMonth)} kWh/mês (A/C: ${b.energyBreakdown.acKwh} kWh · Cobertura: ${b.energySelfSufficiencyPct}%)`;
      const balSign = b.energyBalanceKwhMonth >= 0 ? "+" : "";
      const balColor = b.energyBalanceKwhMonth >= 0 ? p.gen : p.use;

      return `<g>
        <rect class="chart-hit" data-chart-building="${esc(b.building.id)}" data-chart-tip="${esc(genTip)}" x="${gX.toFixed(1)}" y="${gY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, gH).toFixed(1)}" rx="3" fill="${p.gen}"/>
        <rect class="chart-hit" data-chart-building="${esc(b.building.id)}" data-chart-tip="${esc(useTip)}" x="${uX.toFixed(1)}" y="${uY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, uH).toFixed(1)}" rx="3" fill="${p.use}"/>
        <text x="${(gX + barW / 2).toFixed(1)}" y="${(gY - 5).toFixed(1)}" text-anchor="middle" fill="${p.gen}" font-family="'JetBrains Mono', monospace" font-size="8.6" font-weight="700">${fmtNum(b.solarGenKwhMonth)}</text>
        <text x="${(uX + barW / 2).toFixed(1)}" y="${(uY - 5).toFixed(1)}" text-anchor="middle" fill="${p.use}" font-family="'JetBrains Mono', monospace" font-size="8.6" font-weight="700">${fmtNum(b.energyUseKwhMonth)}</text>
        <text x="${cx.toFixed(1)}" y="${h - 28}" text-anchor="middle" fill="${p.ink}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="10.5" font-weight="700">${esc(b.building.shortName.replace("Casa ", ""))}</text>
        <text x="${cx.toFixed(1)}" y="${h - 14}" text-anchor="middle" fill="${balColor}" font-family="'JetBrains Mono', monospace" font-size="8.5" font-weight="700">${b.energySelfSufficiencyPct}% (${balSign}${fmtNum(b.energyBalanceKwhMonth)})</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="dash-chart-svg" role="img" aria-label="Comparativo entre geração solar e consumo de energia em kWh por mês">
    ${grid}
    ${groups}
  </svg>`;
}

/**
 * 3. Reserva Elevada vs Consumo Diário de Água (Litros & autonomia)
 */
export function renderWaterChart(
  buildings: BuildingAnalytics[],
  theme: "light" | "dark",
): string {
  const p = getChartPalette(theme);
  const w = 520;
  const h = 230;
  const pad = { top: 18, right: 92, bottom: 18, left: 112 };
  const plotW = w - pad.left - pad.right;
  const rowH = (h - pad.top - pad.bottom) / Math.max(1, buildings.length);
  const maxLiters =
    Math.max(
      2000,
      ...buildings.flatMap((b) => [b.waterReserveLiters, b.waterUseLitersDay]),
    ) * 1.08;

  const rows = buildings
    .map((b, idx) => {
      const y0 = pad.top + idx * rowH;
      const rW = (b.waterReserveLiters / maxLiters) * plotW;
      const uW = (b.waterUseLitersDay / maxLiters) * plotW;
      const tip = `${b.building.shortName} · Reserva: ${fmtNum(b.waterReserveLiters)} L | Uso: ${fmtNum(b.waterUseLitersDay)} L/dia (${b.waterUseM3Month.toFixed(1).replace(".", ",")} m³/mês) | Autonomia: ${b.waterAutonomyDays.toFixed(1).replace(".", ",")} dias`;

      return `<g class="chart-hit" data-chart-building="${esc(b.building.id)}" data-chart-tip="${esc(tip)}">
        <text x="${pad.left - 10}" y="${(y0 + rowH * 0.44).toFixed(1)}" text-anchor="end" fill="${p.ink}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="10.5" font-weight="700">${esc(b.building.shortName.replace("Bloco ", ""))}</text>
        <text x="${pad.left - 10}" y="${(y0 + rowH * 0.72).toFixed(1)}" text-anchor="end" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="8.4">${b.occupants.toFixed(1).replace(".", ",")} pessoas</text>
        <rect x="${pad.left}" y="${(y0 + 7).toFixed(1)}" width="${plotW}" height="12" rx="6" fill="${p.grid}"/>
        <rect x="${pad.left}" y="${(y0 + 7).toFixed(1)}" width="${Math.max(4, rW).toFixed(1)}" height="12" rx="6" fill="${p.reserve}"/>
        <rect x="${pad.left}" y="${(y0 + 23).toFixed(1)}" width="${Math.max(4, uW).toFixed(1)}" height="10" rx="5" fill="${p.water}"/>
        <text x="${(w - pad.right + 10).toFixed(1)}" y="${(y0 + 17).toFixed(1)}" fill="${p.ink}" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="700">${b.waterAutonomyDays.toFixed(1).replace(".", ",")} dias</text>
        <text x="${(w - pad.right + 10).toFixed(1)}" y="${(y0 + 31).toFixed(1)}" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="8.2">${fmtNum(b.waterUseLitersDay)} L/dia</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="dash-chart-svg" role="img" aria-label="Reserva de água e consumo diário por imóvel">
    ${rows}
  </svg>`;
}

/**
 * 4. Curva Sazonal (12 Meses em Saquarema, RJ) — Geração FV × Consumo Energia
 */
export function renderMonthlyChart(
  series: MonthlySeriesPoint[],
  theme: "light" | "dark",
): string {
  const p = getChartPalette(theme);
  const w = 780;
  const h = 250;
  const pad = { top: 24, right: 44, bottom: 38, left: 52 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxKwh =
    Math.max(1000, ...series.flatMap((m) => [m.solarGenKwh, m.energyUseKwh])) *
    1.15;
  const xAt = (i: number): number =>
    pad.left + (i / Math.max(1, series.length - 1)) * plotW;
  const yAt = (val: number): number => pad.top + plotH * (1 - val / maxKwh);

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const grid = ticks
    .map((t) => {
      const y = pad.top + plotH * (1 - t);
      return `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${w - pad.right}" y2="${y.toFixed(1)}" stroke="${p.grid}" stroke-width="1"/>
        <text x="${pad.left - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="9.5">${Math.round(maxKwh * t)}</text>`;
    })
    .join("");

  const genPts = series.map(
    (m, i) => `${xAt(i).toFixed(1)},${yAt(m.solarGenKwh).toFixed(1)}`,
  );
  const usePts = series.map(
    (m, i) => `${xAt(i).toFixed(1)},${yAt(m.energyUseKwh).toFixed(1)}`,
  );
  const genArea = `M ${xAt(0).toFixed(1)},${(pad.top + plotH).toFixed(1)} L ${genPts.join(" L ")} L ${xAt(series.length - 1).toFixed(1)},${(pad.top + plotH).toFixed(1)} Z`;

  const dots = series
    .map((m, i) => {
      const x = xAt(i);
      const gy = yAt(m.solarGenKwh);
      const uy = yAt(m.energyUseKwh);
      const tip = `${m.month} · Máx: ${m.tempMaxC.toFixed(1).replace(".", ",")} °C | Geração: ${fmtNum(m.solarGenKwh)} kWh | Consumo: ${fmtNum(m.energyUseKwh)} kWh | Água: ${m.waterUseM3.toFixed(1).replace(".", ",")} m³`;
      return `<g>
        <text x="${x.toFixed(1)}" y="${h - 14}" text-anchor="middle" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="9.5">${m.month}</text>
        <circle class="chart-hit" data-chart-tip="${esc(tip)}" cx="${x.toFixed(1)}" cy="${gy.toFixed(1)}" r="4.5" fill="${p.gen}" stroke="${p.surface}" stroke-width="1.6"/>
        <circle class="chart-hit" data-chart-tip="${esc(tip)}" cx="${x.toFixed(1)}" cy="${uy.toFixed(1)}" r="4.5" fill="${p.use}" stroke="${p.surface}" stroke-width="1.6"/>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="dash-chart-svg" role="img" aria-label="Sazonalidade mensal de geração solar e consumo em Saquarema">
    ${grid}
    <path d="${genArea}" fill="${p.gen}" opacity="0.14"/>
    <polyline points="${genPts.join(" ")}" fill="none" stroke="${p.gen}" stroke-width="2.6" stroke-linejoin="round"/>
    <polyline points="${usePts.join(" ")}" fill="none" stroke="${p.use}" stroke-width="2.4" stroke-dasharray="6 4" stroke-linejoin="round"/>
    ${dots}
    <text x="${w - pad.right + 6}" y="${pad.top + 8}" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="8.5">kWh</text>
  </svg>`;
}

/**
 * 5. Composição das Fontes de Calor (Donut interativo)
 */
export function renderThermalDonut(
  thermal: ThermalBreakdown,
  theme: "light" | "dark",
): string {
  const p = getChartPalette(theme);
  const w = 360;
  const h = 210;
  const cx = 102;
  const cy = 105;
  const r = 68;
  const circ = 2 * Math.PI * r;

  const slices = [
    { label: "Janelas / Sol", val: thermal.solarWindowsBtu, color: p.solar },
    { label: "Paredes & Teto", val: thermal.wallsRoofBtu, color: p.walls },
    { label: "Ventilação / Ar", val: thermal.ventilationBtu, color: p.vent },
    {
      label: "Ocupação & Equip.",
      val: thermal.internalLoadBtu,
      color: p.internal,
    },
  ];
  const sum = Math.max(
    1,
    slices.reduce((s, x) => s + x.val, 0),
  );

  let offset = 0;
  const arcs = slices
    .map((s) => {
      const len = (s.val / sum) * circ;
      const pct = Math.round((s.val / sum) * 100);
      const tip = `${s.label}: ${fmtNum(s.val)} BTU/h (${pct}%)`;
      const el = `<circle class="chart-hit" data-chart-tip="${esc(tip)}" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="26" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      offset += len;
      return el;
    })
    .join("");

  const legend = slices
    .map((s, idx) => {
      const pct = Math.round((s.val / sum) * 100);
      const ly = 48 + idx * 32;
      return `<g transform="translate(202 ${ly})">
        <rect x="0" y="-9" width="12" height="12" rx="3" fill="${s.color}"/>
        <text x="19" y="1" fill="${p.ink}" font-family="'Plus Jakarta Sans', system-ui, sans-serif" font-size="11" font-weight="600">${esc(s.label)}</text>
        <text x="19" y="14" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="9.5">${pct}% · ${fmtNum(s.val)} BTU/h</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="dash-chart-svg" role="img" aria-label="Composição da carga térmica em BTU por hora">
    ${arcs}
    <text x="${cx}" y="${cy - 3}" text-anchor="middle" fill="${p.ink}" font-family="'JetBrains Mono', monospace" font-size="15" font-weight="800">${(thermal.totalBtu / 1000).toFixed(1).replace(".", ",")}k</text>
    <text x="${cx}" y="${cy + 13}" text-anchor="middle" fill="${p.muted}" font-family="'JetBrains Mono', monospace" font-size="8.5">BTU/h líq.</text>
    ${legend}
  </svg>`;
}
