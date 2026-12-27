import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, CalendarDays, Share2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { ShareCardSheet } from "../components/ShareCardSheet";
import { TrendChart } from "../components/TrendChart";
import { WeightChart } from "../components/WeightChart";
import { repository } from "../data/repository";
import { formatFullDate, todayKey } from "../domain/date";
import { findGoalForDate, targetForMetric } from "../domain/goals";
import { buildTrendSeries, resolveRangeStart, summarizeEntriesByDate } from "../domain/history";
import { formatNutrient } from "../domain/nutrition";
import { formatWeightKg, weightChange } from "../domain/weight";
import type { TrendMetric } from "../domain/types";

type Range = "7" | "30" | "90" | "all";

const rangeOptions: Array<{ value: Range; label: string }> = [
  { value: "7", label: "近 7 天" },
  { value: "30", label: "近 30 天" },
  { value: "90", label: "近 90 天" },
  { value: "all", label: "全部" },
];

const metricOptions: Array<{ value: TrendMetric; label: string }> = [
  { value: "calories", label: "热量" },
  { value: "protein", label: "蛋白质" },
  { value: "carbs", label: "碳水" },
  { value: "fat", label: "脂肪" },
];

export function HistoryPage() {
  const entries = useLiveQuery(() => repository.getAllEntries(), []);
  const goals = useLiveQuery(() => repository.getGoals(), []);
  const weightRecords = useLiveQuery(() => repository.getWeightRecords(), []);
  const [range, setRange] = useState<Range>("7");
  const [metric, setMetric] = useState<TrendMetric>("calories");
  const [showShare, setShowShare] = useState(false);
  const closeShare = useCallback(() => setShowShare(false), []);
  const end = todayKey();
  const weightList = useMemo(() => weightRecords ?? [], [weightRecords]);

  const summaries = useMemo(() => summarizeEntriesByDate(entries ?? []), [entries]);
  const earliest = summaries.at(-1)?.date;
  const start = resolveRangeStart(end, range, earliest);
  const visibleSummaries = useMemo(
    () => summaries.filter((summary) => summary.date >= start && summary.date <= end),
    [summaries, start, end],
  );
  const series = useMemo(
    () =>
      buildTrendSeries(visibleSummaries, start, end, metric, (date) => {
        const goal = findGoalForDate(goals ?? [], date);
        return targetForMetric(goal, metric);
      }),
    [visibleSummaries, start, end, metric, goals],
  );

  const weightStart = resolveRangeStart(end, range, weightList[0]?.date);
  const visibleWeights = useMemo(
    () => weightList.filter((record) => record.date >= weightStart && record.date <= end),
    [weightList, weightStart, end],
  );
  const weightSeries = useMemo(
    () => visibleWeights.map((record) => ({ date: record.date, weightKg: record.weightKg })),
    [visibleWeights],
  );
  const weightLatest = visibleWeights.at(-1) ?? null;
  const weightFirst = visibleWeights[0] ?? null;
  const weightDelta =
    weightLatest && weightFirst ? weightChange(weightLatest.weightKg, weightFirst.weightKg) : null;
  const weightDeltas = useMemo(() => {
    const deltas = new Map<string, number | null>();
    weightList.forEach((record, index) => {
      const previous = index > 0 ? weightList[index - 1].weightKg : null;
      deltas.set(record.date, weightChange(record.weightKg, previous));
    });
    return deltas;
  }, [weightList]);
  const rangeLabel = rangeOptions.find((option) => option.value === range)?.label ?? "";

  return (
    <div className="page history-page">
      <PageHeader
        eyebrow="趋势回顾"
        title="历史"
        description="所有饮食记录都保存在本机，查看趋势时不会把未记录日期当成 0。"
        action={
          <button
            type="button"
            className="secondary-button share-entry-button"
            onClick={() => setShowShare(true)}
          >
            <Share2 size={16} />
            分享卡片
          </button>
        }
      />

      <section className="trend-card">
        <div className="trend-card__header">
          <div>
            <p className="eyebrow">营养趋势</p>
            <h2>{metricOptions.find((option) => option.value === metric)?.label}变化</h2>
          </div>
          <div className="range-tabs" role="group" aria-label="趋势时间范围">
            {rangeOptions.map((option) => (
              <button
                key={option.value}
                className={range === option.value ? "is-active" : ""}
                type="button"
                aria-pressed={range === option.value}
                onClick={() => setRange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="metric-tabs" role="group" aria-label="趋势指标">
          {metricOptions.map((option) => (
            <button
              key={option.value}
              className={metric === option.value ? "is-active" : ""}
              type="button"
              aria-pressed={metric === option.value}
              onClick={() => setMetric(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <TrendChart data={series} metric={metric} />
      </section>

      <section className="weight-trend-card">
        <div className="weight-trend-card__header">
          <div>
            <p className="eyebrow">体重趋势 · {rangeLabel}</p>
            <h2>体重变化</h2>
          </div>
          {weightLatest ? (
            <div className="weight-trend-card__stats">
              <strong>
                {formatWeightKg(weightLatest.weightKg)}
                <small> kg</small>
              </strong>
              <span>
                {visibleWeights.length < 2 || weightDelta === null
                  ? "仅 1 次记录"
                  : `较区间开始 ${weightDelta > 0 ? "+" : ""}${formatWeightKg(weightDelta)} kg`}
              </span>
            </div>
          ) : null}
        </div>

        <WeightChart data={weightSeries} />

        {visibleWeights.length > 0 ? (
          <div className="weight-records">
            {visibleWeights
              .slice()
              .reverse()
              .map((record) => {
                const delta = weightDeltas.get(record.date) ?? null;
                return (
                  <Link
                    aria-label={`查看${formatFullDate(record.date)}体重记录`}
                    className="weight-row"
                    to={`/day/${record.date}`}
                    key={record.date}
                  >
                    <span>{formatFullDate(record.date)}</span>
                    <strong>{formatWeightKg(record.weightKg)} kg</strong>
                    <small>{delta === null ? "首次" : `${delta > 0 ? "+" : ""}${formatWeightKg(delta)} kg`}</small>
                  </Link>
                );
              })}
          </div>
        ) : null}
      </section>

      <section className="history-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">已记录日期</p>
            <h2>{visibleSummaries.length} 天</h2>
          </div>
          <CalendarDays size={20} />
        </div>

        {visibleSummaries.length === 0 ? (
          <div className="empty-card">
            <p>这个范围内还没有饮食记录。</p>
          </div>
        ) : (
          <div className="history-list">
            {visibleSummaries.map((summary) => (
              <Link className="history-card" to={`/day/${summary.date}`} key={summary.date} aria-label={`查看${formatFullDate(summary.date)}记录`}>
                <div className="history-card__date">
                  <strong>{formatFullDate(summary.date)}</strong>
                  <span>{summary.entryCount} 项记录</span>
                </div>
                <div className="history-card__summary">
                  <strong>{formatNutrient(summary.calories, 0)} kcal</strong>
                  <span>蛋白 {formatNutrient(summary.protein)}g · 碳水 {formatNutrient(summary.carbs)}g · 脂肪 {formatNutrient(summary.fat)}g</span>
                </div>
                <ArrowRight size={17} />
              </Link>
            ))}
          </div>
        )}
      </section>

      {showShare ? <ShareCardSheet onClose={closeShare} /> : null}
    </div>
  );
}