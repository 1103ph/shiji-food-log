import type { CSSProperties } from "react";
import { goalCalories, progressPercent, targetRemaining } from "../domain/nutrition";
import type { GoalVersion, NutritionTotals } from "../domain/types";
import { formatNutrient } from "../domain/nutrition";

interface NutritionSummaryCardProps {
  totals: NutritionTotals;
  goal: GoalVersion | null;
}

interface Metric {
  key: "calories" | "protein" | "carbs" | "fat";
  label: string;
  unit: string;
  value: number;
  target: number;
  tone: string;
  digits: number;
}

export function NutritionSummaryCard({ totals, goal }: NutritionSummaryCardProps) {
  const calorieTarget = goal ? goalCalories(goal) : 0;
  const calorieProgress = progressPercent(totals.calories, calorieTarget);
  const calorieStyle = {
    "--progress": `${Math.min(100, Math.max(0, calorieProgress ?? 0))}%`,
  } as CSSProperties;

  const macroMetrics: Metric[] = [
    { key: "protein", label: "蛋白质", unit: "g", value: totals.protein, target: goal?.protein ?? 0, tone: "protein", digits: 1 },
    { key: "carbs", label: "碳水", unit: "g", value: totals.carbs, target: goal?.carbs ?? 0, tone: "carbs", digits: 1 },
    { key: "fat", label: "脂肪", unit: "g", value: totals.fat, target: goal?.fat ?? 0, tone: "fat", digits: 1 },
  ];

  return (
    <section className="nutrition-summary" aria-label="今日营养汇总">
      <div className="nutrition-summary__hero">
        <div className="calorie-ring" style={calorieStyle} aria-label={`热量进度 ${calorieProgress ?? 0}%`}>
          <div className="calorie-ring__inner">
            <span>今日热量</span>
            <strong>{formatNutrient(totals.calories, 0)}</strong>
            <small>{calorieTarget > 0 ? `/ ${formatNutrient(calorieTarget, 0)} kcal` : "未设置目标"}</small>
          </div>
        </div>
        <div className="nutrition-summary__copy">
          <p className="eyebrow">今日完成</p>
          <h2>
            {calorieTarget > 0
              ? calorieProgress !== null && calorieProgress > 100
                ? "今天超出目标"
                : "今天进展不错"
              : "先设置一个目标"}
          </h2>
          <p>{calorieTarget > 0 ? calorieStatus(totals.calories, calorieTarget, " kcal", 0) : "目标设置后，这里会显示完成度。"}</p>
        </div>
      </div>

      <div className="macro-progress-list">
        {macroMetrics.map((metric) => {
          const percent = progressPercent(metric.value, metric.target);
          return (
            <div className={`macro-progress macro-progress--${metric.tone}`} key={metric.key}>
              <div className="macro-progress__header">
                <span>{metric.label}</span>
                <strong>
                  {formatNutrient(metric.value, metric.digits)}
                  <small>{metric.unit}</small>
                </strong>
              </div>
              <div className="progress-track" aria-hidden="true">
                <div className="progress-fill" style={{ width: `${Math.min(100, Math.max(0, percent ?? 0))}%` }} />
              </div>
              <div className="macro-progress__footer">
                <span>{percent === null ? "未设置目标" : `${formatNutrient(percent, 0)}%`}</span>
                <span>{metric.target > 0 ? calorieStatus(metric.value, metric.target, metric.unit, metric.digits) : ""}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function calorieStatus(value: number, target: number, unit: string, digits: number): string {
  const remaining = targetRemaining(value, target);
  if (remaining < 0) return `超出 ${formatNutrient(Math.abs(remaining), digits)}${unit}`;
  return `剩余 ${formatNutrient(remaining, digits)}${unit}`;
}