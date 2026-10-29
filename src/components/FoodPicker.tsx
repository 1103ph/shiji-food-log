import { Check, Search } from "lucide-react";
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

const presetQuantities = [0.5, 1, 1.5, 2];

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

  const optionsFor = (value: string): string[] => {
    const numericValue = Number(value);
    const values = presetQuantities.includes(numericValue)
      ? presetQuantities.map((quantity) => formatNutrient(quantity, 2))
      : [...presetQuantities.map((quantity) => formatNutrient(quantity, 2)), value];
    return [...new Set(values)];
  };

  const changeQuantity = (food: Food, value: string, entry: DailyEntry | undefined) => {
    setQuantities((current) => ({ ...current, [food.id]: value }));
    if (entry) void onSetQuantity(food.id, Number(value));
  };

  return (
    <Modal title={`添加到${MEAL_LABELS[meal]}`} onClose={onClose}>
      <div className="food-search food-search--picker">
        <Search size={18} aria-hidden="true" />
        <input aria-label="搜索要添加的食物" placeholder="搜索我的食物" value={query} onChange={(event) => setQuery(event.target.value)} />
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
                    else void onSetQuantity(food.id, Number(quantity));
                  }}
                >
                  {isSelected ? <Check size={16} /> : null}
                </button>
                <span className="picker-row__content">
                  <strong>{food.name}</strong>
                  <small>1 {food.unit} · {formatNutrient(foodCalories(food), 0)} kcal</small>
                </span>
                <label className="picker-row__quantity">
                  <span className="visually-hidden">{food.name}份数</span>
                  <select
                    aria-label={`设置${food.name}份数`}
                    value={quantity}
                    onChange={(event) => changeQuantity(food, event.target.value, entry)}
                  >
                    {optionsFor(quantity).map((value) => (
                      <option key={value} value={value}>{value} 份</option>
                    ))}
                  </select>
                </label>
              </article>
            );
          })}
        </div>
      )}
      <p className="picker-hint">先选择份数，再勾选食物；记录后仍可点击餐次中的份数继续修改。</p>
    </Modal>
  );
}