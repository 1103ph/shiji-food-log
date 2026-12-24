import { Pencil, Plus, Scale } from "lucide-react";
import { formatShortDate } from "../domain/date";
import { formatWeightKg, weightChange } from "../domain/weight";
import type { WeightRecord } from "../domain/types";

interface WeightCardProps {
  isToday: boolean;
  record: WeightRecord | null;
  latestRecord: WeightRecord | null;
  previousRecord: WeightRecord | null;
  onEdit: () => void;
}

export function WeightCard({ isToday, record, latestRecord, previousRecord, onEdit }: WeightCardProps) {
  const delta = record ? weightChange(record.weightKg, previousRecord?.weightKg) : null;

  return (
    <section className="weight-card" aria-label="体重记录">
      <span className="weight-card__icon">
        <Scale aria-hidden="true" size={20} strokeWidth={2} />
      </span>
      <div className="weight-card__copy">
        <p className="eyebrow">{isToday ? "今日体重" : "当日体重"}</p>
        {record ? (
          <p className="weight-card__value">
            {formatWeightKg(record.weightKg)}
            <small>kg</small>
          </p>
        ) : (
          <p className="weight-card__value weight-card__value--empty">还没有记录</p>
        )}
        <p className="weight-card__meta">
          {record
            ? delta === null
              ? "这是第一条体重记录"
              : `较上一次 ${delta > 0 ? "+" : ""}${formatWeightKg(delta)} kg`
            : latestRecord
              ? `最近一次 ${formatWeightKg(latestRecord.weightKg)} kg · ${formatShortDate(latestRecord.date)}`
              : "记录体重，开始跟踪变化"}
        </p>
      </div>
      <button
        className="weight-card__action"
        type="button"
        onClick={onEdit}
        aria-label={record ? "修改体重" : "记录体重"}
      >
        {record ? <Pencil aria-hidden="true" size={14} /> : <Plus aria-hidden="true" size={15} />}
        {record ? "修改" : "记录"}
      </button>
    </section>
  );
}
