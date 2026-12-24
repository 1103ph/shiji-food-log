import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { formatFullDate } from "../domain/date";
import { formatWeightKg, isValidWeightKg, WEIGHT_MAX_KG, WEIGHT_MIN_KG } from "../domain/weight";
import type { WeightRecord } from "../domain/types";

interface WeightFormProps {
  date: string;
  initial?: WeightRecord | null;
  suggestedWeightKg?: number | null;
  submitLabel: string;
  onSubmit: (weightKg: number) => void | Promise<void>;
  onDelete?: () => void | Promise<void>;
}

export function WeightForm({
  date,
  initial,
  suggestedWeightKg,
  submitLabel,
  onSubmit,
  onDelete,
}: WeightFormProps) {
  const [weight, setWeight] = useState(
    initial
      ? formatWeightKg(initial.weightKg)
      : suggestedWeightKg !== null && suggestedWeightKg !== undefined
        ? formatWeightKg(suggestedWeightKg)
        : "",
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const value = Number(weight);
    if (weight.trim() === "" || !isValidWeightKg(value)) {
      setError(`请输入 ${WEIGHT_MIN_KG} 到 ${WEIGHT_MAX_KG} kg 之间的体重`);
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSubmit(value);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      <p className="form-hint">{formatFullDate(date)}</p>
      <label className="field">
        <span>体重 kg</span>
        <input
          autoFocus
          inputMode="decimal"
          min={WEIGHT_MIN_KG}
          max={WEIGHT_MAX_KG}
          step="0.1"
          placeholder="例如：72.5"
          type="number"
          value={weight}
          onChange={(event) => setWeight(event.target.value)}
        />
      </label>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="primary-button" disabled={saving} type="submit">
        {saving ? "保存中…" : submitLabel}
      </button>
      {initial && onDelete ? (
        <button className="ghost-button weight-form__delete" type="button" onClick={() => void onDelete()} disabled={saving}>
          <Trash2 aria-hidden="true" size={15} /> 删除这条记录
        </button>
      ) : null}
    </form>
  );
}
