import { daysBetween, listDateKeys, parseDateKey } from "./date";
import { roundTo } from "./nutrition";
import { weightChange } from "./weight";
import type { HistoryDaySummary, WeightRecord } from "./types";

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1350;

export type ShareRangeDays = 7 | 14 | 30;

export interface ShareContentSelection {
  diet: boolean;
  weight: boolean;
}

export interface WeightDatum {
  index: number;
  value: number;
}

export interface CalorieDatum {
  index: number;
  value: number;
}

export interface ShareCardModel {
  startDate: string;
  endDate: string;
  dateRangeLabel: string;
  dates: string[];
  selection: ShareContentSelection;
  weight: {
    current: number;
    first: number;
    delta: number | null;
    max: number;
    min: number;
    points: WeightDatum[];
  } | null;
  diet: {
    recordedDays: number;
    avgCalories: number | null;
    avgProtein: number | null;
    avgCarbs: number | null;
    avgFat: number | null;
    bars: CalorieDatum[];
  } | null;
}

const LEFT = 88;
const WIDTH = 904;
const RIGHT = LEFT + WIDTH;

const SERIF = "'Noto Serif SC','Songti SC','SimSun',serif";
const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif";
const NUM = "Georgia,'Times New Roman',serif";

const INK = "#F2EFE7";
const SUB = "#8CA194";
const MUTED = "#7E9486";
const LIME = "#B6C97A";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatShortMonthDay(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return `${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;
}

export function formatKcal(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatKg(value: number): string {
  return roundTo(value, 1).toFixed(1);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildShareCardModel(params: {
  summaries: HistoryDaySummary[];
  weightRecords: WeightRecord[];
  startDate: string;
  endDate: string;
  selection: ShareContentSelection;
}): ShareCardModel {
  const { summaries, weightRecords, startDate, endDate, selection } = params;
  const dates = listDateKeys(startDate, endDate);
  const summaryByDate = new Map(summaries.map((item) => [item.date, item]));

  const recordedSummaries = dates
    .map((date, index) => ({ summary: summaryByDate.get(date), index }))
    .filter(
      (item): item is { summary: HistoryDaySummary; index: number } =>
        item.summary !== undefined && item.summary.entryCount > 0,
    );

  const recordedDays = recordedSummaries.length;
  const sumField = (field: "calories" | "protein" | "carbs" | "fat") =>
    recordedSummaries.reduce((total, item) => total + item.summary[field], 0);

  const diet = recordedDays > 0
    ? {
        recordedDays,
        avgCalories: Math.round(sumField("calories") / recordedDays),
        avgProtein: Math.round(sumField("protein") / recordedDays),
        avgCarbs: Math.round(sumField("carbs") / recordedDays),
        avgFat: Math.round(sumField("fat") / recordedDays),
        bars: recordedSummaries.map((item) => ({
          index: item.index,
          value: roundTo(item.summary.calories, 0),
        })),
      }
    : {
        recordedDays: 0,
        avgCalories: null,
        avgProtein: null,
        avgCarbs: null,
        avgFat: null,
        bars: [],
      };

  const inRangeWeights = weightRecords
    .filter((record) => record.date >= startDate && record.date <= endDate)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  const weightPoints: WeightDatum[] = inRangeWeights.map((record) => ({
    index: Math.max(0, Math.min(dates.length - 1, daysBetween(startDate, record.date))),
    value: roundTo(record.weightKg, 1),
  }));

  const weightValues = weightPoints.map((point) => point.value);
  const current = weightValues.length > 0 ? weightValues[weightValues.length - 1] : null;
  const first = weightValues.length > 0 ? weightValues[0] : null;

  return {
    startDate,
    endDate,
    dateRangeLabel: `${formatShortMonthDay(startDate)} — ${formatShortMonthDay(endDate)}`,
    dates,
    selection,
    weight:
      current !== null && first !== null
        ? {
            current,
            first,
            delta: weightPoints.length >= 2 ? weightChange(current, first) : null,
            max: Math.max(...weightValues),
            min: Math.min(...weightValues),
            points: weightPoints,
          }
        : null,
    diet,
  };
}

/** 单调三次 Hermite 插值，曲线平滑且不会在峰值之间过冲。 */
export function monotoneCurvePath(points: Array<readonly [number, number]>): string {
  const n = points.length;
  if (n < 2) return "";
  const dx: number[] = [];
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    const h = points[i + 1][0] - points[i][0] || 1;
    dx.push(h);
    slopes.push((points[i + 1][1] - points[i][1]) / h);
  }
  const tangents: number[] = [slopes[0]];
  for (let i = 1; i < n - 1; i += 1) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents.push(0);
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      tangents.push((w1 + w2) / (w1 / slopes[i - 1] + w2 / slopes[i]));
    }
  }
  tangents.push(slopes[n - 2]);

  let path = `M ${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const h = dx[i];
    path += ` C ${(points[i][0] + h / 3).toFixed(2)} ${(points[i][1] + (tangents[i] * h) / 3).toFixed(2)}, ${(points[i + 1][0] - h / 3).toFixed(2)} ${(points[i + 1][1] - (tangents[i + 1] * h) / 3).toFixed(2)}, ${points[i + 1][0].toFixed(2)} ${points[i + 1][1].toFixed(2)}`;
  }
  return path;
}

function slotCenterX(index: number, count: number): number {
  return LEFT + (WIDTH * (index + 0.5)) / Math.max(1, count);
}

interface SvgTextOptions {
  size: number;
  fill: string;
  family?: string;
  anchor?: "start" | "middle" | "end";
  weight?: number | string;
  spacing?: number;
}

function svgText(x: number, y: number, content: string, options: SvgTextOptions): string {
  const attrs = [
    `x="${roundTo(x, 2)}"`,
    `y="${roundTo(y, 2)}"`,
    `font-family="${options.family ?? SANS}"`,
    `font-size="${options.size}"`,
    `fill="${options.fill}"`,
  ];
  if (options.anchor && options.anchor !== "start") attrs.push(`text-anchor="${options.anchor}"`);
  if (options.weight !== undefined) attrs.push(`font-weight="${options.weight}"`);
  if (options.spacing !== undefined) attrs.push(`letter-spacing="${options.spacing}"`);
  return `<text ${attrs.join(" ")}>${escapeXml(content)}</text>`;
}

function estimateTextWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const ch of text) {
    if (ch.charCodeAt(0) > 255) width += fontSize;
    else if (ch === " ") width += fontSize * 0.3;
    else width += fontSize * 0.58;
  }
  return width;
}

function buildLegend(baselineY: number, label: string, fontSize = 20): string {
  const textWidth = estimateTextWidth(label, fontSize);
  const lineEnd = RIGHT - textWidth - 14;
  const lineStart = lineEnd - 26;
  return `<line x1="${roundTo(lineStart, 1)}" y1="${baselineY - 7}" x2="${roundTo(lineEnd, 1)}" y2="${baselineY - 7}" stroke="#E4EAD9" stroke-opacity="0.5" stroke-width="1.5" stroke-dasharray="5 6"/>${svgText(RIGHT, baselineY, label, { size: fontSize, fill: "#A9BE9B", family: NUM, anchor: "end" })}`;
}

function svgHairline(y: number, opacity = 0.12, x1 = LEFT, x2 = RIGHT): string {
  return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#EFECE4" stroke-opacity="${opacity}" stroke-width="1"/>`;
}

function buildHeader(model: ShareCardModel): string {
  return `
    ${svgText(LEFT, 114, model.dateRangeLabel, { size: 30, fill: "#C3CEC4", family: NUM, spacing: 1 })}
    ${svgHairline(146)}`;
}

/** 左下角 App 品牌标识（与 pwa 图标一致的纯矢量几何图形 + 字标）。 */
function buildBrandFooter(): string {
  const x = LEFT;
  const y = 1234;
  const cx = x + 27;
  const cy = y + 27;
  return `
    <g>
      <rect x="${x}" y="${y}" width="54" height="54" rx="13" fill="#F4F1E9"/>
      <circle cx="${cx}" cy="${cy}" r="22.5" fill="#2F4F3E"/>
      <circle cx="${cx}" cy="${cy}" r="12.4" fill="#F4F1E9"/>
      <ellipse cx="${cx}" cy="${cy - 4.6}" rx="7" ry="4.4" fill="#B6C97A"/>
      <circle cx="${cx}" cy="${cy + 5.7}" r="4.8" fill="#DA7A5B"/>
      ${svgText(x + 70, y + 38, "食记", { size: 33, fill: "#EFECE4", family: SERIF, weight: 600, spacing: 5 })}
    </g>`;
}

function buildDates(model: ShareCardModel, baselineY: number, fill = MUTED): string {
  const n = model.dates.length;
  if (n === 0) return "";
  const indices =
    n <= 8
      ? Array.from({ length: n }, (_, i) => i)
      : Array.from(new Set([0, 1, 2, 3, 4].map((k) => Math.round((k * (n - 1)) / 4))));
  return indices
    .map((index) =>
      svgText(slotCenterX(index, n), baselineY, formatShortMonthDay(model.dates[index]), {
        size: n <= 14 ? 22 : 20,
        fill,
        family: NUM,
        anchor: "middle",
      }),
    )
    .join("\n");
}

function buildColumnGuides(model: ShareCardModel, top: number, bottom: number): string {
  if (model.dates.length > 10 || model.dates.length === 0) return "";
  return model.dates
    .map((_, index) => {
      const x = roundTo(slotCenterX(index, model.dates.length), 2);
      return `<line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" stroke="#EBF1EC" stroke-opacity="0.04" stroke-width="1"/>`;
    })
    .join("");
}

function buildWeightCurve(
  model: ShareCardModel,
  top: number,
  bottom: number,
  options: { lineWidth?: number; showGridLabels?: boolean; showAllDots?: boolean } = {},
): string {
  const weight = model.weight;
  if (!weight || weight.points.length === 0) {
    return svgText(LEFT + WIDTH / 2, (top + bottom) / 2, "该区间暂无体重记录", {
      size: 26,
      fill: MUTED,
      anchor: "middle",
      spacing: 3,
    });
  }
  const count = model.dates.length;
  const minVal = weight.min;
  const maxVal = weight.max;
  const span = Math.max(maxVal - minVal, 0.4);
  const lo = minVal - span * 0.16;
  const hi = maxVal + span * 0.16;
  const yOf = (v: number) => top + (1 - (v - lo) / (hi - lo)) * (bottom - top);
  const coords: Array<[number, number]> = weight.points.map((point) => [
    slotCenterX(point.index, count),
    yOf(point.value),
  ]);
  const path = monotoneCurvePath(coords);

  const parts: string[] = [];
  if (options.showGridLabels !== false) {
    const refs = Array.from(
      new Set([roundTo(minVal, 1), roundTo((minVal + maxVal) / 2, 1), roundTo(maxVal, 1)]),
    );
    for (const ref of refs) {
      const y = roundTo(yOf(ref), 2);
      parts.push(
        `<line x1="${LEFT}" y1="${y}" x2="${RIGHT}" y2="${y}" stroke="#EFECE4" stroke-opacity="0.07" stroke-width="1" stroke-dasharray="3 7"/>`,
        svgText(RIGHT - 4, y - 12, ref.toFixed(1), { size: 20, fill: "#637A6C", family: NUM, anchor: "end" }),
      );
    }
  }

  if (path) {
    const area = `${path} L ${coords[coords.length - 1][0].toFixed(2)} ${bottom} L ${coords[0][0].toFixed(2)} ${bottom} Z`;
    parts.push(`<path d="${area}" fill="url(#areaFill)"/>`);
    parts.push(
      `<path d="${path}" fill="none" stroke="${LIME}" stroke-width="${options.lineWidth ?? 3}" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
  }

  coords.forEach(([x, y], index) => {
    const isLast = index === coords.length - 1;
    if (isLast) {
      parts.push(
        `<circle cx="${roundTo(x, 2)}" cy="${roundTo(y, 2)}" r="16" fill="${LIME}" opacity="0.16"/>`,
        `<circle cx="${roundTo(x, 2)}" cy="${roundTo(y, 2)}" r="6.5" fill="${LIME}"/>`,
      );
    } else if (options.showAllDots || coords.length <= 10) {
      parts.push(
        `<circle cx="${roundTo(x, 2)}" cy="${roundTo(y, 2)}" r="5" fill="#0B1711" stroke="${options.lineWidth && options.lineWidth >= 3.2 ? "#8CA194" : LIME}" stroke-width="2.4"/>`,
      );
    }
  });

  return parts.join("\n");
}

function buildCalorieBars(
  model: ShareCardModel,
  top: number,
  bottom: number,
  options: { baseline?: boolean; barColor?: "gradient" | "tonal" } = {},
): string {
  const diet = model.diet;
  if (!diet || diet.bars.length === 0 || diet.avgCalories === null) {
    return svgText(LEFT + WIDTH / 2, (top + bottom) / 2, "该区间暂无饮食记录", {
      size: 26,
      fill: MUTED,
      anchor: "middle",
      spacing: 3,
    });
  }
  const values = diet.bars.map((bar) => bar.value);
  const maxVal = Math.max(...values, diet.avgCalories);
  const minVal = Math.min(...values, diet.avgCalories);
  const spread = Math.max(maxVal - minVal, 80);
  const lo = Math.max(0, minVal - spread * 0.55);
  const hi = maxVal + spread * 0.3;
  const barTopLimit = top + 28;
  const yOf = (v: number) => barTopLimit + (1 - (v - lo) / (hi - lo)) * (bottom - barTopLimit);
  const barWidth = Math.min(54, (WIDTH / model.dates.length) * 0.42);
  const radius = Math.min(5, barWidth / 2);
  const fill = options.barColor === "tonal" ? "#9DB56E" : "url(#barFill)";

  const parts: string[] = [];
  const avgY = roundTo(yOf(diet.avgCalories), 2);
  parts.push(
    `<line x1="${LEFT}" y1="${avgY}" x2="${RIGHT}" y2="${avgY}" stroke="#E4EAD9" stroke-opacity="0.38" stroke-width="1.5" stroke-dasharray="6 8"/>`,
  );
  for (const bar of diet.bars) {
    const cx = slotCenterX(bar.index, model.dates.length);
    const y = roundTo(yOf(bar.value), 2);
    const height = Math.max(2, roundTo(bottom - y, 2));
    const opacity = bar.value === maxVal ? "0.96" : "0.8";
    parts.push(
      `<rect x="${roundTo(cx - barWidth / 2, 2)}" y="${y}" width="${roundTo(barWidth, 2)}" height="${height}" rx="${radius}" fill="${fill}" opacity="${opacity}"/>`,
    );
  }
  if (options.baseline !== false) {
    parts.push(svgHairline(bottom, 0.14));
  }
  return parts.join("\n");
}

function buildMacroBar(y: number, height: number, diet: ShareCardModel["diet"]): string {
  const gap = 5;
  let ratios = [1 / 3, 1 / 3, 1 / 3];
  if (diet && diet.recordedDays > 0) {
    const p = (diet.avgProtein ?? 0) * 4;
    const c = (diet.avgCarbs ?? 0) * 4;
    const f = (diet.avgFat ?? 0) * 9;
    const total = p + c + f;
    if (total > 0) ratios = [p / total, c / total, f / total];
  }
  const tones = ["#B6C97A", "#7C9B7E", "#4E6F5F"];
  const available = WIDTH - gap * 2;
  let cursor = LEFT;
  const rects: string[] = [];
  ratios.forEach((ratio, index) => {
    const w = index === ratios.length - 1 ? RIGHT - cursor : roundTo(available * ratio, 2);
    rects.push(`<rect x="${roundTo(cursor, 2)}" y="${y}" width="${roundTo(w, 2)}" height="${height}" rx="${height / 2}" fill="${tones[index]}"/>`);
    cursor += w + gap;
  });
  return rects.join("\n");
}

function macroColumns(
  model: ShareCardModel,
  labelY: number,
  numY: number,
  options: { numSize?: number; showKcal?: boolean } = {},
): string {
  const diet = model.diet;
  const items: Array<[string, number | null, number]> = [
    ["蛋白质", diet?.avgProtein ?? null, 4],
    ["碳水", diet?.avgCarbs ?? null, 4],
    ["脂肪", diet?.avgFat ?? null, 9],
  ];
  const colWidth = WIDTH / 3;
  const numSize = options.numSize ?? 48;
  return items
    .map(([label, value, factor], index) => {
      const x = roundTo(LEFT + colWidth * index, 2);
      const display = value !== null ? String(value) : "—";
      const kcalLine =
        options.showKcal && value !== null
          ? svgText(x, numY + 44, `${formatKcal(value * factor)} kcal`, {
              size: 21,
              fill: "#6E8578",
              family: NUM,
            })
          : "";
      return `${svgText(x, labelY, label, { size: 23, fill: SUB, spacing: 3 })}
        <text x="${x}" y="${numY}" font-family="${NUM}" font-size="${numSize}" fill="${INK}">${display}<tspan dx="8" font-family="${SANS}" font-size="${Math.round(numSize * 0.5)}" fill="${SUB}">g</tspan></text>
        ${kcalLine}`;
    })
    .join("\n");
}

export function buildShareCardSvg(model: ShareCardModel): string {
  const { diet, weight, selection } = model;
  const avgCaloriesText = diet && diet.avgCalories !== null ? formatKcal(diet.avgCalories) : "—";
  let body = "";

  if (selection.diet && selection.weight) {
    body = `
      ${svgText(LEFT, 202, "当前体重", { size: 24, fill: SUB, spacing: 5 })}
      ${svgText(556, 202, "日均摄入", { size: 24, fill: SUB, spacing: 5 })}
      <line x1="510" y1="170" x2="510" y2="360" stroke="#EFECE4" stroke-opacity="0.11" stroke-width="1"/>
      ${
        weight
          ? `<text x="${LEFT}" y="316" font-family="${NUM}" font-size="118" fill="${INK}" letter-spacing="-3">${formatKg(weight.current)}<tspan dx="14" font-family="${SANS}" font-size="30" fill="${SUB}" letter-spacing="0">kg</tspan></text>`
          : svgText(LEFT, 316, "—", { size: 108, fill: INK, family: NUM })
      }
      ${
        diet && diet.avgCalories !== null
          ? `<text x="556" y="316" font-family="${NUM}" font-size="110" fill="${INK}" letter-spacing="-3">${avgCaloriesText}<tspan dx="12" font-family="${SANS}" font-size="24" fill="${SUB}" letter-spacing="0">kcal / 天</tspan></text>`
          : svgText(556, 316, "—", { size: 108, fill: INK, family: NUM })
      }
      ${
        weight && weight.delta !== null
          ? `<text x="${LEFT}" y="364" font-family="${SANS}" font-size="21" fill="${MUTED}">区间变化<tspan dx="12" font-family="${NUM}" font-size="30" fill="${LIME}">${weight.delta > 0 ? "+" : ""}${formatKg(weight.delta)} kg</tspan></text>`
          : svgText(LEFT, 364, weight ? "仅 1 次记录" : "区间暂无体重", { size: 21, fill: MUTED })
      }
      ${svgText(556, 364, `已记录 ${diet?.recordedDays ?? 0} 天`, { size: 21, fill: MUTED })}

      ${buildColumnGuides(model, 446, 994)}
      ${svgText(LEFT, 434, "每日体重", { size: 22, fill: SUB, spacing: 4 })}
      ${buildWeightCurve(model, 452, 682, { lineWidth: 3.2 })}

      <text x="${LEFT}" y="748" font-family="${SANS}" font-size="22" fill="${SUB}" letter-spacing="4">每日热量</text>
      ${buildLegend(749, `日均 ${avgCaloriesText} kcal`, 20)}
      ${buildCalorieBars(model, 774, 994)}

      ${buildDates(model, 1042)}
      ${buildMacroBar(1086, 7, diet)}
      ${macroColumns(model, 1140, 1194, { numSize: 44 })}
    `;
  } else if (selection.weight) {
    body = `
      ${svgText(LEFT, 210, "当前体重", { size: 24, fill: SUB, spacing: 5 })}
      ${svgText(RIGHT, 210, "区间变化", { size: 24, fill: SUB, anchor: "end", spacing: 5 })}
      ${
        weight
          ? `<text x="${LEFT}" y="428" font-family="${NUM}" font-size="226" fill="${INK}" letter-spacing="-3">${formatKg(weight.current)}<tspan dx="18" font-family="${SANS}" font-size="40" fill="${SUB}" letter-spacing="0">kg</tspan></text>`
          : svgText(LEFT, 428, "—", { size: 176, fill: INK, family: NUM })
      }
      ${
        weight && weight.delta !== null
          ? `<text x="${RIGHT}" y="418" text-anchor="end" font-family="${NUM}" font-size="72" fill="${LIME}">${weight.delta > 0 ? "+" : ""}${formatKg(weight.delta)}<tspan dx="10" font-size="28" fill="${LIME}">kg</tspan></text>`
          : ""
      }
      ${buildWeightCurve(model, 510, 1124, { lineWidth: 3.5, showAllDots: true })}
      ${buildDates(model, 1174)}
    `;
  } else if (selection.diet) {
    body = `
      ${svgText(LEFT, 210, "日均摄入", { size: 24, fill: SUB, spacing: 5 })}
      ${svgText(RIGHT, 210, `已记录 ${diet?.recordedDays ?? 0} 天`, { size: 23, fill: MUTED, anchor: "end", spacing: 2 })}
      ${
        diet && diet.avgCalories !== null
          ? `<text x="${LEFT}" y="420" font-family="${NUM}" font-size="202" fill="${INK}" letter-spacing="-4">${avgCaloriesText}<tspan dx="18" font-family="${SANS}" font-size="36" fill="${SUB}" letter-spacing="0">kcal / 天</tspan></text>`
          : svgText(LEFT, 420, "—", { size: 158, fill: INK, family: NUM })
      }
      ${svgHairline(494)}
      ${buildMacroBar(520, 8, diet)}
      ${macroColumns(model, 592, 670, { numSize: 70, showKcal: true })}
      ${svgHairline(752)}

      <text x="${LEFT}" y="812" font-family="${SANS}" font-size="24" fill="${SUB}" letter-spacing="5">每日摄入</text>
      ${buildLegend(813, `日均 ${avgCaloriesText}`, 22)}
      ${buildCalorieBars(model, 838, 1122)}
      ${buildDates(model, 1168)}
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SHARE_CARD_WIDTH}" height="${SHARE_CARD_HEIGHT}" viewBox="0 0 ${SHARE_CARD_WIDTH} ${SHARE_CARD_HEIGHT}" role="img" aria-label="食记分享卡片">
  <title>食记分享卡片 ${escapeXml(model.dateRangeLabel)}</title>
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#101F17"/>
      <stop offset="55%" stop-color="#0B1711"/>
      <stop offset="100%" stop-color="#09130E"/>
    </linearGradient>
    <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#B6C97A" stop-opacity="0.17"/>
      <stop offset="100%" stop-color="#B6C97A" stop-opacity="0.01"/>
    </linearGradient>
    <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#B6C97A"/>
      <stop offset="100%" stop-color="#557763"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${SHARE_CARD_WIDTH}" height="${SHARE_CARD_HEIGHT}" fill="url(#bgGrad)"/>
  ${buildHeader(model)}
  ${body}
  ${buildBrandFooter()}
</svg>`;
}
