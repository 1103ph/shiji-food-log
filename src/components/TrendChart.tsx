import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatShortDate } from "../domain/date";
import { formatNutrient } from "../domain/nutrition";
import type { TrendMetric } from "../domain/types";
import type { TrendPoint } from "../domain/history";

interface TrendChartProps {
  data: TrendPoint[];
  metric: TrendMetric;
}

const metricConfig: Record<TrendMetric, { label: string; unit: string; color: string }> = {
  calories: { label: "热量", unit: "kcal", color: "#d9896d" },
  protein: { label: "蛋白质", unit: "g", color: "#7099ad" },
  carbs: { label: "碳水", unit: "g", color: "#c7a052" },
  fat: { label: "脂肪", unit: "g", color: "#b78673" },
};

interface TooltipPayloadItem {
  dataKey?: string;
  value?: number | null;
  payload?: TrendPoint;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  metric: TrendMetric;
}

function ChartTooltip({ active, payload, metric }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  const config = metricConfig[metric];
  return (
    <div className="chart-tooltip">
      <span>{formatShortDate(point.date)}</span>
      <strong>
        {point.value === null ? "未记录" : `${formatNutrient(point.value, metric === "calories" ? 0 : 1)} ${config.unit}`}
      </strong>
      {point.target !== null ? <small>目标 {formatNutrient(point.target, metric === "calories" ? 0 : 1)} {config.unit}</small> : null}
    </div>
  );
}

export function TrendChart({ data, metric }: TrendChartProps) {
  const config = metricConfig[metric];
  const hasValues = data.some((point) => point.value !== null);

  return (
    <div className="trend-chart" aria-label={`${config.label}趋势图`}>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 12, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.11)" strokeDasharray="4 7" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            tick={{ fill: "rgba(255,255,255,0.58)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            tick={{ fill: "rgba(255,255,255,0.58)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={46}
            tickFormatter={(value: number) => formatNutrient(value, 0)}
          />
          <Tooltip content={<ChartTooltip metric={metric} />} cursor={{ stroke: "rgba(255,255,255,0.25)" }} />
          <Line
            type="monotone"
            dataKey="target"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth={1.5}
            strokeDasharray="5 6"
            dot={false}
            activeDot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={config.color}
            strokeWidth={3}
            dot={{ r: 3, fill: config.color, strokeWidth: 0 }}
            activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
      {!hasValues ? <div className="trend-chart__empty">这个时间范围还没有饮食记录</div> : null}
      <div className="trend-chart__legend">
        <span><i style={{ background: config.color }} />{config.label}</span>
        <span><i className="is-target" />目标</span>
      </div>
    </div>
  );
}