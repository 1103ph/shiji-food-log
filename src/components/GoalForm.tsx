import { useState, type FormEvent } from "react";
import { RotateCcw } from "lucide-react";
import { caloriesFromMacros, roundTo } from "../domain/nutrition";
import type { CalorieMode, MacroTargets } from "../domain/types";

interface GoalFormProps {
  initial?: MacroTargets | null;
  submitLabel: string;
  onSubmit: (targets: MacroTargets) => void | Promise<void>;
}

interface GoalDraft {
  protein: string;
  carbs: string;
  fat: string;
  mode: CalorieMode;
  manualCalories: string;
}

export function GoalForm({ initial, submitLabel, onSubmit }: GoalFormProps) {
  const [draft, setDraft] = useState<GoalDraft>({
    protein: initial ? String(initial.protein) : "",
    carbs: initial ? String(initial.carbs) : "",
    fat: initial ? String(initial.fat) : "",
    mode: initial?.calorieMode ?? "auto",
    manualCalories: initial?.manualCalories != null ? String(initial.manualCalories) : "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const protein = Number(draft.protein || 0);
  const carbs = Number(draft.carbs || 0);
  const fat = Number(draft.fat || 0);
  const autoCalories = caloriesFromMacros(protein, carbs, fat);

  const update = (key: keyof GoalDraft, value: string) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const values = [protein, carbs, fat];
    if (values.some((value) => !Number.isFinite(value) || value < 0 || value > 1000)) {
      setError("宏量目标需在 0 到 1000g 之间");
      return;
    }
    const manual = Number(draft.manualCalories || 0);
    if (draft.mode === "manual" && (!Number.isFinite(manual) || manual < 0 || manual > 20000)) {
      setError("热量目标需在 0 到 20000 kcal 之间");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSubmit({
        protein: roundTo(protein),
        carbs: roundTo(carbs),
        fat: roundTo(fat),
        calorieMode: draft.mode,
        manualCalories: draft.mode === "manual" ? roundTo(manual) : null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <div className="macro-input-grid">
        <label className="field field--macro field--protein">
          <span>蛋白质 g</span>
          <input
            inputMode="decimal"
            min="0"
            max="1000"
            step="0.1"
            type="number"
            value={draft.protein}
            onChange={(event) => update("protein", event.target.value)}
          />
        </label>
        <label className="field field--macro field--carbs">
          <span>碳水 g</span>
          <input
            inputMode="decimal"
            min="0"
            max="1000"
            step="0.1"
            type="number"
            value={draft.carbs}
            onChange={(event) => update("carbs", event.target.value)}
          />
        </label>
        <label className="field field--macro field--fat">
          <span>脂肪 g</span>
          <input
            inputMode="decimal"
            min="0"
            max="1000"
            step="0.1"
            type="number"
            value={draft.fat}
            onChange={(event) => update("fat", event.target.value)}
          />
        </label>
      </div>

      <div className="calorie-goal-box">
        <div>
          <span className="field-label">热量目标</span>
          <strong>{draft.mode === "auto" ? autoCalories : roundTo(Number(draft.manualCalories || 0))}</strong>
          <small>kcal / 天</small>
        </div>
        <div className="segmented segmented--compact" role="group" aria-label="热量计算方式">
          <button
            className={draft.mode === "auto" ? "is-selected" : ""}
            type="button"
            onClick={() => setDraft((current) => ({ ...current, mode: "auto" }))}
          >
            自动
          </button>
          <button
            className={draft.mode === "manual" ? "is-selected" : ""}
            type="button"
            onClick={() =>
              setDraft((current) => ({
                ...current,
                mode: "manual",
                manualCalories: current.manualCalories || String(autoCalories),
              }))
            }
          >
            手动
          </button>
        </div>
      </div>

      {draft.mode === "manual" ? (
        <div className="manual-calorie-row">
          <label className="field">
            <span>手动热量 kcal</span>
            <input
              inputMode="decimal"
              min="0"
              max="20000"
              step="1"
              type="number"
              value={draft.manualCalories}
              onChange={(event) => update("manualCalories", event.target.value)}
            />
          </label>
          <button
            className="text-button"
            type="button"
            onClick={() => setDraft((current) => ({ ...current, mode: "auto" }))}
          >
            <RotateCcw size={15} /> 恢复自动
          </button>
        </div>
      ) : (
        <p className="form-hint">按蛋白质 × 4 + 碳水 × 4 + 脂肪 × 9 自动计算。</p>
      )}

      {error ? <p className="form-error">{error}</p> : null}
      <button className="primary-button" disabled={saving} type="submit">
        {saving ? "保存中…" : submitLabel}
      </button>
    </form>
  );
}