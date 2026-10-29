import { Check, Minus, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { foodCalories, formatNutrient } from "../domain/nutrition";
import { MEAL_LABELS, type DailyEntry, type Food, type MealType } from "../domain/types";
import { Modal } from "./Modal";

interface FoodPickerProps {
  meal: MealType;
  foods: Food[];
  entries: DailyEntry[];
  onSetQuantity: (foodId: string, quantity: number) => void | Promise<void>;
  onRemove: (entryId: string) => void | Promise<void>;
  onClose: () => void;
}

const MIN_QUANTITY = 0.01;
const MAX_QUANTITY = 99;
const STEP = 0.25;

function normalizeQuantity(value: number): number {
  return Math.min(MAX_QUANTITY, Math.max(MIN_QUANTITY, Math.round(value * 100) / 100));
}

export function FoodPicker({ meal, foods, entries, onSetQuantity, onRemove, onClose }: FoodPickerProps) {
  const [query, setQuery] = useState("");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const selected = useMemo(
    () => new Map(entries.filter((entry) => entry.meal === meal).map((entry) => [entry.foodId, entry])),
    [entries, meal],
  );
  const visibleFoods = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("zh-CN");
    return foods.filter((food) => {
      if (!normalized) return true;
      return `${food.name} ${food.category}`.toLocaleLowerCase("zh-CN").includes(normalized);
    });
  }, [foods, query]);

  const quantityFor = (food: Food, entry: DailyEntry | undefined): string => {
    return quantities[food.id] ?? formatNutrient(entry?.quantity ?? 1, 2);
  };

  const commitQuantity = (food: Food, value: number, entry: DailyEntry | undefined) => {
    const normalized = normalizeQuantity(value);
    const nextValue = formatNutrient(normalized, 2);
    setQuantities((current) => ({ ...current, [food.id]: nextValue }));
    if (entry) void onSetQuantity(food.id, normalized);
    return normalized;
  };

  const changeQuantity = (food: Food, value: string, entry: DailyEntry | undefined) => {
    setQuantities((current) => ({ ...current, [food.id]: value }));
    const numericValue = Number(value);
    if (value.trim() !== "" && Number.isFinite(numericValue) && numericValue > 0) {
      if (entry) void onSetQuantity(food.id, normalizeQuantity(numericValue));
    }
  };

  const stepQuantity = (food: Food, entry: DailyEntry | undefined, direction: -1 | 1) => {
    const current = Number(quantityFor(food, entry));
    commitQuantity(food, (Number.isFinite(current) ? current : 1) + STEP * direction, entry);
  };

  return (
    <Modal title={`添加到${MEAL_LABELS[meal]}`} onClose={onClose}>
      <div className="food-search food-search--picker">
        <Search size={18} aria-hidden="true" />
        <input aria-label="食物名称" placeholder="输入食物名称筛选" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>

      {foods.length === 0 ? (
        <div className="empty-card empty-card--compact">
          <h2>还没有可用的食物</h2>
          <p>先创建一份常吃食物，再回来勾选。</p>
          <Link className="primary-button button-link" to="/foods" onClick={onClose}>去新建食物</Link>
        </div>
      ) : visibleFoods.length === 0 ? (
        <div className="empty-card empty-card--compact"><p>没有找到匹配食物。</p></div>
      ) : (
        <div className="picker-list">
          <p className="picker-section-label">选择食物</p>
          {visibleFoods.map((food) => {
            const entry = selected.get(food.id);
            const isSelected = Boolean(entry);
            const quantity = quantityFor(food, entry);
            return (
              <article className={`picker-row${isSelected ? " is-selected" : ""}`} key={food.id}>
                <button
                  className="picker-row__check"
                  type="button"
                  role="checkbox"
                  aria-checked={isSelected}
                  aria-label={`${isSelected ? "移除" : "添加"}${food.name}`}
                  onClick={() => {
                    if (entry) void onRemove(entry.id);
                    else void onSetQuantity(food.id, normalizeQuantity(Number(quantity) || 1));
                  }}
                >
                  {isSelected ? <Check size={16} /> : null}
                </button>
                <span className="picker-row__content">
                  <strong>{food.name}</strong>
                  <small>1 {food.unit} · {formatNutrient(foodCalories(food), 0)} kcal</small>
                </span>
                <div className="picker-quantity">
                  <button type="button" onClick={() => stepQuantity(food, entry, -1)} aria-label={`减少${food.name}份数`}>
                    <Minus size={12} />
                  </button>
                  <label>
                    <input
                      aria-label={`设置${food.name}份数`}
                      inputMode="decimal"
                      min={MIN_QUANTITY}
                      max={MAX_QUANTITY}
                      step={STEP}
                      type="number"
                      value={quantity}
                      onChange={(event) => changeQuantity(food, event.target.value, entry)}
                      onBlur={() => commitQuantity(food, Number(quantity) || 1, entry)}
                    />
                    <span>份</span>
                  </label>
                  <button type="button" onClick={() => stepQuantity(food, entry, 1)} aria-label={`增加${food.name}份数`}>
                    <Plus size={12} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="picker-hint">份数支持直接输入任意数值，使用加减按钮时每次调整 0.25 份。</p>
      <Link className="picker-add-food" to="/foods" onClick={onClose}>＋ 新建食物</Link>
    </Modal>
  );
}