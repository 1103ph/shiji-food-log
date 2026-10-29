import { useState, type FormEvent } from "react";
import { RotateCcw, Star } from "lucide-react";
import type { FoodInput } from "../data/repository";
import { caloriesFromMacros, roundTo } from "../domain/nutrition";
import type { CalorieMode, Food } from "../domain/types";

export type FoodFormValues = Omit<FoodInput, "id"> & { id?: string };

interface FoodFormProps {
  initial?: Food | null;
  submitLabel: string;
  onSubmit: (food: FoodFormValues) => void | Promise<void>;
}

interface FoodDraft {
  name: string;
  unit: string;
  protein: string;
  carbs: string;
  fat: string;
  calorieMode: CalorieMode;
  manualCalories: string;
  note: string;
  category: string;
  favorite: boolean;
}

export function FoodForm({ initial, submitLabel, onSubmit }: FoodFormProps) {
  const [draft, setDraft] = useState<FoodDraft>({
    name: initial?.name ?? "",
    unit: initial?.unit ?? "100g",
    protein: initial ? String(initial.protein) : "",
    carbs: initial ? String(initial.carbs) : "",
    fat: initial ? String(initial.fat) : "",
    calorieMode: initial?.calorieMode ?? "auto",
    manualCalories: initial?.manualCalories != null ? String(initial.manualCalories) : "",
    note: initial?.note ?? "",
    category: initial?.category ?? "",
    favorite: initial?.favorite ?? false,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const protein = Number(draft.protein || 0);
  const carbs = Number(draft.carbs || 0);
  const fat = Number(draft.fat || 0);
  const autoCalories = caloriesFromMacros(protein, carbs, fat);

  const update = <K extends keyof FoodDraft>(key: K, value: FoodDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const name = draft.name.trim();
    const unit = draft.unit.trim();
    if (!name) {
      setError("请填写食物名称");
      return;
    }
    if (!unit) {
      setError("请填写份量单位");
      return;
    }
    const macros = [protein, carbs, fat];
    if (macros.some((value) => !Number.isFinite(value) || value < 0 || value > 1000)) {
      setError("宏量营养需在 0 到 1000g 之间");
      return;
    }
    const manual = Number(draft.manualCalories || 0);
    if (draft.calorieMode === "manual" && (!Number.isFinite(manual) || manual < 0 || manual > 20000)) {
      setError("热量需在 0 到 20000 kcal 之间");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSubmit({
        id: initial?.id,
        name,
        unit,
        protein: roundTo(protein),
        carbs: roundTo(carbs),
        fat: roundTo(fat),
        calorieMode: draft.calorieMode,
        manualCalories: draft.calorieMode === "manual" ? roundTo(manual) : null,
        note: draft.note.trim(),
        category: draft.category.trim(),
        favorite: draft.favorite,
        archived: initial?.archived ?? false,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="form-stack" onSubmit={handleSubmit}>
      <label className="field">
        <span>食物名称</span>
        <input
          autoFocus
          maxLength={40}
          placeholder="例如：鸡胸肉、米饭、全脂牛奶"
          value={draft.name}
          onChange={(event) => update("name", event.target.value)}
        />
      </label>

      <label className="field">
        <span>份量单位</span>
        <input
          aria-label="份量单位"
          list="food-unit-options"
          maxLength={12}
          placeholder="份、100g、个、碗"
          value={draft.unit}
          onChange={(event) => update("unit", event.target.value)}
        />
        <datalist id="food-unit-options">
          <option value="份" />
          <option value="100g" />
          <option value="个" />
          <option value="碗" />
          <option value="ml" />
        </datalist>
        <small className="field-help">以下营养值均按 1 个该单位填写。</small>
      </label>

      <div className="macro-input-grid">
        <label className="field field--macro field--protein">
          <span>蛋白质 g</span>
          <input inputMode="decimal" min="0" max="1000" step="0.1" type="number" value={draft.protein} onChange={(event) => update("protein", event.target.value)} />
        </label>
        <label className="field field--macro field--carbs">
          <span>碳水 g</span>
          <input inputMode="decimal" min="0" max="1000" step="0.1" type="number" value={draft.carbs} onChange={(event) => update("carbs", event.target.value)} />
        </label>
        <label className="field field--macro field--fat">
          <span>脂肪 g</span>
          <input inputMode="decimal" min="0" max="1000" step="0.1" type="number" value={draft.fat} onChange={(event) => update("fat", event.target.value)} />
        </label>
      </div>

      <div className="calorie-goal-box">
        <div>
          <span className="field-label">每单位热量</span>
          <strong>{draft.calorieMode === "auto" ? autoCalories : roundTo(Number(draft.manualCalories || 0))}</strong>
          <small>kcal</small>
        </div>
        <div className="segmented segmented--compact" role="group" aria-label="热量计算方式">
          <button className={draft.calorieMode === "auto" ? "is-selected" : ""} type="button" onClick={() => update("calorieMode", "auto")}>自动</button>
          <button
            className={draft.calorieMode === "manual" ? "is-selected" : ""}
            type="button"
            onClick={() => {
              update("calorieMode", "manual");
              if (!draft.manualCalories) update("manualCalories", String(autoCalories));
            }}
          >
            手动
          </button>
        </div>
      </div>

      {draft.calorieMode === "manual" ? (
        <div className="manual-calorie-row">
          <label className="field">
            <span>手动热量 kcal</span>
            <input inputMode="decimal" min="0" max="20000" step="0.1" type="number" value={draft.manualCalories} onChange={(event) => update("manualCalories", event.target.value)} />
          </label>
          <button className="text-button" type="button" onClick={() => update("calorieMode", "auto")}>
            <RotateCcw size={15} /> 恢复自动
          </button>
        </div>
      ) : null}

      <div className="field-grid">
        <label className="field">
          <span>分类</span>
          <input maxLength={20} placeholder="例如：蛋白质" value={draft.category} onChange={(event) => update("category", event.target.value)} />
        </label>
        <label className="field">
          <span>备注</span>
          <input maxLength={80} placeholder="可选" value={draft.note} onChange={(event) => update("note", event.target.value)} />
        </label>
      </div>

      <label className="favorite-toggle">
        <input type="checkbox" checked={draft.favorite} onChange={(event) => update("favorite", event.target.checked)} />
        <span className="favorite-toggle__icon"><Star size={17} fill={draft.favorite ? "currentColor" : "none"} /></span>
        <span>
          <strong>加入常用收藏</strong>
          <small>收藏食物会优先显示在记录列表。</small>
        </span>
      </label>

      {error ? <p className="form-error">{error}</p> : null}
      <button className="primary-button" disabled={saving} type="submit">{saving ? "保存中…" : submitLabel}</button>
    </form>
  );
}