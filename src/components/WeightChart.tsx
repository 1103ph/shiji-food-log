import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatShortDate } from "../domain/date";
import { formatWeightKg, type WeightPoint } from "../domain/weight";

interface WeightChartProps {
  data: WeightPoint[];
}

interface WeightTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: WeightPoint }>;
}

function WeightTooltip({ active, payload }: WeightTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  return (
    <div className="chart-tooltip">
      <span>{formatShortDate(point.date)}</span>
      <strong>{formatWeightKg(point.weightKg)} kg</strong>
    </div>
  );
}

export function WeightChart({ data }: WeightChartProps) {
  if (data.length === 0) {
    return (
      <div className="weight-chart" aria-label="体重趋势图">
        <div className="weight-chart__empty">这个时间范围还没有体重记录</div>
      </div>
    );
  }

  const values = data.map((point) => point.weightKg);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = Math.max(0.5, (max - min) * 0.2);
  const domain: [number, number] = [
    Math.floor((min - padding) * 10) / 10,
    Math.ceil((max + padding) * 10) / 10,
  ];

  return (
    <div className="weight-chart" aria-label="体重趋势图">
      <ResponsiveContainer width="100%" height={230}>
        <LineChart data={data} margin={{ top: 12, right: 8, left: -14, bottom: 0 }}>
          <CartesianGrid stroke="rgba(42, 67, 52, 0.12)" strokeDasharray="4 7" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            tick={{ fill: "#758278", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            minTickGap={24}
          />
          <YAxis
            domain={domain}
            tick={{ fill: "#758278", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickCount={4}
            width={48}
            tickFormatter={(value: number) => formatWeightKg(value)}
          />
          <Tooltip content={<WeightTooltip />} cursor={{ stroke: "rgba(42, 67, 52, 0.2)" }} />
          <Line
            type="monotone"
            dataKey="weightKg"
            stroke="#476b56"
            strokeWidth={2.5}
            dot={{ r: 3, fill: "#476b56", strokeWidth: 0 }}
            activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
